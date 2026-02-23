import requests
import logging
import os
from typing import Optional, Dict, Any
from datetime import datetime, timezone, timedelta

logger = logging.getLogger(__name__)

class CoraService:
    """Service for Banco Cora API integration - Boleto generation"""
    
    BASE_URL = "https://api.cora.com.br"
    SANDBOX_URL = "https://api.stage.cora.com.br"
    
    def __init__(
        self,
        client_id: Optional[str] = None,
        cert_path: Optional[str] = None,
        key_path: Optional[str] = None,
        sandbox: bool = False
    ):
        self.client_id = client_id or os.environ.get('CORA_CLIENT_ID')
        self.cert_path = cert_path or os.environ.get('CORA_CERT_PATH')
        self.key_path = key_path or os.environ.get('CORA_KEY_PATH')
        self.base_url = self.SANDBOX_URL if sandbox else self.BASE_URL
        self._access_token = None
        self._token_expires_at = None
    
    def is_configured(self) -> bool:
        """Check if Cora is properly configured"""
        return all([self.client_id, self.cert_path, self.key_path])
    
    def _get_cert(self):
        """Get certificate tuple for requests"""
        if not self.cert_path or not self.key_path:
            return None
        return (self.cert_path, self.key_path)
    
    def _authenticate(self) -> bool:
        """Authenticate with Cora API using mTLS"""
        if not self.is_configured():
            logger.error("Cora not configured")
            return False
        
        # Check if token is still valid
        if self._access_token and self._token_expires_at:
            if datetime.now(timezone.utc) < self._token_expires_at:
                return True
        
        try:
            response = requests.post(
                f"{self.base_url}/token",
                headers={
                    "Content-Type": "application/x-www-form-urlencoded"
                },
                data={
                    "grant_type": "client_credentials",
                    "client_id": self.client_id
                },
                cert=self._get_cert(),
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                self._access_token = data.get("access_token")
                expires_in = data.get("expires_in", 3600)
                self._token_expires_at = datetime.now(timezone.utc) + timedelta(seconds=expires_in - 60)
                return True
            else:
                logger.error(f"Cora auth failed: {response.status_code} - {response.text}")
                return False
        except Exception as e:
            logger.error(f"Cora auth error: {e}")
            return False
    
    def _make_request(self, method: str, endpoint: str, data: Optional[Dict] = None) -> Optional[Dict]:
        """Make authenticated request to Cora API"""
        if not self._authenticate():
            return None
        
        headers = {
            "Authorization": f"Bearer {self._access_token}",
            "Content-Type": "application/json"
        }
        
        try:
            url = f"{self.base_url}{endpoint}"
            
            if method.upper() == "GET":
                response = requests.get(url, headers=headers, cert=self._get_cert(), timeout=30)
            elif method.upper() == "POST":
                response = requests.post(url, headers=headers, json=data, cert=self._get_cert(), timeout=30)
            else:
                return None
            
            if response.status_code in [200, 201]:
                return response.json()
            else:
                logger.error(f"Cora request failed: {response.status_code} - {response.text}")
                return None
        except Exception as e:
            logger.error(f"Cora request error: {e}")
            return None
    
    def create_boleto(
        self,
        amount: float,
        due_date: str,
        payer_name: str,
        payer_document: str,
        payer_email: Optional[str] = None,
        description: str = "Compra de Perfume",
        external_reference: Optional[str] = None
    ) -> Optional[Dict[str, Any]]:
        """
        Create a boleto (bank slip) via Cora API
        
        Args:
            amount: Amount in BRL (e.g., 199.90)
            due_date: Due date in YYYY-MM-DD format
            payer_name: Full name of the payer
            payer_document: CPF or CNPJ of the payer
            payer_email: Email of the payer
            description: Description of the payment
            external_reference: Your internal reference ID
        
        Returns:
            Dictionary with boleto data including barcode and PDF URL
        """
        if not self.is_configured():
            logger.error("Cora not configured")
            return None
        
        # Clean document number
        payer_document = ''.join(filter(str.isdigit, payer_document))
        
        payload = {
            "amount": int(amount * 100),  # Cora uses cents
            "due_date": due_date,
            "customer": {
                "name": payer_name,
                "document": payer_document,
                "email": payer_email
            },
            "description": description
        }
        
        if external_reference:
            payload["your_number"] = external_reference
        
        result = self._make_request("POST", "/v1/invoices", payload)
        
        if result:
            return {
                "id": result.get("id"),
                "barcode": result.get("barcode"),
                "digitable_line": result.get("digitable_line"),
                "pdf_url": result.get("pdf_url"),
                "due_date": result.get("due_date"),
                "amount": result.get("amount", 0) / 100,
                "status": result.get("status"),
                "raw_response": result
            }
        
        return None
    
    def get_boleto(self, boleto_id: str) -> Optional[Dict[str, Any]]:
        """Get boleto details by ID"""
        result = self._make_request("GET", f"/v1/invoices/{boleto_id}")
        
        if result:
            return {
                "id": result.get("id"),
                "barcode": result.get("barcode"),
                "digitable_line": result.get("digitable_line"),
                "pdf_url": result.get("pdf_url"),
                "due_date": result.get("due_date"),
                "amount": result.get("amount", 0) / 100,
                "status": result.get("status"),
                "paid_at": result.get("paid_at"),
                "raw_response": result
            }
        
        return None
    
    def cancel_boleto(self, boleto_id: str) -> bool:
        """Cancel a boleto"""
        result = self._make_request("POST", f"/v1/invoices/{boleto_id}/cancel")
        return result is not None


# Singleton instance
_cora_service = None

def get_cora_service() -> CoraService:
    global _cora_service
    if _cora_service is None:
        _cora_service = CoraService()
    return _cora_service
