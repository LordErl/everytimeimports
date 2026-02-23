import httpx
import logging
from typing import Optional, Dict, Any, List
from datetime import datetime, timezone

logger = logging.getLogger(__name__)


class WAHAService:
    """Service for WhatsApp integration via WAHA (WhatsApp HTTP API)"""
    
    def __init__(
        self,
        api_url: str = "http://localhost:3000",
        session_name: str = "default",
        api_key: Optional[str] = None
    ):
        self.api_url = api_url.rstrip('/')
        self.session_name = session_name
        self.api_key = api_key
    
    def _get_headers(self) -> Dict[str, str]:
        headers = {"Content-Type": "application/json"}
        if self.api_key:
            headers["X-Api-Key"] = self.api_key
        return headers
    
    async def check_session_status(self) -> Dict[str, Any]:
        """Check if WAHA session is active"""
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                response = await client.get(
                    f"{self.api_url}/api/sessions/{self.session_name}",
                    headers=self._get_headers()
                )
                if response.status_code == 200:
                    data = response.json()
                    return {
                        "connected": True,
                        "status": data.get("status", "unknown"),
                        "name": data.get("name"),
                        "me": data.get("me")
                    }
                return {"connected": False, "status": "not_found"}
        except Exception as e:
            logger.error(f"WAHA session check error: {e}")
            return {"connected": False, "status": "error", "error": str(e)}
    
    async def send_text_message(
        self,
        phone_number: str,
        message: str
    ) -> Dict[str, Any]:
        """Send a text message via WhatsApp"""
        # Format phone number (remove non-digits, ensure starts with country code)
        phone = ''.join(filter(str.isdigit, phone_number))
        if not phone.startswith('55'):
            phone = '55' + phone
        
        chat_id = f"{phone}@c.us"
        
        try:
            async with httpx.AsyncClient(timeout=30) as client:
                response = await client.post(
                    f"{self.api_url}/api/sendText",
                    headers=self._get_headers(),
                    json={
                        "session": self.session_name,
                        "chatId": chat_id,
                        "text": message
                    }
                )
                
                if response.status_code in [200, 201]:
                    data = response.json()
                    return {
                        "success": True,
                        "message_id": data.get("id"),
                        "status": "sent"
                    }
                else:
                    logger.error(f"WAHA send error: {response.status_code} - {response.text}")
                    return {
                        "success": False,
                        "error": response.text,
                        "status": "failed"
                    }
        except Exception as e:
            logger.error(f"WAHA send message error: {e}")
            return {
                "success": False,
                "error": str(e),
                "status": "failed"
            }
    
    async def send_image_message(
        self,
        phone_number: str,
        image_url: str,
        caption: Optional[str] = None
    ) -> Dict[str, Any]:
        """Send an image via WhatsApp"""
        phone = ''.join(filter(str.isdigit, phone_number))
        if not phone.startswith('55'):
            phone = '55' + phone
        
        chat_id = f"{phone}@c.us"
        
        try:
            async with httpx.AsyncClient(timeout=30) as client:
                payload = {
                    "session": self.session_name,
                    "chatId": chat_id,
                    "file": {
                        "url": image_url
                    }
                }
                if caption:
                    payload["caption"] = caption
                
                response = await client.post(
                    f"{self.api_url}/api/sendImage",
                    headers=self._get_headers(),
                    json=payload
                )
                
                if response.status_code in [200, 201]:
                    data = response.json()
                    return {
                        "success": True,
                        "message_id": data.get("id"),
                        "status": "sent"
                    }
                else:
                    return {
                        "success": False,
                        "error": response.text,
                        "status": "failed"
                    }
        except Exception as e:
            logger.error(f"WAHA send image error: {e}")
            return {
                "success": False,
                "error": str(e),
                "status": "failed"
            }


# Message templates
def get_order_confirmation_whatsapp(order_data: Dict[str, Any]) -> str:
    """Generate WhatsApp message for order confirmation"""
    items_text = "\n".join([
        f"• {item['perfume_name']} x{item['quantity']} - R$ {item['total_price']:.2f}"
        for item in order_data.get('items', [])
    ])
    
    return f"""✨ *IMPORTS EVERY TIME*

Olá {order_data.get('customer_name', 'Cliente')}! 🎉

Seu pedido *#{order_data.get('order_id', '')[:8]}* foi confirmado!

*Itens:*
{items_text}

*Total:* R$ {order_data.get('total', 0):.2f}

Forma de pagamento: {order_data.get('payment_method', 'Pendente')}

Acompanhe seu pedido em:
{order_data.get('tracking_url', '')}

Obrigado pela preferência! 🌟"""


def get_order_shipped_whatsapp(order_data: Dict[str, Any]) -> str:
    """Generate WhatsApp message for order shipped"""
    return f"""📦 *IMPORTS EVERY TIME*

Olá {order_data.get('customer_name', 'Cliente')}!

Ótima notícia! Seu pedido *#{order_data.get('order_id', '')[:8]}* foi *ENVIADO*! 🚚

{f"*Código de rastreio:* {order_data.get('tracking_code')}" if order_data.get('tracking_code') else ""}
{f"*Transportadora:* {order_data.get('carrier')}" if order_data.get('carrier') else ""}

Acompanhe seu pedido em:
{order_data.get('tracking_url', '')}

Em breve você receberá sua fragrância! ✨"""


def get_order_delivered_whatsapp(order_data: Dict[str, Any]) -> str:
    """Generate WhatsApp message for order delivered"""
    return f"""🎉 *IMPORTS EVERY TIME*

Olá {order_data.get('customer_name', 'Cliente')}!

Seu pedido *#{order_data.get('order_id', '')[:8]}* foi *ENTREGUE*! 📬

Esperamos que você ame sua nova fragrância! 💖

Não esqueça de deixar sua avaliação no site:
{order_data.get('review_url', '')}

Obrigado por escolher a Imports Every Time! ✨

_"Perfume é a forma mais intensa de memória."_"""


def get_payment_confirmed_whatsapp(order_data: Dict[str, Any]) -> str:
    """Generate WhatsApp message for payment confirmation"""
    return f"""✅ *IMPORTS EVERY TIME*

Olá {order_data.get('customer_name', 'Cliente')}!

*Pagamento confirmado!* 💳

Pedido: *#{order_data.get('order_id', '')[:8]}*
Valor: *R$ {order_data.get('total', 0):.2f}*

Seu pedido está sendo preparado com todo carinho! 🎁

Acompanhe em:
{order_data.get('tracking_url', '')}"""
