import mercadopago
import os
import logging
from typing import Optional, Dict, Any
from datetime import datetime, timezone

logger = logging.getLogger(__name__)

class MercadoPagoService:
    def __init__(self, access_token: Optional[str] = None):
        self.access_token = access_token or os.environ.get('MERCADOPAGO_ACCESS_TOKEN')
        if self.access_token:
            self.sdk = mercadopago.SDK(self.access_token)
        else:
            self.sdk = None
    
    def is_configured(self) -> bool:
        return self.sdk is not None
    
    def create_preference(
        self,
        items: list,
        payer_email: str,
        external_reference: str,
        notification_url: Optional[str] = None,
        back_urls: Optional[Dict[str, str]] = None
    ) -> Optional[Dict[str, Any]]:
        """Create a payment preference in Mercado Pago"""
        if not self.sdk:
            raise ValueError("Mercado Pago not configured")
        
        request_options = mercadopago.config.RequestOptions()
        request_options.custom_headers = {
            'x-idempotency-key': external_reference
        }
        
        preference_dict = {
            "items": items,
            "payer": {"email": payer_email},
            "external_reference": external_reference,
            "notification_url": notification_url,
            "back_urls": back_urls or {
                "success": "https://importseverytime.com/checkout/success",
                "failure": "https://importseverytime.com/checkout/failure",
                "pending": "https://importseverytime.com/checkout/pending"
            },
            "payment_methods": {
                "excluded_payment_types": [],
                "installments": 12
            },
            "auto_return": "approved"
        }
        
        try:
            result = self.sdk.preference().create(preference_dict, request_options)
            if result["status"] == 201:
                return result["response"]
            logger.error(f"MP preference error: {result}")
            return None
        except Exception as e:
            logger.error(f"MP create preference error: {e}")
            return None
    
    def create_pix_payment(
        self,
        amount: float,
        payer_email: str,
        payer_name: str,
        payer_cpf: str,
        external_reference: str,
        description: str = "Compra de Perfume"
    ) -> Optional[Dict[str, Any]]:
        """Create a PIX payment directly"""
        if not self.sdk:
            raise ValueError("Mercado Pago not configured")
        
        payment_data = {
            "transaction_amount": amount,
            "description": description,
            "payment_method_id": "pix",
            "external_reference": external_reference,
            "payer": {
                "email": payer_email,
                "first_name": payer_name.split()[0] if payer_name else "",
                "last_name": " ".join(payer_name.split()[1:]) if payer_name and len(payer_name.split()) > 1 else "",
                "identification": {
                    "type": "CPF",
                    "number": payer_cpf
                }
            }
        }
        
        try:
            result = self.sdk.payment().create(payment_data)
            if result["status"] == 201:
                return result["response"]
            logger.error(f"MP PIX payment error: {result}")
            return None
        except Exception as e:
            logger.error(f"MP PIX payment error: {e}")
            return None
    
    def create_boleto_payment(
        self,
        amount: float,
        payer_email: str,
        payer_name: str,
        payer_cpf: str,
        external_reference: str,
        description: str = "Compra de Perfume",
        due_date: Optional[str] = None
    ) -> Optional[Dict[str, Any]]:
        """Create a Boleto Bancário payment"""
        if not self.sdk:
            raise ValueError("Mercado Pago not configured")
        
        if not due_date:
            from datetime import timedelta
            due_date = (datetime.now(timezone.utc) + timedelta(days=3)).strftime("%Y-%m-%d")
        
        payment_data = {
            "transaction_amount": amount,
            "description": description,
            "payment_method_id": "bolbradesco",
            "external_reference": external_reference,
            "date_of_expiration": f"{due_date}T23:59:59.000-03:00",
            "payer": {
                "email": payer_email,
                "first_name": payer_name.split()[0] if payer_name else "",
                "last_name": " ".join(payer_name.split()[1:]) if payer_name and len(payer_name.split()) > 1 else "",
                "identification": {
                    "type": "CPF",
                    "number": payer_cpf
                }
            }
        }
        
        try:
            result = self.sdk.payment().create(payment_data)
            if result["status"] == 201:
                return result["response"]
            logger.error(f"MP Boleto payment error: {result}")
            return None
        except Exception as e:
            logger.error(f"MP Boleto payment error: {e}")
            return None
    
    def get_payment(self, payment_id: str) -> Optional[Dict[str, Any]]:
        """Get payment details by ID"""
        if not self.sdk:
            raise ValueError("Mercado Pago not configured")
        
        try:
            result = self.sdk.payment().get(payment_id)
            if result["status"] == 200:
                return result["response"]
            return None
        except Exception as e:
            logger.error(f"MP get payment error: {e}")
            return None
    
    def refund_payment(self, payment_id: str, amount: Optional[float] = None) -> Optional[Dict[str, Any]]:
        """Refund a payment (full or partial)"""
        if not self.sdk:
            raise ValueError("Mercado Pago not configured")
        
        try:
            if amount:
                result = self.sdk.refund().create(payment_id, {"amount": amount})
            else:
                result = self.sdk.refund().create(payment_id)
            
            if result["status"] in [200, 201]:
                return result["response"]
            return None
        except Exception as e:
            logger.error(f"MP refund error: {e}")
            return None
