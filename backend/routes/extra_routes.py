from fastapi import APIRouter, HTTPException, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, delete, func, and_, or_, extract
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta
from pydantic import BaseModel

from database import get_db
from models import (
    Coupon, CouponUsage, Order, User, Perfume, Lead, Payment,
    WhatsAppMessage, OrderTracking, Settings
)
from services import (
    WAHAService, 
    get_order_confirmation_whatsapp, 
    get_order_shipped_whatsapp,
    get_order_delivered_whatsapp,
    get_payment_confirmed_whatsapp
)

extra_router = APIRouter(tags=["extra"])

# ==================== SCHEMAS ====================

class CouponCreate(BaseModel):
    code: str
    description: Optional[str] = None
    discount_type: str = "percentage"  # percentage, fixed
    discount_value: float
    min_purchase: float = 0
    max_uses: Optional[int] = None
    max_uses_per_user: int = 1
    valid_from: Optional[datetime] = None
    valid_until: Optional[datetime] = None
    applicable_perfumes: List[str] = []

class CouponValidate(BaseModel):
    code: str
    cart_total: float
    user_id: Optional[str] = None
    perfume_ids: List[str] = []

class TrackingUpdate(BaseModel):
    status: str
    description: Optional[str] = None
    location: Optional[str] = None
    tracking_code: Optional[str] = None
    carrier: Optional[str] = None

# Helper function
async def get_settings(db: AsyncSession) -> Settings:
    result = await db.execute(select(Settings).where(Settings.id == "global_settings"))
    settings = result.scalar_one_or_none()
    if not settings:
        settings = Settings()
        db.add(settings)
        await db.commit()
        await db.refresh(settings)
    return settings

# ==================== COUPON ROUTES (PUBLIC) ====================

@extra_router.post("/api/coupons/validate")
async def validate_coupon(data: CouponValidate, db: AsyncSession = Depends(get_db)):
    """Validate a coupon and calculate discount"""
    result = await db.execute(
        select(Coupon).where(
            and_(
                func.upper(Coupon.code) == data.code.upper(),
                Coupon.is_active == True
            )
        )
    )
    coupon = result.scalar_one_or_none()
    
    if not coupon:
        raise HTTPException(status_code=404, detail="Cupom não encontrado ou inativo")
    
    now = datetime.now(timezone.utc)
    
    # Check validity dates
    if coupon.valid_from and now < coupon.valid_from:
        raise HTTPException(status_code=400, detail="Cupom ainda não está válido")
    
    if coupon.valid_until and now > coupon.valid_until:
        raise HTTPException(status_code=400, detail="Cupom expirado")
    
    # Check max uses
    if coupon.max_uses and coupon.used_count >= coupon.max_uses:
        raise HTTPException(status_code=400, detail="Cupom esgotado")
    
    # Check user usage
    if data.user_id and coupon.max_uses_per_user:
        usage_result = await db.execute(
            select(func.count(CouponUsage.id))
            .where(
                and_(
                    CouponUsage.coupon_id == coupon.id,
                    CouponUsage.user_id == data.user_id
                )
            )
        )
        user_usage = usage_result.scalar()
        if user_usage >= coupon.max_uses_per_user:
            raise HTTPException(status_code=400, detail="Você já utilizou este cupom")
    
    # Check minimum purchase
    if data.cart_total < coupon.min_purchase:
        raise HTTPException(
            status_code=400, 
            detail=f"Compra mínima de R$ {coupon.min_purchase:.2f} para este cupom"
        )
    
    # Check applicable products
    if coupon.applicable_perfumes and len(coupon.applicable_perfumes) > 0:
        applicable = any(pid in coupon.applicable_perfumes for pid in data.perfume_ids)
        if not applicable:
            raise HTTPException(status_code=400, detail="Cupom não aplicável aos produtos do carrinho")
    
    # Calculate discount
    if coupon.discount_type == "percentage":
        discount = data.cart_total * (coupon.discount_value / 100)
    else:
        discount = min(coupon.discount_value, data.cart_total)
    
    return {
        "valid": True,
        "coupon_id": coupon.id,
        "code": coupon.code,
        "description": coupon.description,
        "discount_type": coupon.discount_type,
        "discount_value": coupon.discount_value,
        "discount_amount": round(discount, 2),
        "min_purchase": coupon.min_purchase
    }

# ==================== ORDER TRACKING (PUBLIC) ====================

@extra_router.get("/api/orders/{order_id}/track")
async def track_order_public(order_id: str, db: AsyncSession = Depends(get_db)):
    """Public endpoint to track order by ID"""
    result = await db.execute(select(Order).where(Order.id == order_id))
    order = result.scalar_one_or_none()
    
    if not order:
        raise HTTPException(status_code=404, detail="Pedido não encontrado")
    
    # Get tracking history
    tracking_result = await db.execute(
        select(OrderTracking)
        .where(OrderTracking.order_id == order_id)
        .order_by(OrderTracking.created_at.desc())
    )
    trackings = tracking_result.scalars().all()
    
    # Status mapping for display
    status_display = {
        "pending": {"label": "Aguardando Pagamento", "icon": "clock", "color": "yellow"},
        "awaiting_payment": {"label": "Aguardando Pagamento", "icon": "clock", "color": "yellow"},
        "paid": {"label": "Pagamento Confirmado", "icon": "check", "color": "green"},
        "shipped": {"label": "Enviado", "icon": "truck", "color": "blue"},
        "delivered": {"label": "Entregue", "icon": "package", "color": "green"},
        "cancelled": {"label": "Cancelado", "icon": "x", "color": "red"}
    }
    
    current_status = status_display.get(order.status, {"label": order.status, "icon": "info", "color": "gray"})
    
    return {
        "order_id": order.id,
        "status": order.status,
        "status_display": current_status,
        "items": order.items,
        "total": order.total,
        "payment_method": order.payment_method,
        "shipping_address": order.shipping_address,
        "created_at": order.created_at,
        "paid_at": order.paid_at,
        "tracking_history": [
            {
                "id": t.id,
                "status": t.status,
                "description": t.description,
                "location": t.location,
                "tracking_code": t.tracking_code,
                "carrier": t.carrier,
                "created_at": t.created_at
            }
            for t in trackings
        ],
        "current_tracking": {
            "code": trackings[0].tracking_code if trackings and trackings[0].tracking_code else None,
            "carrier": trackings[0].carrier if trackings and trackings[0].carrier else None
        } if trackings else None
    }

# ==================== ADMIN COUPON ROUTES ====================

@extra_router.get("/api/admin/coupons")
async def get_all_coupons(
    active_only: bool = False,
    limit: int = Query(default=50, le=100),
    skip: int = 0,
    db: AsyncSession = Depends(get_db)
):
    """Get all coupons (admin)"""
    query = select(Coupon)
    
    if active_only:
        query = query.where(Coupon.is_active == True)
    
    query = query.order_by(Coupon.created_at.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    coupons = result.scalars().all()
    
    return [
        {
            "id": c.id,
            "code": c.code,
            "description": c.description,
            "discount_type": c.discount_type,
            "discount_value": c.discount_value,
            "min_purchase": c.min_purchase,
            "max_uses": c.max_uses,
            "used_count": c.used_count,
            "max_uses_per_user": c.max_uses_per_user,
            "valid_from": c.valid_from,
            "valid_until": c.valid_until,
            "is_active": c.is_active,
            "applicable_perfumes": c.applicable_perfumes,
            "created_at": c.created_at
        }
        for c in coupons
    ]

@extra_router.post("/api/admin/coupons")
async def create_coupon(coupon_data: CouponCreate, db: AsyncSession = Depends(get_db)):
    """Create a new coupon (admin)"""
    # Check if code already exists
    existing = await db.execute(
        select(Coupon).where(func.upper(Coupon.code) == coupon_data.code.upper())
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Código de cupom já existe")
    
    coupon = Coupon(
        code=coupon_data.code.upper(),
        description=coupon_data.description,
        discount_type=coupon_data.discount_type,
        discount_value=coupon_data.discount_value,
        min_purchase=coupon_data.min_purchase,
        max_uses=coupon_data.max_uses,
        max_uses_per_user=coupon_data.max_uses_per_user,
        valid_from=coupon_data.valid_from or datetime.now(timezone.utc),
        valid_until=coupon_data.valid_until,
        applicable_perfumes=coupon_data.applicable_perfumes
    )
    db.add(coupon)
    await db.commit()
    await db.refresh(coupon)
    
    return coupon

@extra_router.put("/api/admin/coupons/{coupon_id}")
async def update_coupon(coupon_id: str, coupon_data: CouponCreate, db: AsyncSession = Depends(get_db)):
    """Update a coupon (admin)"""
    result = await db.execute(select(Coupon).where(Coupon.id == coupon_id))
    coupon = result.scalar_one_or_none()
    
    if not coupon:
        raise HTTPException(status_code=404, detail="Cupom não encontrado")
    
    for key, value in coupon_data.model_dump(exclude_unset=True).items():
        if key == "code":
            value = value.upper()
        setattr(coupon, key, value)
    
    await db.commit()
    await db.refresh(coupon)
    return coupon

@extra_router.delete("/api/admin/coupons/{coupon_id}")
async def delete_coupon(coupon_id: str, db: AsyncSession = Depends(get_db)):
    """Delete a coupon (admin)"""
    result = await db.execute(select(Coupon).where(Coupon.id == coupon_id))
    coupon = result.scalar_one_or_none()
    
    if not coupon:
        raise HTTPException(status_code=404, detail="Cupom não encontrado")
    
    await db.delete(coupon)
    await db.commit()
    return {"status": "deleted"}

@extra_router.put("/api/admin/coupons/{coupon_id}/toggle")
async def toggle_coupon(coupon_id: str, db: AsyncSession = Depends(get_db)):
    """Toggle coupon active status (admin)"""
    result = await db.execute(select(Coupon).where(Coupon.id == coupon_id))
    coupon = result.scalar_one_or_none()
    
    if not coupon:
        raise HTTPException(status_code=404, detail="Cupom não encontrado")
    
    coupon.is_active = not coupon.is_active
    await db.commit()
    
    return {"is_active": coupon.is_active}

# ==================== ADMIN ORDER TRACKING ====================

@extra_router.post("/api/admin/orders/{order_id}/tracking")
async def add_tracking_update(
    order_id: str, 
    tracking: TrackingUpdate, 
    db: AsyncSession = Depends(get_db)
):
    """Add tracking update to order (admin)"""
    result = await db.execute(select(Order).where(Order.id == order_id))
    order = result.scalar_one_or_none()
    
    if not order:
        raise HTTPException(status_code=404, detail="Pedido não encontrado")
    
    # Create tracking record
    order_tracking = OrderTracking(
        order_id=order_id,
        status=tracking.status,
        description=tracking.description,
        location=tracking.location,
        tracking_code=tracking.tracking_code,
        carrier=tracking.carrier
    )
    db.add(order_tracking)
    
    # Update order status if applicable
    status_mapping = {
        "Pagamento Confirmado": "paid",
        "Em Separação": "paid",
        "Enviado": "shipped",
        "Em Trânsito": "shipped",
        "Saiu para Entrega": "shipped",
        "Entregue": "delivered"
    }
    
    new_status = status_mapping.get(tracking.status)
    if new_status and new_status != order.status:
        order.status = new_status
        order.updated_at = datetime.now(timezone.utc)
        
        # Send WhatsApp notification
        settings = await get_settings(db)
        if settings.waha_enabled and settings.whatsapp_notifications_enabled:
            await send_order_whatsapp_notification(order, tracking.status, db, settings)
    
    await db.commit()
    return {"status": "tracking_added"}

async def send_order_whatsapp_notification(order: Order, status: str, db: AsyncSession, settings: Settings):
    """Send WhatsApp notification for order status change"""
    if not order.shipping_address or not order.shipping_address.get("phone"):
        return
    
    phone = order.shipping_address.get("phone")
    
    # Get user name
    customer_name = "Cliente"
    if order.user_id:
        user_result = await db.execute(select(User).where(User.id == order.user_id))
        user = user_result.scalar_one_or_none()
        if user:
            customer_name = user.name
    
    order_data = {
        "order_id": order.id,
        "customer_name": customer_name,
        "total": order.total,
        "items": order.items,
        "tracking_url": f"https://importseverytime.com/pedido/{order.id}",
        "payment_method": order.payment_method
    }
    
    # Select message template
    if status in ["Pagamento Confirmado", "paid"]:
        message = get_payment_confirmed_whatsapp(order_data)
    elif status in ["Enviado", "shipped"]:
        message = get_order_shipped_whatsapp(order_data)
    elif status in ["Entregue", "delivered"]:
        message = get_order_delivered_whatsapp(order_data)
    else:
        return  # Don't send for other statuses
    
    # Send via WAHA
    waha = WAHAService(
        api_url=settings.waha_api_url,
        session_name=settings.waha_session_name,
        api_key=settings.waha_api_key
    )
    
    result = await waha.send_text_message(phone, message)
    
    # Log the message
    wa_message = WhatsAppMessage(
        order_id=order.id,
        phone_number=phone,
        message_type="order_update",
        content=message,
        status="sent" if result.get("success") else "failed",
        external_id=result.get("message_id"),
        error_message=result.get("error"),
        sent_at=datetime.now(timezone.utc) if result.get("success") else None
    )
    db.add(wa_message)

# ==================== ADMIN REPORTS ====================

@extra_router.get("/api/admin/reports/sales")
async def get_sales_report(
    period: str = "month",  # day, week, month, year
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    """Get sales report (admin)"""
    now = datetime.now(timezone.utc)
    
    # Determine date range
    if start_date and end_date:
        start = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
        end = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
    else:
        if period == "day":
            start = now.replace(hour=0, minute=0, second=0, microsecond=0)
            end = now
        elif period == "week":
            start = now - timedelta(days=7)
            end = now
        elif period == "month":
            start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
            end = now
        elif period == "year":
            start = now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
            end = now
        else:
            start = now - timedelta(days=30)
            end = now
    
    # Total sales
    sales_result = await db.execute(
        select(
            func.count(Order.id).label("total_orders"),
            func.sum(Order.total).label("total_revenue"),
            func.avg(Order.total).label("avg_order_value")
        )
        .where(
            and_(
                Order.created_at >= start,
                Order.created_at <= end,
                Order.status.in_(["paid", "shipped", "delivered"])
            )
        )
    )
    sales = sales_result.fetchone()
    
    # Sales by day
    daily_sales_result = await db.execute(
        select(
            func.date(Order.created_at).label("date"),
            func.count(Order.id).label("orders"),
            func.sum(Order.total).label("revenue")
        )
        .where(
            and_(
                Order.created_at >= start,
                Order.created_at <= end,
                Order.status.in_(["paid", "shipped", "delivered"])
            )
        )
        .group_by(func.date(Order.created_at))
        .order_by(func.date(Order.created_at))
    )
    daily_sales = daily_sales_result.fetchall()
    
    # Sales by payment method
    payment_method_result = await db.execute(
        select(
            Order.payment_method,
            func.count(Order.id).label("count"),
            func.sum(Order.total).label("total")
        )
        .where(
            and_(
                Order.created_at >= start,
                Order.created_at <= end,
                Order.status.in_(["paid", "shipped", "delivered"])
            )
        )
        .group_by(Order.payment_method)
    )
    by_payment = payment_method_result.fetchall()
    
    # Top selling products
    top_products = []
    orders_result = await db.execute(
        select(Order)
        .where(
            and_(
                Order.created_at >= start,
                Order.created_at <= end,
                Order.status.in_(["paid", "shipped", "delivered"])
            )
        )
    )
    orders = orders_result.scalars().all()
    
    product_sales = {}
    for order in orders:
        for item in (order.items or []):
            pid = item.get("perfume_id")
            if pid:
                if pid not in product_sales:
                    product_sales[pid] = {
                        "id": pid,
                        "name": item.get("perfume_name", "Unknown"),
                        "quantity": 0,
                        "revenue": 0
                    }
                product_sales[pid]["quantity"] += item.get("quantity", 0)
                product_sales[pid]["revenue"] += item.get("total_price", 0)
    
    top_products = sorted(product_sales.values(), key=lambda x: x["revenue"], reverse=True)[:10]
    
    return {
        "period": {
            "start": start.isoformat(),
            "end": end.isoformat(),
            "type": period
        },
        "summary": {
            "total_orders": sales.total_orders or 0,
            "total_revenue": float(sales.total_revenue or 0),
            "avg_order_value": float(sales.avg_order_value or 0)
        },
        "daily_sales": [
            {
                "date": str(d.date),
                "orders": d.orders,
                "revenue": float(d.revenue or 0)
            }
            for d in daily_sales
        ],
        "by_payment_method": [
            {
                "method": p.payment_method,
                "count": p.count,
                "total": float(p.total or 0)
            }
            for p in by_payment
        ],
        "top_products": top_products
    }

@extra_router.get("/api/admin/reports/leads")
async def get_leads_report(
    period: str = "month",
    db: AsyncSession = Depends(get_db)
):
    """Get leads report (admin)"""
    now = datetime.now(timezone.utc)
    
    if period == "week":
        start = now - timedelta(days=7)
    elif period == "month":
        start = now - timedelta(days=30)
    elif period == "year":
        start = now - timedelta(days=365)
    else:
        start = now - timedelta(days=30)
    
    # Total leads
    total_result = await db.execute(
        select(func.count(Lead.id)).where(Lead.created_at >= start)
    )
    total_leads = total_result.scalar()
    
    # Subscribed leads
    subscribed_result = await db.execute(
        select(func.count(Lead.id))
        .where(
            and_(
                Lead.created_at >= start,
                Lead.subscribed_newsletter == True
            )
        )
    )
    subscribed = subscribed_result.scalar()
    
    # Leads by day
    daily_result = await db.execute(
        select(
            func.date(Lead.created_at).label("date"),
            func.count(Lead.id).label("count")
        )
        .where(Lead.created_at >= start)
        .group_by(func.date(Lead.created_at))
        .order_by(func.date(Lead.created_at))
    )
    daily = daily_result.fetchall()
    
    # By source
    source_result = await db.execute(
        select(
            Lead.source,
            func.count(Lead.id).label("count")
        )
        .where(Lead.created_at >= start)
        .group_by(Lead.source)
    )
    by_source = source_result.fetchall()
    
    return {
        "period": period,
        "summary": {
            "total_leads": total_leads,
            "subscribed": subscribed,
            "conversion_rate": round((subscribed / total_leads * 100) if total_leads > 0 else 0, 2)
        },
        "daily": [
            {"date": str(d.date), "count": d.count}
            for d in daily
        ],
        "by_source": [
            {"source": s.source or "direct", "count": s.count}
            for s in by_source
        ]
    }

# ==================== WAHA ADMIN ROUTES ====================

@extra_router.get("/api/admin/whatsapp/status")
async def get_whatsapp_status(db: AsyncSession = Depends(get_db)):
    """Check WhatsApp/WAHA connection status"""
    settings = await get_settings(db)
    
    if not settings.waha_enabled:
        return {
            "enabled": False,
            "status": "disabled",
            "message": "WhatsApp não habilitado"
        }
    
    waha = WAHAService(
        api_url=settings.waha_api_url,
        session_name=settings.waha_session_name,
        api_key=settings.waha_api_key
    )
    
    status = await waha.check_session_status()
    
    return {
        "enabled": True,
        "api_url": settings.waha_api_url,
        "session_name": settings.waha_session_name,
        **status
    }

@extra_router.post("/api/admin/whatsapp/test")
async def test_whatsapp_message(
    phone: str,
    message: str = "Teste de integração WhatsApp - Imports Every Time 🎉",
    db: AsyncSession = Depends(get_db)
):
    """Send test WhatsApp message"""
    settings = await get_settings(db)
    
    if not settings.waha_enabled:
        raise HTTPException(status_code=400, detail="WhatsApp não habilitado")
    
    waha = WAHAService(
        api_url=settings.waha_api_url,
        session_name=settings.waha_session_name,
        api_key=settings.waha_api_key
    )
    
    result = await waha.send_text_message(phone, message)
    
    if result.get("success"):
        return {"status": "sent", "message_id": result.get("message_id")}
    
    raise HTTPException(status_code=400, detail=result.get("error", "Falha ao enviar"))

@extra_router.get("/api/admin/whatsapp/messages")
async def get_whatsapp_messages(
    limit: int = Query(default=50, le=100),
    db: AsyncSession = Depends(get_db)
):
    """Get WhatsApp message history"""
    result = await db.execute(
        select(WhatsAppMessage)
        .order_by(WhatsAppMessage.created_at.desc())
        .limit(limit)
    )
    messages = result.scalars().all()
    
    return [
        {
            "id": m.id,
            "order_id": m.order_id,
            "phone_number": m.phone_number,
            "message_type": m.message_type,
            "content": m.content[:100] + "..." if len(m.content) > 100 else m.content,
            "status": m.status,
            "created_at": m.created_at,
            "sent_at": m.sent_at
        }
        for m in messages
    ]
