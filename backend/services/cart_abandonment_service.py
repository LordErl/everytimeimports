"""
Cart Abandonment Service - Detect and recover abandoned carts
"""
import logging
from datetime import datetime, timedelta, timezone
from typing import Dict, Any, List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_, not_
from sqlalchemy.orm import joinedload

from models import (
    Cart, CartItem, Lead, User, Order, Settings, 
    Coupon, AbandonedCartNotification, Perfume
)
from services.notification_service import NotificationService
from services.email_service import EmailService

logger = logging.getLogger(__name__)


class CartAbandonmentService:
    """Service for detecting and recovering abandoned carts"""
    
    def __init__(self, db: AsyncSession):
        self.db = db
        self.base_url = "https://chanel-inspired-shop.preview.emergentagent.com"
    
    async def get_settings(self) -> Settings:
        """Get global settings"""
        result = await self.db.execute(
            select(Settings).where(Settings.id == "global_settings")
        )
        return result.scalar_one_or_none()
    
    async def get_abandoned_carts(
        self,
        hours_threshold: Optional[int] = None,
        status_filter: Optional[str] = None,
        has_email: Optional[bool] = None,
        has_phone: Optional[bool] = None,
        min_value: Optional[float] = None,
        max_value: Optional[float] = None,
        product_id: Optional[str] = None,
        date_from: Optional[datetime] = None,
        date_to: Optional[datetime] = None,
        skip: int = 0,
        limit: int = 50
    ) -> Dict[str, Any]:
        """Get list of abandoned carts with filters"""
        
        settings = await self.get_settings()
        if hours_threshold is None:
            hours_threshold = settings.cart_abandonment_hours if settings else 48
        
        cutoff_time = datetime.now(timezone.utc) - timedelta(hours=hours_threshold)
        
        # Build query for carts
        query = select(Cart).where(
            and_(
                Cart.updated_at < cutoff_time,
                Cart.total > 0
            )
        )
        
        if date_from:
            query = query.where(Cart.created_at >= date_from)
        if date_to:
            query = query.where(Cart.created_at <= date_to)
        if min_value:
            query = query.where(Cart.total >= min_value)
        if max_value:
            query = query.where(Cart.total <= max_value)
        
        # Get carts
        result = await self.db.execute(query.order_by(Cart.updated_at.desc()))
        all_carts = result.scalars().all()
        
        # Filter out carts that already have orders
        order_cart_ids = await self.db.execute(
            select(Order.cart_id).where(Order.cart_id.isnot(None))
        )
        completed_cart_ids = set(row[0] for row in order_cart_ids.fetchall())
        
        # Get already notified carts (pending or sent)
        notified_result = await self.db.execute(
            select(AbandonedCartNotification.cart_id).where(
                AbandonedCartNotification.status.in_(["pending", "authorized", "sent"])
            )
        )
        notified_cart_ids = set(row[0] for row in notified_result.fetchall())
        
        abandoned_carts = []
        for cart in all_carts:
            if cart.id in completed_cart_ids:
                continue
            
            # Get cart items
            items_result = await self.db.execute(
                select(CartItem).where(CartItem.cart_id == cart.id)
            )
            items = items_result.scalars().all()
            
            if not items:
                continue
            
            # Product filter
            if product_id:
                has_product = any(item.perfume_id == product_id for item in items)
                if not has_product:
                    continue
            
            # Get customer info
            customer_name = None
            customer_email = None
            customer_phone = None
            customer_type = "anonymous"
            
            if cart.user_id:
                user_result = await self.db.execute(
                    select(User).where(User.id == cart.user_id)
                )
                user = user_result.scalar_one_or_none()
                if user:
                    customer_name = user.name
                    customer_email = user.email
                    customer_phone = user.phone if hasattr(user, 'phone') else None
                    customer_type = "registered"
            
            if cart.lead_id:
                lead_result = await self.db.execute(
                    select(Lead).where(Lead.id == cart.lead_id)
                )
                lead = lead_result.scalar_one_or_none()
                if lead:
                    customer_name = customer_name or lead.name
                    customer_email = customer_email or lead.email
                    customer_phone = customer_phone or lead.phone
                    if customer_type == "anonymous":
                        customer_type = "lead"
            
            # Apply contact filters
            if has_email is True and not customer_email:
                continue
            if has_email is False and customer_email:
                continue
            if has_phone is True and not customer_phone:
                continue
            if has_phone is False and customer_phone:
                continue
            
            # Build items list with product details
            cart_items = []
            for item in items:
                perfume_result = await self.db.execute(
                    select(Perfume).where(Perfume.id == item.perfume_id)
                )
                perfume = perfume_result.scalar_one_or_none()
                
                cart_items.append({
                    "perfume_id": item.perfume_id,
                    "perfume_name": perfume.name if perfume else "Unknown",
                    "brand": perfume.brand if perfume else "",
                    "quantity": item.quantity,
                    "price": item.price,
                    "image_url": perfume.images[0] if perfume and perfume.images else None
                })
            
            abandoned_carts.append({
                "cart_id": cart.id,
                "customer_name": customer_name,
                "customer_email": customer_email,
                "customer_phone": customer_phone,
                "customer_type": customer_type,
                "total": cart.total,
                "items_count": len(items),
                "items": cart_items,
                "created_at": cart.created_at.isoformat() if cart.created_at else None,
                "updated_at": cart.updated_at.isoformat() if cart.updated_at else None,
                "hours_abandoned": int((datetime.now(timezone.utc) - cart.updated_at).total_seconds() / 3600) if cart.updated_at else 0,
                "already_notified": cart.id in notified_cart_ids,
                "notification_status": "notified" if cart.id in notified_cart_ids else "pending"
            })
        
        # Status filter
        if status_filter == "notified":
            abandoned_carts = [c for c in abandoned_carts if c["already_notified"]]
        elif status_filter == "not_notified":
            abandoned_carts = [c for c in abandoned_carts if not c["already_notified"]]
        
        total = len(abandoned_carts)
        
        # Pagination
        paginated = abandoned_carts[skip:skip + limit]
        
        return {
            "total": total,
            "items": paginated,
            "skip": skip,
            "limit": limit
        }
    
    async def create_notification(
        self,
        cart_id: str,
        coupon_id: Optional[str] = None,
        notification_type: str = "both",
        admin_id: Optional[str] = None,
        auto_authorize: bool = False
    ) -> Optional[AbandonedCartNotification]:
        """Create a pending notification for an abandoned cart"""
        
        # Get cart
        cart_result = await self.db.execute(
            select(Cart).where(Cart.id == cart_id)
        )
        cart = cart_result.scalar_one_or_none()
        
        if not cart:
            return None
        
        # Check if already notified
        existing = await self.db.execute(
            select(AbandonedCartNotification).where(
                and_(
                    AbandonedCartNotification.cart_id == cart_id,
                    AbandonedCartNotification.status.in_(["pending", "authorized", "sent"])
                )
            )
        )
        if existing.scalar_one_or_none():
            return None
        
        # Get customer info
        customer_name = None
        customer_email = None
        customer_phone = None
        lead_id = None
        user_id = None
        
        if cart.user_id:
            user_result = await self.db.execute(
                select(User).where(User.id == cart.user_id)
            )
            user = user_result.scalar_one_or_none()
            if user:
                customer_name = user.name
                customer_email = user.email
                customer_phone = user.phone if hasattr(user, 'phone') else None
                user_id = user.id
        
        if cart.lead_id:
            lead_result = await self.db.execute(
                select(Lead).where(Lead.id == cart.lead_id)
            )
            lead = lead_result.scalar_one_or_none()
            if lead:
                customer_name = customer_name or lead.name
                customer_email = customer_email or lead.email
                customer_phone = customer_phone or lead.phone
                lead_id = lead.id
        
        # Get cart items
        items_result = await self.db.execute(
            select(CartItem).where(CartItem.cart_id == cart.id)
        )
        items = items_result.scalars().all()
        
        cart_items = []
        for item in items:
            perfume_result = await self.db.execute(
                select(Perfume).where(Perfume.id == item.perfume_id)
            )
            perfume = perfume_result.scalar_one_or_none()
            
            cart_items.append({
                "perfume_id": item.perfume_id,
                "perfume_name": perfume.name if perfume else "Unknown",
                "quantity": item.quantity,
                "price": item.price
            })
        
        # Get coupon code
        coupon_code = None
        if coupon_id:
            coupon_result = await self.db.execute(
                select(Coupon).where(Coupon.id == coupon_id)
            )
            coupon = coupon_result.scalar_one_or_none()
            if coupon:
                coupon_code = coupon.code
        
        # Create notification
        notification = AbandonedCartNotification(
            cart_id=cart_id,
            lead_id=lead_id,
            user_id=user_id,
            status="authorized" if auto_authorize else "pending",
            authorized_by=admin_id if auto_authorize else None,
            authorized_at=datetime.now(timezone.utc) if auto_authorize else None,
            notification_type=notification_type,
            coupon_id=coupon_id,
            coupon_code=coupon_code,
            cart_total=cart.total,
            items_count=len(items),
            cart_items=cart_items,
            customer_name=customer_name,
            customer_email=customer_email,
            customer_phone=customer_phone
        )
        
        self.db.add(notification)
        await self.db.commit()
        await self.db.refresh(notification)
        
        return notification
    
    async def authorize_notifications(
        self,
        notification_ids: List[str],
        admin_id: str,
        coupon_id: Optional[str] = None
    ) -> int:
        """Authorize pending notifications for sending"""
        
        coupon_code = None
        if coupon_id:
            coupon_result = await self.db.execute(
                select(Coupon).where(Coupon.id == coupon_id)
            )
            coupon = coupon_result.scalar_one_or_none()
            if coupon:
                coupon_code = coupon.code
        
        count = 0
        for nid in notification_ids:
            result = await self.db.execute(
                select(AbandonedCartNotification).where(
                    and_(
                        AbandonedCartNotification.id == nid,
                        AbandonedCartNotification.status == "pending"
                    )
                )
            )
            notification = result.scalar_one_or_none()
            
            if notification:
                notification.status = "authorized"
                notification.authorized_by = admin_id
                notification.authorized_at = datetime.now(timezone.utc)
                if coupon_id:
                    notification.coupon_id = coupon_id
                    notification.coupon_code = coupon_code
                count += 1
        
        await self.db.commit()
        return count
    
    async def send_notification(
        self,
        notification_id: str
    ) -> Dict[str, Any]:
        """Send a recovery notification"""
        
        result = await self.db.execute(
            select(AbandonedCartNotification).where(
                AbandonedCartNotification.id == notification_id
            )
        )
        notification = result.scalar_one_or_none()
        
        if not notification:
            return {"success": False, "error": "Notification not found"}
        
        if notification.status not in ["authorized", "pending"]:
            return {"success": False, "error": f"Invalid status: {notification.status}"}
        
        settings = await self.get_settings()
        results = {"email": None, "whatsapp": None}
        
        # Prepare recovery data
        recovery_url = f"{self.base_url}/checkout?cart={notification.cart_id}"
        if notification.coupon_code:
            recovery_url += f"&coupon={notification.coupon_code}"
        
        # Send email
        if notification.customer_email and notification.notification_type in ["email", "both"]:
            if settings and settings.cart_abandonment_email_enabled:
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
                    html_content = self._get_recovery_email_template(notification, recovery_url)
                    try:
                        email_result = await email_service.send_email(
                            notification.customer_email,
                            "Esqueceu algo? Seu carrinho está esperando!",
                            html_content
                        )
                        results["email"] = email_result
                        notification.email_sent_at = datetime.now(timezone.utc)
                    except Exception as e:
                        results["email"] = {"success": False, "error": str(e)}
        
        # Send WhatsApp
        if notification.customer_phone and notification.notification_type in ["whatsapp", "both"]:
            if settings and settings.cart_abandonment_whatsapp_enabled and settings.waha_enabled:
                from services.waha_service import WAHAService
                waha = WAHAService(
                    api_url=settings.waha_api_url,
                    session_name=settings.waha_session_name,
                    api_key=settings.waha_api_key
                )
                
                whatsapp_message = self._get_recovery_whatsapp_template(notification, recovery_url)
                try:
                    wa_result = await waha.send_text_message(
                        notification.customer_phone,
                        whatsapp_message
                    )
                    results["whatsapp"] = wa_result
                    notification.whatsapp_sent_at = datetime.now(timezone.utc)
                except Exception as e:
                    results["whatsapp"] = {"success": False, "error": str(e)}
        
        # Update status
        if results["email"] or results["whatsapp"]:
            notification.status = "sent"
        else:
            notification.status = "failed"
        
        await self.db.commit()
        
        return {
            "success": notification.status == "sent",
            "results": results
        }
    
    async def send_authorized_notifications(self) -> Dict[str, Any]:
        """Send all authorized notifications (called by scheduler)"""
        
        result = await self.db.execute(
            select(AbandonedCartNotification).where(
                AbandonedCartNotification.status == "authorized"
            )
        )
        notifications = result.scalars().all()
        
        sent = 0
        failed = 0
        
        for notification in notifications:
            send_result = await self.send_notification(notification.id)
            if send_result.get("success"):
                sent += 1
            else:
                failed += 1
        
        return {
            "sent": sent,
            "failed": failed,
            "total": len(notifications)
        }
    
    async def get_notifications(
        self,
        status: Optional[str] = None,
        skip: int = 0,
        limit: int = 50
    ) -> Dict[str, Any]:
        """Get list of abandonment notifications"""
        
        query = select(AbandonedCartNotification)
        
        if status:
            query = query.where(AbandonedCartNotification.status == status)
        
        query = query.order_by(AbandonedCartNotification.created_at.desc())
        
        # Count
        count_query = select(func.count(AbandonedCartNotification.id))
        if status:
            count_query = count_query.where(AbandonedCartNotification.status == status)
        total = await self.db.scalar(count_query)
        
        # Get items
        result = await self.db.execute(query.offset(skip).limit(limit))
        notifications = result.scalars().all()
        
        return {
            "total": total or 0,
            "items": [
                {
                    "id": n.id,
                    "cart_id": n.cart_id,
                    "status": n.status,
                    "notification_type": n.notification_type,
                    "customer_name": n.customer_name,
                    "customer_email": n.customer_email,
                    "customer_phone": n.customer_phone,
                    "cart_total": n.cart_total,
                    "items_count": n.items_count,
                    "coupon_code": n.coupon_code,
                    "email_sent_at": n.email_sent_at.isoformat() if n.email_sent_at else None,
                    "whatsapp_sent_at": n.whatsapp_sent_at.isoformat() if n.whatsapp_sent_at else None,
                    "converted_at": n.converted_at.isoformat() if n.converted_at else None,
                    "created_at": n.created_at.isoformat() if n.created_at else None
                }
                for n in notifications
            ],
            "skip": skip,
            "limit": limit
        }
    
    def _get_recovery_email_template(self, notification: AbandonedCartNotification, recovery_url: str) -> str:
        """Generate recovery email HTML"""
        
        items_html = ""
        for item in (notification.cart_items or []):
            items_html += f"""
            <tr>
                <td style="padding: 10px; border-bottom: 1px solid #eee;">{item.get('perfume_name', 'Produto')}</td>
                <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">{item.get('quantity', 1)}</td>
                <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">R$ {item.get('price', 0):.2f}</td>
            </tr>
            """
        
        coupon_section = ""
        if notification.coupon_code:
            coupon_section = f"""
            <div style="background: #f5f5f5; padding: 20px; text-align: center; margin: 20px 0;">
                <p style="margin: 0 0 10px 0; color: #666;">Use o cupom exclusivo:</p>
                <p style="margin: 0; font-size: 24px; font-weight: bold; color: #d4af37;">{notification.coupon_code}</p>
            </div>
            """
        
        return f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
        </head>
        <body style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="text-align: center; padding: 20px 0; border-bottom: 2px solid #d4af37;">
                <h1 style="color: #d4af37; margin: 0;">IMPORTS EVERY TIME</h1>
            </div>
            
            <div style="padding: 30px 0;">
                <h2 style="color: #333;">Olá{' ' + notification.customer_name if notification.customer_name else ''}!</h2>
                
                <p style="color: #666; line-height: 1.6;">
                    Notamos que você deixou alguns itens incríveis no seu carrinho. 
                    Eles ainda estão esperando por você!
                </p>
                
                <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                    <thead>
                        <tr style="background: #f5f5f5;">
                            <th style="padding: 10px; text-align: left;">Produto</th>
                            <th style="padding: 10px; text-align: center;">Qtd</th>
                            <th style="padding: 10px; text-align: right;">Preço</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items_html}
                    </tbody>
                    <tfoot>
                        <tr>
                            <td colspan="2" style="padding: 10px; font-weight: bold;">Total:</td>
                            <td style="padding: 10px; text-align: right; font-weight: bold;">R$ {notification.cart_total:.2f}</td>
                        </tr>
                    </tfoot>
                </table>
                
                {coupon_section}
                
                <div style="text-align: center; margin: 30px 0;">
                    <a href="{recovery_url}" style="background: #d4af37; color: #000; padding: 15px 40px; text-decoration: none; font-weight: bold; display: inline-block;">
                        COMPLETAR MINHA COMPRA
                    </a>
                </div>
                
                <p style="color: #999; font-size: 12px; text-align: center;">
                    Se você não reconhece este email, pode ignorá-lo com segurança.
                </p>
            </div>
            
            <div style="border-top: 1px solid #eee; padding-top: 20px; text-align: center; color: #999; font-size: 12px;">
                <p>© Imports Every Time - Perfumes de Luxo</p>
            </div>
        </body>
        </html>
        """
    
    def _get_recovery_whatsapp_template(self, notification: AbandonedCartNotification, recovery_url: str) -> str:
        """Generate recovery WhatsApp message"""
        
        coupon_text = ""
        if notification.coupon_code:
            coupon_text = f"\n\n🎁 *Use o cupom {notification.coupon_code}* e garanta seu desconto exclusivo!"
        
        return f"""✨ *IMPORTS EVERY TIME*

Olá{' ' + notification.customer_name if notification.customer_name else ''}!

Você deixou alguns itens incríveis no seu carrinho! 🛒

*{notification.items_count} {'item' if notification.items_count == 1 else 'itens'}* no valor de *R$ {notification.cart_total:.2f}*
{coupon_text}

Complete sua compra agora:
{recovery_url}

Qualquer dúvida, estamos aqui para ajudar! 💫"""
