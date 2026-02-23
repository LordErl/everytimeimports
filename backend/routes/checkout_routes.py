from fastapi import APIRouter, HTTPException, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional, Dict, Any
from datetime import datetime, timezone, timedelta
from pydantic import BaseModel, EmailStr
import logging
import json

from database import get_db
from models import (
    User, Cart, Order, Payment, Perfume, Settings,
    OrderStatusEnum, PaymentMethodEnum
)
from services import (
    MercadoPagoService, CoraService, EmailService, LoyaltyService,
    get_order_confirmation_template, send_order_notification
)

logger = logging.getLogger(__name__)

checkout_router = APIRouter(prefix="/api/checkout", tags=["checkout"])

# ==================== SCHEMAS ====================

class CheckoutRequest(BaseModel):
    cart_id: str
    payment_method: str  # pix, credit_card, boleto
    payment_gateway: str = "mercadopago"  # mercadopago, cora
    payer_name: str
    payer_email: EmailStr
    payer_document: str  # CPF
    shipping_address: Dict[str, str]
    use_loyalty_discount: bool = True
    use_points: int = 0

class CheckoutResponse(BaseModel):
    order_id: str
    total: float
    payment_method: str
    payment_gateway: str
    payment_data: Dict[str, Any]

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

# ==================== CHECKOUT ROUTES ====================

@checkout_router.post("/calculate")
async def calculate_checkout(
    cart_id: str,
    user_id: Optional[str] = None,
    use_loyalty_discount: bool = True,
    use_points: int = 0,
    db: AsyncSession = Depends(get_db)
):
    """Calculate checkout totals with discounts"""
    result = await db.execute(select(Cart).where(Cart.id == cart_id))
    cart = result.scalar_one_or_none()
    
    if not cart or not cart.items:
        raise HTTPException(status_code=404, detail="Cart not found or empty")
    
    subtotal = cart.total
    loyalty_discount = 0
    points_discount = 0
    
    # Get loyalty discount if user is logged in
    if user_id and use_loyalty_discount:
        user_result = await db.execute(select(User).where(User.id == user_id))
        user = user_result.scalar_one_or_none()
        
        if user:
            loyalty_service = LoyaltyService(db)
            discount_info = await loyalty_service.calculate_discount(user, subtotal)
            loyalty_discount = discount_info["discount_amount"]
    
    # Calculate points discount
    if user_id and use_points > 0:
        user_result = await db.execute(select(User).where(User.id == user_id))
        user = user_result.scalar_one_or_none()
        
        if user and user.loyalty_points >= use_points:
            settings = await get_settings(db)
            points_discount = use_points * settings.points_value
    
    total = subtotal - loyalty_discount - points_discount
    
    return {
        "subtotal": subtotal,
        "loyalty_discount": loyalty_discount,
        "points_discount": points_discount,
        "points_used": use_points,
        "total": max(0, total)
    }

@checkout_router.post("/create-order")
async def create_order(
    request: CheckoutRequest,
    user_id: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    """Create order and initiate payment"""
    # Get cart
    cart_result = await db.execute(select(Cart).where(Cart.id == request.cart_id))
    cart = cart_result.scalar_one_or_none()
    
    if not cart or not cart.items:
        raise HTTPException(status_code=404, detail="Cart not found or empty")
    
    # Get settings
    settings = await get_settings(db)
    
    # Calculate totals
    subtotal = cart.total
    loyalty_discount = 0
    points_discount = 0
    points_earned = 0
    
    user = None
    if user_id:
        user_result = await db.execute(select(User).where(User.id == user_id))
        user = user_result.scalar_one_or_none()
        
        if user:
            loyalty_service = LoyaltyService(db)
            
            # Calculate loyalty discount
            if request.use_loyalty_discount:
                discount_info = await loyalty_service.calculate_discount(user, subtotal)
                loyalty_discount = discount_info["discount_amount"]
            
            # Calculate points discount
            if request.use_points > 0 and user.loyalty_points >= request.use_points:
                points_discount = request.use_points * settings.points_value
    
    total = max(0, subtotal - loyalty_discount - points_discount)
    
    # Calculate points to earn
    if user and settings.loyalty_enabled:
        loyalty_service = LoyaltyService(db)
        points_earned = await loyalty_service.calculate_points_for_purchase(
            user, total, settings.points_per_real
        )
    
    # Build order items with perfume details
    order_items = []
    for item in cart.items:
        perfume_result = await db.execute(
            select(Perfume).where(Perfume.id == item["perfume_id"])
        )
        perfume = perfume_result.scalar_one_or_none()
        
        order_items.append({
            "perfume_id": item["perfume_id"],
            "perfume_name": perfume.name if perfume else "Unknown",
            "quantity": item["quantity"],
            "unit_price": item["price"],
            "total_price": item["price"] * item["quantity"]
        })
    
    # Create order
    order = Order(
        user_id=user_id,
        items=order_items,
        subtotal=subtotal,
        discount=0,
        loyalty_discount=loyalty_discount,
        points_used=request.use_points,
        points_earned=points_earned,
        total=total,
        shipping_address=request.shipping_address,
        status=OrderStatusEnum.awaiting_payment.value,
        payment_method=request.payment_method,
        payment_gateway=request.payment_gateway
    )
    db.add(order)
    await db.flush()  # Get the order ID
    
    # Process payment based on gateway and method
    payment_data = {}
    
    try:
        if request.payment_gateway == "mercadopago":
            if not settings.mercadopago_enabled or not settings.mercadopago_access_token:
                raise HTTPException(status_code=400, detail="Mercado Pago not configured")
            
            mp_service = MercadoPagoService(settings.mercadopago_access_token)
            
            if request.payment_method == "pix":
                result = mp_service.create_pix_payment(
                    amount=total,
                    payer_email=request.payer_email,
                    payer_name=request.payer_name,
                    payer_cpf=request.payer_document,
                    external_reference=order.id,
                    description=f"Pedido #{order.id[:8]} - Imports Every Time"
                )
                
                if result:
                    payment_data = {
                        "payment_id": result.get("id"),
                        "status": result.get("status"),
                        "qr_code": result.get("point_of_interaction", {}).get("transaction_data", {}).get("qr_code"),
                        "qr_code_base64": result.get("point_of_interaction", {}).get("transaction_data", {}).get("qr_code_base64"),
                        "ticket_url": result.get("point_of_interaction", {}).get("transaction_data", {}).get("ticket_url")
                    }
                    order.payment_id = str(result.get("id"))
                    order.pix_qr_code = payment_data.get("qr_code_base64")
                    order.pix_code = payment_data.get("qr_code")
                else:
                    raise HTTPException(status_code=400, detail="Failed to create PIX payment")
            
            elif request.payment_method == "boleto":
                result = mp_service.create_boleto_payment(
                    amount=total,
                    payer_email=request.payer_email,
                    payer_name=request.payer_name,
                    payer_cpf=request.payer_document,
                    external_reference=order.id,
                    description=f"Pedido #{order.id[:8]} - Imports Every Time"
                )
                
                if result:
                    payment_data = {
                        "payment_id": result.get("id"),
                        "status": result.get("status"),
                        "barcode": result.get("barcode", {}).get("content"),
                        "external_resource_url": result.get("transaction_details", {}).get("external_resource_url"),
                        "due_date": result.get("date_of_expiration")
                    }
                    order.payment_id = str(result.get("id"))
                    order.boleto_barcode = payment_data.get("barcode")
                    order.boleto_url = payment_data.get("external_resource_url")
                else:
                    raise HTTPException(status_code=400, detail="Failed to create Boleto payment")
            
            elif request.payment_method == "credit_card":
                # For credit card, create a preference for Checkout Pro
                items = [
                    {
                        "title": item["perfume_name"],
                        "quantity": item["quantity"],
                        "unit_price": item["unit_price"],
                        "currency_id": "BRL"
                    }
                    for item in order_items
                ]
                
                result = mp_service.create_preference(
                    items=items,
                    payer_email=request.payer_email,
                    external_reference=order.id,
                    notification_url=f"{settings.store_email}/api/webhook/mercadopago"  # Should be actual webhook URL
                )
                
                if result:
                    payment_data = {
                        "preference_id": result.get("id"),
                        "init_point": result.get("init_point"),
                        "sandbox_init_point": result.get("sandbox_init_point")
                    }
                else:
                    raise HTTPException(status_code=400, detail="Failed to create payment preference")
        
        elif request.payment_gateway == "cora":
            if not settings.cora_enabled:
                raise HTTPException(status_code=400, detail="Cora not configured")
            
            cora_service = CoraService(
                client_id=settings.cora_client_id,
                cert_path=settings.cora_cert_path,
                key_path=settings.cora_key_path
            )
            
            if request.payment_method == "boleto":
                due_date = (datetime.now(timezone.utc) + timedelta(days=3)).strftime("%Y-%m-%d")
                
                result = cora_service.create_boleto(
                    amount=total,
                    due_date=due_date,
                    payer_name=request.payer_name,
                    payer_document=request.payer_document,
                    payer_email=request.payer_email,
                    description=f"Pedido #{order.id[:8]} - Imports Every Time",
                    external_reference=order.id
                )
                
                if result:
                    payment_data = {
                        "boleto_id": result.get("id"),
                        "barcode": result.get("digitable_line"),
                        "pdf_url": result.get("pdf_url"),
                        "due_date": result.get("due_date")
                    }
                    order.payment_id = result.get("id")
                    order.boleto_barcode = result.get("digitable_line")
                    order.boleto_url = result.get("pdf_url")
                else:
                    raise HTTPException(status_code=400, detail="Failed to create Cora Boleto")
            else:
                raise HTTPException(status_code=400, detail="Cora only supports boleto payments")
        
        else:
            raise HTTPException(status_code=400, detail="Invalid payment gateway")
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Payment error: {e}")
        raise HTTPException(status_code=500, detail=f"Payment processing error: {str(e)}")
    
    order.payment_data = payment_data
    
    # Create payment record
    payment = Payment(
        order_id=order.id,
        gateway=request.payment_gateway,
        external_id=order.payment_id,
        amount=total,
        status="pending",
        method=request.payment_method,
        raw_response=payment_data
    )
    db.add(payment)
    
    # Use points if requested
    if user and request.use_points > 0:
        loyalty_service = LoyaltyService(db)
        await loyalty_service.use_points(
            user.id,
            request.use_points,
            order.id,
            f"Pontos usados no pedido #{order.id[:8]}"
        )
    
    # Update perfume stock
    for item in cart.items:
        perfume_result = await db.execute(
            select(Perfume).where(Perfume.id == item["perfume_id"])
        )
        perfume = perfume_result.scalar_one_or_none()
        if perfume:
            perfume.stock = max(0, perfume.stock - item["quantity"])
    
    # Clear cart
    cart.items = []
    cart.total = 0
    
    await db.commit()
    
    return {
        "order_id": order.id,
        "total": total,
        "payment_method": request.payment_method,
        "payment_gateway": request.payment_gateway,
        "payment_data": payment_data,
        "points_earned": points_earned
    }

@checkout_router.get("/order/{order_id}")
async def get_order(order_id: str, db: AsyncSession = Depends(get_db)):
    """Get order details"""
    result = await db.execute(select(Order).where(Order.id == order_id))
    order = result.scalar_one_or_none()
    
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    return {
        "id": order.id,
        "items": order.items,
        "subtotal": order.subtotal,
        "loyalty_discount": order.loyalty_discount,
        "total": order.total,
        "status": order.status,
        "payment_method": order.payment_method,
        "payment_gateway": order.payment_gateway,
        "boleto_url": order.boleto_url,
        "boleto_barcode": order.boleto_barcode,
        "pix_qr_code": order.pix_qr_code,
        "pix_code": order.pix_code,
        "shipping_address": order.shipping_address,
        "created_at": order.created_at,
        "paid_at": order.paid_at
    }

@checkout_router.get("/order/{order_id}/status")
async def check_payment_status(order_id: str, db: AsyncSession = Depends(get_db)):
    """Check payment status"""
    result = await db.execute(select(Order).where(Order.id == order_id))
    order = result.scalar_one_or_none()
    
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # If already paid, return immediately
    if order.status == "paid":
        return {"status": "paid", "order_status": order.status}
    
    # Check with payment gateway
    settings = await get_settings(db)
    
    if order.payment_gateway == "mercadopago" and order.payment_id:
        mp_service = MercadoPagoService(settings.mercadopago_access_token)
        payment_info = mp_service.get_payment(order.payment_id)
        
        if payment_info:
            mp_status = payment_info.get("status")
            
            if mp_status == "approved":
                order.status = OrderStatusEnum.paid.value
                order.paid_at = datetime.now(timezone.utc)
                
                # Add loyalty points
                if order.user_id and order.points_earned > 0:
                    loyalty_service = LoyaltyService(db)
                    await loyalty_service.add_points(
                        order.user_id,
                        order.points_earned,
                        order.id,
                        f"Pontos do pedido #{order.id[:8]}"
                    )
                    
                    # Update user total spent
                    user_result = await db.execute(select(User).where(User.id == order.user_id))
                    user = user_result.scalar_one_or_none()
                    if user:
                        user.total_spent += order.total
                
                await db.commit()
            
            return {
                "status": mp_status,
                "order_status": order.status,
                "status_detail": payment_info.get("status_detail")
            }
    
    return {"status": "pending", "order_status": order.status}

# ==================== WEBHOOK ROUTES ====================

@checkout_router.post("/webhook/mercadopago")
async def mercadopago_webhook(request: Request, db: AsyncSession = Depends(get_db)):
    """Handle Mercado Pago webhooks"""
    try:
        body = await request.body()
        payload = json.loads(body)
        
        logger.info(f"MP Webhook received: {payload}")
        
        if payload.get("type") == "payment":
            payment_id = payload.get("data", {}).get("id")
            
            if payment_id:
                # Get order by payment_id
                order_result = await db.execute(
                    select(Order).where(Order.payment_id == str(payment_id))
                )
                order = order_result.scalar_one_or_none()
                
                if order:
                    settings = await get_settings(db)
                    mp_service = MercadoPagoService(settings.mercadopago_access_token)
                    payment_info = mp_service.get_payment(str(payment_id))
                    
                    if payment_info:
                        status = payment_info.get("status")
                        
                        # Update payment record
                        payment_result = await db.execute(
                            select(Payment).where(Payment.order_id == order.id)
                        )
                        payment = payment_result.scalar_one_or_none()
                        if payment:
                            payment.status = status
                            payment.status_detail = payment_info.get("status_detail")
                        
                        # Update order status
                        if status == "approved" and order.status != "paid":
                            order.status = OrderStatusEnum.paid.value
                            order.paid_at = datetime.now(timezone.utc)
                            
                            # Add loyalty points
                            if order.user_id and order.points_earned > 0:
                                loyalty_service = LoyaltyService(db)
                                await loyalty_service.add_points(
                                    order.user_id,
                                    order.points_earned,
                                    order.id,
                                    f"Pontos do pedido #{order.id[:8]}"
                                )
                                
                                user_result = await db.execute(
                                    select(User).where(User.id == order.user_id)
                                )
                                user = user_result.scalar_one_or_none()
                                if user:
                                    user.total_spent += order.total
                            
                            # Send confirmation email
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
                            
                            if email_service.is_configured():
                                user_result = await db.execute(
                                    select(User).where(User.id == order.user_id)
                                )
                                user = user_result.scalar_one_or_none()
                                
                                await email_service.send_email(
                                    user.email if user else order.shipping_address.get("email", ""),
                                    f"Pedido Confirmado - #{order.id[:8]}",
                                    get_order_confirmation_template({
                                        "order_id": order.id,
                                        "customer_name": user.name if user else "Cliente",
                                        "items": order.items,
                                        "total": order.total,
                                        "payment_method": order.payment_method
                                    })
                                )
                            
                            # Send WhatsApp/Email notifications
                            await send_order_notification(db, order, "awaiting_payment", "paid")
                        
                        elif status == "rejected":
                            old_status = order.status
                            order.status = OrderStatusEnum.cancelled.value
                            # Send cancellation notification
                            await send_order_notification(db, order, old_status, "cancelled")
                        
                        await db.commit()
        
        return {"status": "received"}
    
    except Exception as e:
        logger.error(f"Webhook error: {e}")
        return {"status": "error", "message": str(e)}

@checkout_router.post("/webhook/cora")
async def cora_webhook(request: Request, db: AsyncSession = Depends(get_db)):
    """Handle Cora webhooks"""
    try:
        body = await request.body()
        payload = json.loads(body)
        
        logger.info(f"Cora Webhook received: {payload}")
        
        # Process Cora webhook
        invoice_id = payload.get("invoice_id") or payload.get("id")
        status = payload.get("status")
        
        if invoice_id:
            order_result = await db.execute(
                select(Order).where(Order.payment_id == invoice_id)
            )
            order = order_result.scalar_one_or_none()
            
            if order:
                if status == "paid" and order.status != "paid":
                    old_status = order.status
                    order.status = OrderStatusEnum.paid.value
                    order.paid_at = datetime.now(timezone.utc)
                    
                    # Add loyalty points
                    if order.user_id and order.points_earned > 0:
                        loyalty_service = LoyaltyService(db)
                        await loyalty_service.add_points(
                            order.user_id,
                            order.points_earned,
                            order.id,
                            f"Pontos do pedido #{order.id[:8]}"
                        )
                    
                    await db.commit()
                    
                    # Send WhatsApp/Email notifications
                    await send_order_notification(db, order, old_status, "paid")
        
        return {"status": "received"}
    
    except Exception as e:
        logger.error(f"Cora webhook error: {e}")
        return {"status": "error", "message": str(e)}
