"""
Notification Service - Sends automatic notifications when order status changes
Supports WhatsApp (WAHA), Email (SMTP/Resend)
"""
import logging
from typing import Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from models import Order, User, Settings, WhatsAppMessage
from services.waha_service import (
    WAHAService, 
    get_order_confirmation_whatsapp,
    get_order_shipped_whatsapp,
    get_order_delivered_whatsapp,
    get_payment_confirmed_whatsapp
)
from services.email_service import EmailService, get_order_confirmation_template

logger = logging.getLogger(__name__)


class NotificationService:
    """Service for sending automatic notifications on order status changes"""
    
    def __init__(self, db: AsyncSession, settings: Settings):
        self.db = db
        self.settings = settings
        self.base_url = "https://chanel-inspired-shop.preview.emergentagent.com"
    
    def _get_waha_service(self) -> Optional[WAHAService]:
        """Get configured WAHA service if enabled"""
        if not self.settings.waha_enabled:
            return None
        if not self.settings.waha_api_url:
            return None
        return WAHAService(
            api_url=self.settings.waha_api_url,
            session_name=self.settings.waha_session_name or "default",
            api_key=self.settings.waha_api_key
        )
    
    def _get_email_service(self) -> Optional[EmailService]:
        """Get configured email service"""
        return EmailService(
            provider=self.settings.email_provider or "smtp",
            resend_api_key=self.settings.resend_api_key,
            smtp_host=self.settings.smtp_host,
            smtp_port=self.settings.smtp_port or 587,
            smtp_user=self.settings.smtp_user,
            smtp_password=self.settings.smtp_password,
            smtp_use_tls=self.settings.smtp_use_tls if hasattr(self.settings, 'smtp_use_tls') else True,
            sender_email=self.settings.sender_email,
            sender_name=self.settings.sender_name
        )
    
    async def _get_customer_info(self, order: Order) -> Dict[str, Any]:
        """Get customer information from order or user"""
        customer_name = "Cliente"
        customer_email = None
        customer_phone = None
        
        if order.user_id:
            result = await self.db.execute(select(User).where(User.id == order.user_id))
            user = result.scalar_one_or_none()
            if user:
                customer_name = user.name
                customer_email = user.email
                customer_phone = user.phone if hasattr(user, 'phone') else None
        
        # Fallback to shipping address
        if order.shipping_address:
            if not customer_name or customer_name == "Cliente":
                customer_name = order.shipping_address.get("name", customer_name)
            if not customer_email:
                customer_email = order.shipping_address.get("email")
            if not customer_phone:
                customer_phone = order.shipping_address.get("phone")
        
        return {
            "name": customer_name,
            "email": customer_email,
            "phone": customer_phone
        }
    
    async def _log_whatsapp_message(
        self,
        phone: str,
        message: str,
        order_id: str,
        status: str,
        message_id: Optional[str] = None,
        error: Optional[str] = None
    ):
        """Log WhatsApp message to database"""
        try:
            log = WhatsAppMessage(
                phone_number=phone,
                message=message[:1000],  # Truncate if too long
                order_id=order_id,
                status=status,
                message_id=message_id,
                error=error
            )
            self.db.add(log)
            await self.db.commit()
        except Exception as e:
            logger.error(f"Error logging WhatsApp message: {e}")
    
    async def notify_order_status_change(
        self,
        order: Order,
        old_status: str,
        new_status: str
    ) -> Dict[str, Any]:
        """
        Send notifications when order status changes
        Returns dict with results of each notification channel
        """
        results = {
            "whatsapp": None,
            "email": None
        }
        
        # Get customer info
        customer = await self._get_customer_info(order)
        
        # Prepare order data for templates
        order_data = {
            "order_id": order.id,
            "customer_name": customer["name"],
            "items": order.items or [],
            "total": order.total,
            "payment_method": order.payment_method,
            "tracking_url": f"{self.base_url}/pedido/{order.id}",
            "review_url": f"{self.base_url}/catalogo",
            "tracking_code": order.tracking_code if hasattr(order, 'tracking_code') else None,
            "carrier": order.carrier if hasattr(order, 'carrier') else None
        }
        
        # Determine which notification to send based on status
        whatsapp_message = None
        email_subject = None
        email_content = None
        
        if new_status == "paid":
            whatsapp_message = get_payment_confirmed_whatsapp(order_data)
            email_subject = f"Pagamento Confirmado - Pedido #{order.id[:8]}"
            email_content = get_order_confirmation_template(order_data)
            
        elif new_status == "processing":
            whatsapp_message = f"""⏳ *IMPORTS EVERY TIME*

Olá {customer['name']}!

Seu pedido *#{order.id[:8]}* está sendo *preparado*! 📦

Em breve enviaremos para você.

Acompanhe em: {order_data['tracking_url']}"""
            
        elif new_status == "shipped":
            whatsapp_message = get_order_shipped_whatsapp(order_data)
            email_subject = f"Pedido Enviado - #{order.id[:8]}"
            email_content = f"""
            <html><body>
            <h2>Seu pedido foi enviado!</h2>
            <p>Olá {customer['name']},</p>
            <p>Seu pedido <strong>#{order.id[:8]}</strong> foi enviado!</p>
            <p><a href="{order_data['tracking_url']}">Acompanhe aqui</a></p>
            </body></html>
            """
            
        elif new_status == "delivered":
            whatsapp_message = get_order_delivered_whatsapp(order_data)
            email_subject = f"Pedido Entregue - #{order.id[:8]}"
            email_content = f"""
            <html><body>
            <h2>Seu pedido foi entregue!</h2>
            <p>Olá {customer['name']},</p>
            <p>Seu pedido <strong>#{order.id[:8]}</strong> foi entregue!</p>
            <p>Esperamos que você ame sua nova fragrância!</p>
            </body></html>
            """
            
        elif new_status == "cancelled":
            whatsapp_message = f"""❌ *IMPORTS EVERY TIME*

Olá {customer['name']},

Seu pedido *#{order.id[:8]}* foi *cancelado*.

Se você tiver dúvidas, entre em contato conosco.

Esperamos vê-lo novamente em breve! 💫"""
        
        # Send WhatsApp notification
        if whatsapp_message and customer.get("phone"):
            if self.settings.waha_enabled and self.settings.whatsapp_notifications_enabled:
                waha = self._get_waha_service()
                if waha:
                    try:
                        result = await waha.send_text_message(
                            customer["phone"],
                            whatsapp_message
                        )
                        results["whatsapp"] = result
                        
                        # Log the message
                        await self._log_whatsapp_message(
                            phone=customer["phone"],
                            message=whatsapp_message,
                            order_id=order.id,
                            status="sent" if result.get("success") else "failed",
                            message_id=result.get("message_id"),
                            error=result.get("error") if not result.get("success") else None
                        )
                    except Exception as e:
                        logger.error(f"WhatsApp notification error: {e}")
                        results["whatsapp"] = {"success": False, "error": str(e)}
        
        # Send Email notification
        if email_subject and email_content and customer.get("email"):
            email_service = self._get_email_service()
            if email_service and email_service.is_configured():
                try:
                    result = await email_service.send_email(
                        customer["email"],
                        email_subject,
                        email_content
                    )
                    results["email"] = result
                except Exception as e:
                    logger.error(f"Email notification error: {e}")
                    results["email"] = {"success": False, "error": str(e)}
        
        return results


async def send_order_notification(
    db: AsyncSession,
    order: Order,
    old_status: str,
    new_status: str
):
    """Helper function to send order notifications"""
    try:
        # Get settings
        result = await db.execute(select(Settings).where(Settings.id == "global_settings"))
        settings = result.scalar_one_or_none()
        
        if not settings:
            return
        
        notification_service = NotificationService(db, settings)
        await notification_service.notify_order_status_change(order, old_status, new_status)
    except Exception as e:
        logger.error(f"Error sending order notification: {e}")
