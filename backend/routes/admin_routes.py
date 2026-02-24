from fastapi import APIRouter, HTTPException, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, delete, func, and_, or_
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta
from pydantic import BaseModel, EmailStr

from database import get_db
from models import (
    Perfume, PerfumeRating, User, Admin, Lead, Cart, Order, Payment,
    Promotion, Comment, LoyaltyLevel, LoyaltyTransaction, EmailCampaign,
    EmailLog, Settings, CommentStatusEnum, CampaignStatusEnum, 
    AbandonedCartNotification, Coupon
)
from services import (
    MercadoPagoService, CoraService, EmailService, LoyaltyService,
    get_order_confirmation_template, get_campaign_template,
    send_order_notification, AnalyticsService, CartAbandonmentService
)

admin_router = APIRouter(prefix="/api/admin", tags=["admin"])

# Dependency for admin auth will be added from server.py

# ==================== SCHEMAS ====================

class PerfumeCreate(BaseModel):
    name: str
    brand: str
    description: str
    price: float
    original_price: Optional[float] = None
    volume_ml: int
    gender: str = "unisex"
    olfactory_family: str
    pyramid: Dict[str, Any] = {}
    accords: List[Dict[str, Any]] = []
    images: List[str] = []
    stock: int = 0
    is_featured: bool = False
    is_promotion: bool = False
    launch_year: Optional[int] = None

class PromotionCreate(BaseModel):
    name: str
    description: str
    discount_percentage: float
    start_date: datetime
    end_date: datetime
    perfume_ids: List[str] = []
    is_active: bool = True
    banner_image: Optional[str] = None

class CampaignCreate(BaseModel):
    name: str
    subject: str
    html_content: str
    target_audience: str = "all"
    filters: Dict[str, Any] = {}
    scheduled_at: Optional[datetime] = None

class SettingsUpdate(BaseModel):
    whatsapp_number: Optional[str] = None
    store_name: Optional[str] = None
    store_email: Optional[str] = None
    mercadopago_enabled: Optional[bool] = None
    mercadopago_public_key: Optional[str] = None
    mercadopago_access_token: Optional[str] = None
    cora_enabled: Optional[bool] = None
    cora_client_id: Optional[str] = None
    cora_cert_path: Optional[str] = None
    cora_key_path: Optional[str] = None
    default_payment_gateway: Optional[str] = None
    email_provider: Optional[str] = None
    resend_api_key: Optional[str] = None
    smtp_host: Optional[str] = None
    smtp_port: Optional[int] = None
    smtp_user: Optional[str] = None
    smtp_password: Optional[str] = None
    smtp_use_tls: Optional[bool] = None
    sender_email: Optional[str] = None
    sender_name: Optional[str] = None
    loyalty_enabled: Optional[bool] = None
    points_per_real: Optional[int] = None
    points_value: Optional[float] = None

class LoyaltyLevelUpdate(BaseModel):
    name: str
    min_points: int
    discount_percentage: float
    points_multiplier: float = 1.0
    benefits: List[str] = []
    color: Optional[str] = None
    icon: Optional[str] = None

# Helper function to get settings
async def get_settings(db: AsyncSession) -> Settings:
    result = await db.execute(select(Settings).where(Settings.id == "global_settings"))
    settings = result.scalar_one_or_none()
    if not settings:
        settings = Settings()
        db.add(settings)
        await db.commit()
        await db.refresh(settings)
    return settings

# ==================== DASHBOARD ====================

@admin_router.get("/dashboard/stats")
async def get_dashboard_stats(db: AsyncSession = Depends(get_db)):
    # Totals
    total_perfumes = await db.scalar(select(func.count(Perfume.id)))
    total_leads = await db.scalar(select(func.count(Lead.id)))
    total_users = await db.scalar(select(func.count(User.id)))
    total_orders = await db.scalar(select(func.count(Order.id)))
    
    # Pending
    pending_orders = await db.scalar(
        select(func.count(Order.id)).where(Order.status == "pending")
    )
    pending_comments = await db.scalar(
        select(func.count(Comment.id)).where(Comment.status == "pending")
    )
    
    # Low stock
    low_stock = await db.scalar(
        select(func.count(Perfume.id)).where(Perfume.stock < 5)
    )
    
    # Revenue
    result = await db.execute(
        select(func.sum(Order.total))
        .where(Order.status.in_(["paid", "shipped", "delivered"]))
    )
    total_revenue = result.scalar() or 0
    
    # Today stats
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    
    today_orders = await db.scalar(
        select(func.count(Order.id)).where(Order.created_at >= today)
    )
    today_leads = await db.scalar(
        select(func.count(Lead.id)).where(Lead.created_at >= today)
    )
    today_revenue = await db.scalar(
        select(func.sum(Order.total))
        .where(and_(
            Order.created_at >= today,
            Order.status.in_(["paid", "shipped", "delivered"])
        ))
    ) or 0
    
    # Loyalty stats
    loyalty_users = await db.execute(
        select(User.loyalty_level, func.count(User.id))
        .group_by(User.loyalty_level)
    )
    loyalty_distribution = {row[0]: row[1] for row in loyalty_users.fetchall()}
    
    return {
        "totals": {
            "perfumes": total_perfumes,
            "leads": total_leads,
            "users": total_users,
            "orders": total_orders,
            "revenue": total_revenue
        },
        "pending": {
            "orders": pending_orders,
            "comments": pending_comments
        },
        "alerts": {
            "low_stock": low_stock
        },
        "today": {
            "orders": today_orders,
            "leads": today_leads,
            "revenue": today_revenue
        },
        "loyalty_distribution": loyalty_distribution
    }

# ==================== PERFUME MANAGEMENT ====================

@admin_router.post("/perfumes")
async def create_perfume(perfume_data: PerfumeCreate, db: AsyncSession = Depends(get_db)):
    perfume = Perfume(**perfume_data.model_dump())
    db.add(perfume)
    await db.commit()
    await db.refresh(perfume)
    return perfume

@admin_router.put("/perfumes/{perfume_id}")
async def update_perfume(perfume_id: str, perfume_data: PerfumeCreate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Perfume).where(Perfume.id == perfume_id))
    perfume = result.scalar_one_or_none()
    
    if not perfume:
        raise HTTPException(status_code=404, detail="Perfume not found")
    
    for key, value in perfume_data.model_dump().items():
        setattr(perfume, key, value)
    
    perfume.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(perfume)
    return perfume

@admin_router.delete("/perfumes/{perfume_id}")
async def delete_perfume(perfume_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Perfume).where(Perfume.id == perfume_id))
    perfume = result.scalar_one_or_none()
    
    if not perfume:
        raise HTTPException(status_code=404, detail="Perfume not found")
    
    await db.delete(perfume)
    await db.commit()
    return {"status": "deleted"}

# ==================== LEAD MANAGEMENT ====================

@admin_router.get("/leads")
async def get_all_leads(
    limit: int = Query(default=50, le=100),
    skip: int = 0,
    subscribed: Optional[bool] = None,
    db: AsyncSession = Depends(get_db)
):
    query = select(Lead)
    
    if subscribed is not None:
        query = query.where(Lead.subscribed_newsletter == subscribed)
    
    query = query.order_by(Lead.last_activity.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    leads = result.scalars().all()
    
    return [
        {
            "id": lead.id,
            "email": lead.email,
            "name": lead.name,
            "phone": lead.phone,
            "source": lead.source,
            "visits": lead.visits,
            "subscribed_newsletter": lead.subscribed_newsletter,
            "products_viewed": lead.products_viewed,
            "created_at": lead.created_at,
            "last_activity": lead.last_activity
        }
        for lead in leads
    ]

@admin_router.get("/leads/stats")
async def get_lead_stats(db: AsyncSession = Depends(get_db)):
    total = await db.scalar(select(func.count(Lead.id)))
    subscribed = await db.scalar(
        select(func.count(Lead.id)).where(Lead.subscribed_newsletter.is_(True))
    )
    
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    today_leads = await db.scalar(
        select(func.count(Lead.id)).where(Lead.created_at >= today)
    )
    
    # By source
    by_source = await db.execute(
        select(Lead.source, func.count(Lead.id)).group_by(Lead.source)
    )
    source_stats = {row[0]: row[1] for row in by_source.fetchall()}
    
    return {
        "total": total,
        "subscribed": subscribed,
        "today": today_leads,
        "by_source": source_stats
    }

# ==================== ORDER MANAGEMENT ====================

@admin_router.get("/orders")
async def get_all_orders(
    status: Optional[str] = None,
    limit: int = Query(default=50, le=100),
    skip: int = 0,
    db: AsyncSession = Depends(get_db)
):
    query = select(Order)
    
    if status:
        query = query.where(Order.status == status)
    
    query = query.order_by(Order.created_at.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    orders = result.scalars().all()
    
    return [
        {
            "id": order.id,
            "user_id": order.user_id,
            "items": order.items,
            "subtotal": order.subtotal,
            "discount": order.discount,
            "loyalty_discount": order.loyalty_discount,
            "total": order.total,
            "status": order.status,
            "payment_method": order.payment_method,
            "payment_gateway": order.payment_gateway,
            "shipping_address": order.shipping_address,
            "created_at": order.created_at,
            "paid_at": order.paid_at
        }
        for order in orders
    ]

@admin_router.put("/orders/{order_id}/status")
async def update_order_status(order_id: str, status: str, db: AsyncSession = Depends(get_db)):
    valid_statuses = ["pending", "awaiting_payment", "paid", "processing", "shipped", "delivered", "cancelled"]
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")
    
    result = await db.execute(select(Order).where(Order.id == order_id))
    order = result.scalar_one_or_none()
    
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    old_status = order.status
    order.status = status
    order.updated_at = datetime.now(timezone.utc)
    
    if status == "paid" and not order.paid_at:
        order.paid_at = datetime.now(timezone.utc)
    
    await db.commit()
    
    # Send notifications on status change
    if old_status != status:
        await send_order_notification(db, order, old_status, status)
    
    return {"status": "updated", "old_status": old_status, "new_status": status}

# ==================== PROMOTION MANAGEMENT ====================

@admin_router.get("/promotions")
async def get_promotions(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Promotion).order_by(Promotion.created_at.desc())
    )
    return result.scalars().all()

@admin_router.post("/promotions")
async def create_promotion(promo_data: PromotionCreate, db: AsyncSession = Depends(get_db)):
    promo = Promotion(**promo_data.model_dump())
    db.add(promo)
    await db.commit()
    await db.refresh(promo)
    return promo

@admin_router.put("/promotions/{promo_id}")
async def update_promotion(promo_id: str, promo_data: PromotionCreate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Promotion).where(Promotion.id == promo_id))
    promo = result.scalar_one_or_none()
    
    if not promo:
        raise HTTPException(status_code=404, detail="Promotion not found")
    
    for key, value in promo_data.model_dump().items():
        setattr(promo, key, value)
    
    await db.commit()
    await db.refresh(promo)
    return promo

@admin_router.delete("/promotions/{promo_id}")
async def delete_promotion(promo_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Promotion).where(Promotion.id == promo_id))
    promo = result.scalar_one_or_none()
    
    if not promo:
        raise HTTPException(status_code=404, detail="Promotion not found")
    
    await db.delete(promo)
    await db.commit()
    return {"status": "deleted"}

# ==================== COMMENT MODERATION ====================

@admin_router.get("/comments")
async def get_comments(
    status: Optional[str] = None,
    limit: int = Query(default=50, le=100),
    skip: int = 0,
    db: AsyncSession = Depends(get_db)
):
    query = select(Comment)
    
    if status:
        query = query.where(Comment.status == status)
    
    query = query.order_by(Comment.created_at.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    comments = result.scalars().all()
    
    # Get perfume and user info
    results = []
    for comment in comments:
        perfume_result = await db.execute(select(Perfume).where(Perfume.id == comment.perfume_id))
        perfume = perfume_result.scalar_one_or_none()
        
        user_result = await db.execute(select(User).where(User.id == comment.user_id))
        user = user_result.scalar_one_or_none()
        
        results.append({
            "id": comment.id,
            "content": comment.content,
            "rating": comment.rating,
            "status": comment.status,
            "created_at": comment.created_at,
            "perfume": {
                "id": perfume.id,
                "name": perfume.name
            } if perfume else None,
            "user": {
                "id": user.id,
                "name": user.name,
                "email": user.email
            } if user else None
        })
    
    return results

@admin_router.put("/comments/{comment_id}/approve")
async def approve_comment(comment_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Comment).where(Comment.id == comment_id))
    comment = result.scalar_one_or_none()
    
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")
    
    comment.status = CommentStatusEnum.approved.value
    comment.moderated_at = datetime.now(timezone.utc)
    
    await db.commit()
    return {"status": "approved"}

@admin_router.put("/comments/{comment_id}/reject")
async def reject_comment(comment_id: str, reason: Optional[str] = None, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Comment).where(Comment.id == comment_id))
    comment = result.scalar_one_or_none()
    
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")
    
    comment.status = CommentStatusEnum.rejected.value
    comment.moderated_at = datetime.now(timezone.utc)
    comment.rejection_reason = reason
    
    await db.commit()
    return {"status": "rejected"}

# ==================== USER MANAGEMENT ====================

@admin_router.get("/users")
async def get_users(
    limit: int = Query(default=50, le=100),
    skip: int = 0,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(User).order_by(User.created_at.desc()).offset(skip).limit(limit)
    )
    users = result.scalars().all()
    
    return [
        {
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "phone": user.phone,
            "loyalty_level": user.loyalty_level,
            "loyalty_points": user.loyalty_points,
            "total_spent": user.total_spent,
            "is_active": user.is_active,
            "created_at": user.created_at
        }
        for user in users
    ]

@admin_router.put("/users/{user_id}/add-points")
async def admin_add_points(user_id: str, points: int, description: str = "Pontos adicionados pelo admin", db: AsyncSession = Depends(get_db)):
    loyalty_service = LoyaltyService(db)
    user = await loyalty_service.add_points(user_id, points, description=description)
    
    return {
        "user_id": user.id,
        "new_points": user.loyalty_points,
        "level": user.loyalty_level
    }

# ==================== LOYALTY MANAGEMENT ====================

@admin_router.get("/loyalty/levels")
async def get_loyalty_levels(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(LoyaltyLevel).order_by(LoyaltyLevel.min_points)
    )
    return result.scalars().all()

@admin_router.put("/loyalty/levels/{level_id}")
async def update_loyalty_level(level_id: str, level_data: LoyaltyLevelUpdate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(LoyaltyLevel).where(LoyaltyLevel.id == level_id))
    level = result.scalar_one_or_none()
    
    if not level:
        raise HTTPException(status_code=404, detail="Level not found")
    
    for key, value in level_data.model_dump().items():
        setattr(level, key, value)
    
    await db.commit()
    await db.refresh(level)
    return level

# ==================== EMAIL CAMPAIGNS ====================

@admin_router.get("/campaigns")
async def get_campaigns(
    status: Optional[str] = None,
    limit: int = Query(default=50, le=100),
    skip: int = 0,
    db: AsyncSession = Depends(get_db)
):
    query = select(EmailCampaign)
    
    if status:
        query = query.where(EmailCampaign.status == status)
    
    query = query.order_by(EmailCampaign.created_at.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    
    return result.scalars().all()

@admin_router.post("/campaigns")
async def create_campaign(campaign_data: CampaignCreate, db: AsyncSession = Depends(get_db)):
    campaign = EmailCampaign(**campaign_data.model_dump())
    db.add(campaign)
    await db.commit()
    await db.refresh(campaign)
    return campaign

@admin_router.post("/campaigns/{campaign_id}/send")
async def send_campaign(campaign_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(EmailCampaign).where(EmailCampaign.id == campaign_id))
    campaign = result.scalar_one_or_none()
    
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    
    if campaign.status == CampaignStatusEnum.sent.value:
        raise HTTPException(status_code=400, detail="Campaign already sent")
    
    # Get recipients based on target audience
    if campaign.target_audience == "all":
        lead_result = await db.execute(
            select(Lead).where(Lead.subscribed_newsletter.is_(True))
        )
        leads = lead_result.scalars().all()
        recipients = [lead.email for lead in leads if lead.email]
        
        user_result = await db.execute(select(User))
        users = user_result.scalars().all()
        recipients.extend([user.email for user in users])
        
        recipients = list(set(recipients))  # Remove duplicates
    else:
        recipients = []
    
    if not recipients:
        raise HTTPException(status_code=400, detail="No recipients found")
    
    # Get settings and send emails
    settings = await get_settings(db)
    
    email_service = EmailService(
        provider=settings.email_provider,
        resend_api_key=settings.resend_api_key,
        smtp_host=settings.smtp_host,
        smtp_port=settings.smtp_port,
        smtp_user=settings.smtp_user,
        smtp_password=settings.smtp_password,
        sender_email=settings.sender_email,
        sender_name=settings.sender_name
    )
    
    if not email_service.is_configured():
        raise HTTPException(status_code=400, detail="Email service not configured")
    
    campaign.total_recipients = len(recipients)
    campaign.status = CampaignStatusEnum.sent.value
    campaign.sent_at = datetime.now(timezone.utc)
    
    # Send emails
    send_result = await email_service.send_bulk_emails(
        recipients,
        campaign.subject,
        campaign.html_content
    )
    
    campaign.total_sent = send_result["sent"]
    
    await db.commit()
    
    return {
        "campaign_id": campaign.id,
        "total_recipients": campaign.total_recipients,
        "total_sent": campaign.total_sent,
        "failed": send_result["failed"]
    }

# ==================== SETTINGS MANAGEMENT ====================

@admin_router.get("/settings")
async def get_admin_settings(db: AsyncSession = Depends(get_db)):
    settings = await get_settings(db)
    return {
        "id": settings.id,
        "whatsapp_number": settings.whatsapp_number,
        "store_name": settings.store_name,
        "store_email": settings.store_email,
        "currency": settings.currency,
        
        # Payment
        "mercadopago_enabled": settings.mercadopago_enabled,
        "mercadopago_public_key": settings.mercadopago_public_key,
        "mercadopago_configured": bool(settings.mercadopago_access_token),
        
        "cora_enabled": settings.cora_enabled,
        "cora_configured": bool(settings.cora_client_id and settings.cora_cert_path and settings.cora_key_path),
        
        "default_payment_gateway": settings.default_payment_gateway,
        
        # Email
        "email_provider": settings.email_provider,
        "resend_configured": bool(settings.resend_api_key),
        "smtp_configured": bool(settings.smtp_host and settings.smtp_user),
        "smtp_host": settings.smtp_host,
        "smtp_port": settings.smtp_port,
        "smtp_user": settings.smtp_user,
        "smtp_use_tls": settings.smtp_use_tls,
        "sender_email": settings.sender_email,
        "sender_name": settings.sender_name,
        
        # Loyalty
        "loyalty_enabled": settings.loyalty_enabled,
        "points_per_real": settings.points_per_real,
        "points_value": settings.points_value,
        
        # WAHA/WhatsApp
        "waha_enabled": settings.waha_enabled,
        "waha_api_url": settings.waha_api_url,
        "waha_session_name": settings.waha_session_name,
        "waha_configured": bool(settings.waha_api_url),
        "whatsapp_notifications_enabled": settings.whatsapp_notifications_enabled if hasattr(settings, 'whatsapp_notifications_enabled') else True
    }

@admin_router.put("/settings")
async def update_settings(settings_data: SettingsUpdate, db: AsyncSession = Depends(get_db)):
    settings = await get_settings(db)
    
    for key, value in settings_data.model_dump(exclude_unset=True).items():
        if value is not None:
            setattr(settings, key, value)
    
    settings.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(settings)
    
    return {"status": "updated"}

# ==================== PAYMENT CONFIG TEST ====================

@admin_router.post("/settings/test-mercadopago")
async def test_mercadopago_config(db: AsyncSession = Depends(get_db)):
    settings = await get_settings(db)
    
    if not settings.mercadopago_access_token:
        return {"status": "error", "message": "Access token not configured"}
    
    mp_service = MercadoPagoService(settings.mercadopago_access_token)
    
    try:
        # Test by getting account info
        result = mp_service.sdk.user().get()
        if result["status"] == 200:
            return {
                "status": "success",
                "message": "Mercado Pago connected successfully",
                "account": result["response"].get("email")
            }
        return {"status": "error", "message": "Failed to connect"}
    except Exception as e:
        return {"status": "error", "message": str(e)}

@admin_router.post("/settings/test-cora")
async def test_cora_config(db: AsyncSession = Depends(get_db)):
    settings = await get_settings(db)
    
    if not all([settings.cora_client_id, settings.cora_cert_path, settings.cora_key_path]):
        return {"status": "error", "message": "Cora credentials not fully configured"}
    
    cora_service = CoraService(
        client_id=settings.cora_client_id,
        cert_path=settings.cora_cert_path,
        key_path=settings.cora_key_path
    )
    
    if cora_service._authenticate():
        return {"status": "success", "message": "Cora connected successfully"}
    return {"status": "error", "message": "Failed to authenticate with Cora"}

@admin_router.post("/settings/test-email")
async def test_email_config(test_email: str, db: AsyncSession = Depends(get_db)):
    settings = await get_settings(db)
    
    email_service = EmailService(
        provider=settings.email_provider,
        resend_api_key=settings.resend_api_key,
        smtp_host=settings.smtp_host,
        smtp_port=settings.smtp_port,
        smtp_user=settings.smtp_user,
        smtp_password=settings.smtp_password,
        sender_email=settings.sender_email,
        sender_name=settings.sender_name
    )
    
    if not email_service.is_configured():
        return {"status": "error", "message": f"Email provider '{settings.email_provider}' not configured"}
    
    result = await email_service.send_email(
        test_email,
        "Teste de Configuração - Imports Every Time",
        "<h1>Teste de Email</h1><p>Se você recebeu este email, a configuração está funcionando corretamente!</p>"
    )
    
    if result["success"]:
        return {"status": "success", "message": f"Test email sent to {test_email}"}
    return {"status": "error", "message": result.get("error", "Unknown error")}


# ==================== ANALYTICS ====================

@admin_router.get("/analytics/dashboard")
async def get_analytics_dashboard(
    period: str = Query("month", description="Time period: today, yesterday, week, month, quarter, year"),
    db: AsyncSession = Depends(get_db)
):
    """Get complete analytics dashboard data"""
    analytics = AnalyticsService(db)
    return await analytics.get_full_dashboard(period)

@admin_router.get("/analytics/sales")
async def get_sales_analytics(
    period: str = Query("month"),
    db: AsyncSession = Depends(get_db)
):
    """Get sales overview and trends"""
    analytics = AnalyticsService(db)
    return {
        "overview": await analytics.get_sales_overview(period),
        "by_day": await analytics.get_sales_by_day(period)
    }

@admin_router.get("/analytics/products")
async def get_product_analytics(
    period: str = Query("month"),
    limit: int = Query(10),
    db: AsyncSession = Depends(get_db)
):
    """Get top products analytics"""
    analytics = AnalyticsService(db)
    return {
        "top_products": await analytics.get_top_products(period, limit)
    }

@admin_router.get("/analytics/customers")
async def get_customer_analytics(
    period: str = Query("month"),
    db: AsyncSession = Depends(get_db)
):
    """Get customer acquisition and retention metrics"""
    analytics = AnalyticsService(db)
    return await analytics.get_customer_metrics(period)

@admin_router.get("/analytics/marketing")
async def get_marketing_analytics(
    period: str = Query("month"),
    db: AsyncSession = Depends(get_db)
):
    """Get marketing funnel metrics"""
    analytics = AnalyticsService(db)
    return await analytics.get_marketing_metrics(period)

@admin_router.get("/analytics/loyalty")
async def get_loyalty_analytics(
    period: str = Query("month"),
    db: AsyncSession = Depends(get_db)
):
    """Get loyalty program metrics"""
    analytics = AnalyticsService(db)
    return await analytics.get_loyalty_metrics(period)

# ==================== CART ABANDONMENT ====================

@admin_router.get("/abandoned-carts")
async def get_abandoned_carts(
    hours: Optional[int] = Query(None, description="Hours threshold (default from settings)"),
    status: Optional[str] = Query(None, description="Filter: notified, not_notified"),
    has_email: Optional[bool] = Query(None),
    has_phone: Optional[bool] = Query(None),
    min_value: Optional[float] = Query(None),
    max_value: Optional[float] = Query(None),
    product_id: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    skip: int = Query(0),
    limit: int = Query(50),
    db: AsyncSession = Depends(get_db)
):
    """Get list of abandoned carts with filters"""
    service = CartAbandonmentService(db)
    
    # Parse dates
    df = datetime.fromisoformat(date_from) if date_from else None
    dt = datetime.fromisoformat(date_to) if date_to else None
    
    return await service.get_abandoned_carts(
        hours_threshold=hours,
        status_filter=status,
        has_email=has_email,
        has_phone=has_phone,
        min_value=min_value,
        max_value=max_value,
        product_id=product_id,
        date_from=df,
        date_to=dt,
        skip=skip,
        limit=limit
    )

@admin_router.get("/abandoned-carts/stats")
async def get_abandonment_stats(
    db: AsyncSession = Depends(get_db)
):
    """Get abandonment statistics summary"""
    service = CartAbandonmentService(db)
    settings = await service.get_settings()
    
    # Get counts
    total_result = await service.get_abandoned_carts(limit=1000)
    total_abandoned = total_result["total"]
    
    not_notified = len([c for c in total_result["items"] if not c["already_notified"]])
    notified = total_abandoned - not_notified
    
    # Get notification stats
    notifications = await service.get_notifications()
    sent_count = len([n for n in notifications["items"] if n["status"] == "sent"])
    converted_count = len([n for n in notifications["items"] if n["status"] == "converted"])
    
    return {
        "total_abandoned": total_abandoned,
        "not_notified": not_notified,
        "notified": notified,
        "notifications_sent": sent_count,
        "conversions": converted_count,
        "recovery_rate": round(converted_count / sent_count * 100, 1) if sent_count > 0 else 0,
        "settings": {
            "hours_threshold": settings.cart_abandonment_hours if settings else 48,
            "email_enabled": settings.cart_abandonment_email_enabled if settings else True,
            "whatsapp_enabled": settings.cart_abandonment_whatsapp_enabled if settings else True,
            "default_coupon_id": settings.cart_abandonment_coupon_id if settings else None
        }
    }

class CreateNotificationRequest(BaseModel):
    cart_ids: List[str]
    coupon_id: Optional[str] = None
    notification_type: str = "both"  # email, whatsapp, both
    auto_authorize: bool = False

@admin_router.post("/abandoned-carts/notify")
async def create_abandonment_notifications(
    request: CreateNotificationRequest,
    admin_id: str = Query(..., description="Admin ID for authorization"),
    db: AsyncSession = Depends(get_db)
):
    """Create notifications for selected abandoned carts"""
    service = CartAbandonmentService(db)
    
    created = 0
    errors = []
    
    for cart_id in request.cart_ids:
        try:
            notification = await service.create_notification(
                cart_id=cart_id,
                coupon_id=request.coupon_id,
                notification_type=request.notification_type,
                admin_id=admin_id if request.auto_authorize else None,
                auto_authorize=request.auto_authorize
            )
            if notification:
                created += 1
            else:
                errors.append(f"Cart {cart_id}: already notified or not found")
        except Exception as e:
            errors.append(f"Cart {cart_id}: {str(e)}")
    
    return {
        "created": created,
        "errors": errors,
        "total_requested": len(request.cart_ids)
    }

class AuthorizeNotificationsRequest(BaseModel):
    notification_ids: List[str]
    coupon_id: Optional[str] = None

@admin_router.post("/abandoned-carts/authorize")
async def authorize_notifications(
    request: AuthorizeNotificationsRequest,
    admin_id: str = Query(..., description="Admin ID for authorization"),
    db: AsyncSession = Depends(get_db)
):
    """Authorize pending notifications for sending"""
    service = CartAbandonmentService(db)
    
    count = await service.authorize_notifications(
        notification_ids=request.notification_ids,
        admin_id=admin_id,
        coupon_id=request.coupon_id
    )
    
    return {
        "authorized": count,
        "total_requested": len(request.notification_ids)
    }

@admin_router.post("/abandoned-carts/send/{notification_id}")
async def send_single_notification(
    notification_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Send a single notification"""
    service = CartAbandonmentService(db)
    return await service.send_notification(notification_id)

@admin_router.post("/abandoned-carts/send-all")
async def send_all_authorized_notifications(
    db: AsyncSession = Depends(get_db)
):
    """Send all authorized notifications"""
    service = CartAbandonmentService(db)
    return await service.send_authorized_notifications()

@admin_router.get("/abandoned-carts/notifications")
async def get_notifications_list(
    status: Optional[str] = Query(None, description="Filter by status: pending, authorized, sent, failed, converted"),
    skip: int = Query(0),
    limit: int = Query(50),
    db: AsyncSession = Depends(get_db)
):
    """Get list of abandonment notifications"""
    service = CartAbandonmentService(db)
    return await service.get_notifications(status=status, skip=skip, limit=limit)

@admin_router.put("/settings/abandonment")
async def update_abandonment_settings(
    hours: Optional[int] = Query(None),
    email_enabled: Optional[bool] = Query(None),
    whatsapp_enabled: Optional[bool] = Query(None),
    default_coupon_id: Optional[str] = Query(None),
    admin_email_enabled: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db)
):
    """Update cart abandonment settings"""
    settings = await get_settings(db)
    
    if hours is not None:
        settings.cart_abandonment_hours = hours
    if email_enabled is not None:
        settings.cart_abandonment_email_enabled = email_enabled
    if whatsapp_enabled is not None:
        settings.cart_abandonment_whatsapp_enabled = whatsapp_enabled
    if default_coupon_id is not None:
        settings.cart_abandonment_coupon_id = default_coupon_id
    if admin_email_enabled is not None:
        settings.admin_abandonment_email_enabled = admin_email_enabled
    
    await db.commit()
    
    return {
        "hours_threshold": settings.cart_abandonment_hours,
        "email_enabled": settings.cart_abandonment_email_enabled,
        "whatsapp_enabled": settings.cart_abandonment_whatsapp_enabled,
        "default_coupon_id": settings.cart_abandonment_coupon_id,
        "admin_email_enabled": settings.admin_abandonment_email_enabled
    }


# ==================== REPORTS ====================

@admin_router.get("/reports/sales")
async def get_sales_report(
    period: str = Query("month"),
    db: AsyncSession = Depends(get_db)
):
    """Get detailed sales report"""
    now = datetime.now(timezone.utc)
    
    # Define period start
    if period == "day":
        start_date = now.replace(hour=0, minute=0, second=0, microsecond=0)
    elif period == "week":
        start_date = now - timedelta(days=7)
    elif period == "month":
        start_date = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    elif period == "quarter":
        quarter_start = ((now.month - 1) // 3) * 3 + 1
        start_date = now.replace(month=quarter_start, day=1, hour=0, minute=0, second=0, microsecond=0)
    elif period == "year":
        start_date = now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
    else:
        start_date = now - timedelta(days=30)
    
    # Get orders in period
    orders_result = await db.execute(
        select(Order).where(Order.created_at >= start_date)
    )
    orders = orders_result.scalars().all()
    
    # Calculate summary
    total_revenue = sum(o.total for o in orders if o.payment_status == "paid")
    total_orders = len(orders)
    paid_orders = len([o for o in orders if o.payment_status == "paid"])
    avg_order_value = total_revenue / paid_orders if paid_orders > 0 else 0
    
    # By status
    status_counts = {}
    for o in orders:
        if o.status not in status_counts:
            status_counts[o.status] = {"count": 0, "total": 0}
        status_counts[o.status]["count"] += 1
        status_counts[o.status]["total"] += o.total
    
    by_status = [
        {"status": status, "count": data["count"], "total": data["total"]}
        for status, data in status_counts.items()
    ]
    
    # By payment method
    payment_counts = {}
    for o in orders:
        method = o.payment_method or "pending"
        if method not in payment_counts:
            payment_counts[method] = {"count": 0, "total": 0}
        payment_counts[method]["count"] += 1
        payment_counts[method]["total"] += o.total
    
    by_payment_method = [
        {"method": method, "count": data["count"], "total": data["total"]}
        for method, data in payment_counts.items()
    ]
    
    # By day
    daily_data = {}
    for o in orders:
        day = o.created_at.strftime("%Y-%m-%d")
        if day not in daily_data:
            daily_data[day] = {"date": day, "orders": 0, "revenue": 0}
        daily_data[day]["orders"] += 1
        if o.payment_status == "paid":
            daily_data[day]["revenue"] += o.total
    
    by_day = sorted(daily_data.values(), key=lambda x: x["date"])
    
    # Top products
    product_sales = {}
    for o in orders:
        if o.payment_status == "paid" and o.items:
            for item in o.items:
                pid = item.get("perfume_id", "unknown")
                if pid not in product_sales:
                    product_sales[pid] = {
                        "id": pid,
                        "name": item.get("perfume_name", "Unknown"),
                        "quantity": 0,
                        "revenue": 0
                    }
                product_sales[pid]["quantity"] += item.get("quantity", 1)
                product_sales[pid]["revenue"] += item.get("price", 0) * item.get("quantity", 1)
    
    top_products = sorted(product_sales.values(), key=lambda x: x["revenue"], reverse=True)[:10]
    
    return {
        "summary": {
            "total_revenue": total_revenue,
            "total_orders": total_orders,
            "paid_orders": paid_orders,
            "avg_order_value": avg_order_value
        },
        "by_status": by_status,
        "by_payment_method": by_payment_method,
        "by_day": by_day,
        "top_products": top_products
    }


@admin_router.get("/reports/leads")
async def get_leads_report(
    period: str = Query("month"),
    db: AsyncSession = Depends(get_db)
):
    """Get detailed leads report"""
    now = datetime.now(timezone.utc)
    
    # Define period start
    if period == "day":
        start_date = now.replace(hour=0, minute=0, second=0, microsecond=0)
    elif period == "week":
        start_date = now - timedelta(days=7)
    elif period == "month":
        start_date = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    elif period == "quarter":
        quarter_start = ((now.month - 1) // 3) * 3 + 1
        start_date = now.replace(month=quarter_start, day=1, hour=0, minute=0, second=0, microsecond=0)
    elif period == "year":
        start_date = now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
    else:
        start_date = now - timedelta(days=30)
    
    # Get all leads
    all_leads_result = await db.execute(select(Lead))
    all_leads = all_leads_result.scalars().all()
    
    # Get leads in period
    new_leads_result = await db.execute(
        select(Lead).where(Lead.created_at >= start_date)
    )
    new_leads = new_leads_result.scalars().all()
    
    # Calculate conversion (leads who became users)
    users_result = await db.execute(select(User))
    users = users_result.scalars().all()
    user_emails = {u.email for u in users}
    converted_leads = len([lead for lead in all_leads if lead.email in user_emails])
    conversion_rate = (converted_leads / len(all_leads) * 100) if all_leads else 0
    
    # By source
    source_counts = {}
    for lead in new_leads:
        source = lead.source or "direct"
        if source not in source_counts:
            source_counts[source] = 0
        source_counts[source] += 1
    
    by_source = [
        {"source": source, "count": count}
        for source, count in source_counts.items()
    ]
    
    # By day
    daily_data = {}
    for lead in new_leads:
        day = lead.created_at.strftime("%Y-%m-%d")
        if day not in daily_data:
            daily_data[day] = {"date": day, "count": 0, "subscribed": 0}
        daily_data[day]["count"] += 1
        if lead.subscribed_newsletter:
            daily_data[day]["subscribed"] += 1
    
    by_day = sorted(daily_data.values(), key=lambda x: x["date"])
    
    return {
        "summary": {
            "total_leads": len(all_leads),
            "new_leads": len(new_leads),
            "subscribed": len([lead for lead in all_leads if lead.subscribed_newsletter]),
            "conversion_rate": round(conversion_rate, 1)
        },
        "by_source": by_source,
        "by_day": by_day
    }

