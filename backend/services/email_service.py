import os
import asyncio
import logging
import resend
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Optional, List, Dict, Any

logger = logging.getLogger(__name__)

class EmailService:
    """Service for sending emails via Resend or SMTP"""
    
    def __init__(
        self,
        provider: str = "resend",
        resend_api_key: Optional[str] = None,
        smtp_host: Optional[str] = None,
        smtp_port: int = 587,
        smtp_user: Optional[str] = None,
        smtp_password: Optional[str] = None,
        smtp_use_tls: bool = True,
        sender_email: Optional[str] = None,
        sender_name: Optional[str] = None
    ):
        self.provider = provider
        self.resend_api_key = resend_api_key or os.environ.get('RESEND_API_KEY')
        self.smtp_host = smtp_host or os.environ.get('SMTP_HOST')
        self.smtp_port = smtp_port or int(os.environ.get('SMTP_PORT', 587))
        self.smtp_user = smtp_user or os.environ.get('SMTP_USER')
        self.smtp_password = smtp_password or os.environ.get('SMTP_PASSWORD')
        self.smtp_use_tls = smtp_use_tls
        self.sender_email = sender_email or os.environ.get('SENDER_EMAIL', 'noreply@importseverytime.com')
        self.sender_name = sender_name or os.environ.get('SENDER_NAME', 'Imports Every Time')
        
        if self.resend_api_key:
            resend.api_key = self.resend_api_key
    
    def is_resend_configured(self) -> bool:
        return bool(self.resend_api_key)
    
    def is_smtp_configured(self) -> bool:
        return all([self.smtp_host, self.smtp_user, self.smtp_password])
    
    def is_configured(self) -> bool:
        if self.provider == "resend":
            return self.is_resend_configured()
        elif self.provider == "smtp":
            return self.is_smtp_configured()
        return False
    
    async def send_email(
        self,
        to_email: str,
        subject: str,
        html_content: str,
        text_content: Optional[str] = None
    ) -> Dict[str, Any]:
        """Send an email using configured provider"""
        if self.provider == "resend" and self.is_resend_configured():
            return await self._send_via_resend(to_email, subject, html_content)
        elif self.provider == "smtp" and self.is_smtp_configured():
            return await self._send_via_smtp(to_email, subject, html_content, text_content)
        else:
            return {
                "success": False,
                "error": f"Email provider '{self.provider}' not configured"
            }
    
    async def _send_via_resend(
        self,
        to_email: str,
        subject: str,
        html_content: str
    ) -> Dict[str, Any]:
        """Send email via Resend API"""
        try:
            params = {
                "from": f"{self.sender_name} <{self.sender_email}>",
                "to": [to_email],
                "subject": subject,
                "html": html_content
            }
            
            # Run sync SDK in thread to keep FastAPI non-blocking
            email = await asyncio.to_thread(resend.Emails.send, params)
            
            return {
                "success": True,
                "email_id": email.get("id"),
                "provider": "resend"
            }
        except Exception as e:
            logger.error(f"Resend email error: {e}")
            return {
                "success": False,
                "error": str(e),
                "provider": "resend"
            }
    
    async def _send_via_smtp(
        self,
        to_email: str,
        subject: str,
        html_content: str,
        text_content: Optional[str] = None
    ) -> Dict[str, Any]:
        """Send email via SMTP"""
        try:
            msg = MIMEMultipart('alternative')
            msg['Subject'] = subject
            msg['From'] = f"{self.sender_name} <{self.sender_email}>"
            msg['To'] = to_email
            
            if text_content:
                part1 = MIMEText(text_content, 'plain')
                msg.attach(part1)
            
            part2 = MIMEText(html_content, 'html')
            msg.attach(part2)
            
            def send_smtp():
                with smtplib.SMTP(self.smtp_host, self.smtp_port) as server:
                    if self.smtp_use_tls:
                        server.starttls()
                    server.login(self.smtp_user, self.smtp_password)
                    server.send_message(msg)
            
            await asyncio.to_thread(send_smtp)
            
            return {
                "success": True,
                "provider": "smtp"
            }
        except Exception as e:
            logger.error(f"SMTP email error: {e}")
            return {
                "success": False,
                "error": str(e),
                "provider": "smtp"
            }
    
    async def send_bulk_emails(
        self,
        recipients: List[str],
        subject: str,
        html_content: str
    ) -> Dict[str, Any]:
        """Send emails to multiple recipients"""
        results = {
            "total": len(recipients),
            "sent": 0,
            "failed": 0,
            "errors": []
        }
        
        for email in recipients:
            result = await self.send_email(email, subject, html_content)
            if result.get("success"):
                results["sent"] += 1
            else:
                results["failed"] += 1
                results["errors"].append({
                    "email": email,
                    "error": result.get("error")
                })
        
        return results


# Email templates
def get_order_confirmation_template(order_data: Dict[str, Any]) -> str:
    """Generate order confirmation email HTML"""
    items_html = ""
    for item in order_data.get("items", []):
        items_html += f"""
        <tr>
            <td style="padding: 10px; border-bottom: 1px solid #eee;">{item.get('perfume_name')}</td>
            <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">{item.get('quantity')}</td>
            <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">R$ {item.get('unit_price', 0):.2f}</td>
        </tr>
        """
    
    return f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <style>
            body {{ font-family: 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; }}
            .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
            .header {{ text-align: center; padding: 20px 0; border-bottom: 2px solid #d4af37; }}
            .logo {{ font-size: 28px; font-weight: bold; color: #d4af37; }}
            .content {{ padding: 30px 0; }}
            .order-table {{ width: 100%; border-collapse: collapse; margin: 20px 0; }}
            .order-table th {{ background: #f8f8f8; padding: 12px; text-align: left; }}
            .total-row {{ font-weight: bold; background: #f8f8f8; }}
            .footer {{ text-align: center; padding: 20px 0; border-top: 1px solid #eee; color: #888; font-size: 12px; }}
            .button {{ display: inline-block; background: #d4af37; color: white; padding: 12px 30px; text-decoration: none; border-radius: 0; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <div class="logo">IMPORTSEVERYTIME</div>
                <p style="margin: 5px 0; color: #888;">Perfumes de Luxo</p>
            </div>
            <div class="content">
                <h2>Pedido Confirmado!</h2>
                <p>Olá {order_data.get('customer_name', 'Cliente')},</p>
                <p>Seu pedido <strong>#{order_data.get('order_id', '')[:8]}</strong> foi recebido com sucesso!</p>
                
                <table class="order-table">
                    <thead>
                        <tr>
                            <th>Produto</th>
                            <th style="text-align: center;">Qtd</th>
                            <th style="text-align: right;">Preço</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items_html}
                        <tr class="total-row">
                            <td colspan="2" style="padding: 12px;">Total</td>
                            <td style="padding: 12px; text-align: right;">R$ {order_data.get('total', 0):.2f}</td>
                        </tr>
                    </tbody>
                </table>
                
                <p>Forma de pagamento: <strong>{order_data.get('payment_method', 'Pendente')}</strong></p>
                
                <p style="margin-top: 30px;">Qualquer dúvida, entre em contato conosco via WhatsApp.</p>
            </div>
            <div class="footer">
                <p>Imports Every Time - Perfumes de Luxo Importados</p>
                <p>Este é um e-mail automático, por favor não responda.</p>
            </div>
        </div>
    </body>
    </html>
    """


def get_welcome_template(user_name: str) -> str:
    """Generate welcome email HTML"""
    return f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <style>
            body {{ font-family: 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; }}
            .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
            .header {{ text-align: center; padding: 20px 0; border-bottom: 2px solid #d4af37; }}
            .logo {{ font-size: 28px; font-weight: bold; color: #d4af37; }}
            .content {{ padding: 30px 0; }}
            .footer {{ text-align: center; padding: 20px 0; border-top: 1px solid #eee; color: #888; font-size: 12px; }}
            .button {{ display: inline-block; background: #d4af37; color: white; padding: 12px 30px; text-decoration: none; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <div class="logo">IMPORTSEVERYTIME</div>
                <p style="margin: 5px 0; color: #888;">Perfumes de Luxo</p>
            </div>
            <div class="content">
                <h2>Bem-vindo(a), {user_name}!</h2>
                <p>É um prazer ter você conosco!</p>
                <p>Agora você faz parte do nosso seleto grupo de apreciadores de fragrâncias de luxo.</p>
                
                <p style="margin: 20px 0; padding: 20px; background: #f8f8f8; border-left: 3px solid #d4af37; font-style: italic;">
                    "Perfume é a forma mais intensa de memória."<br>
                    <span style="color: #888;">– Jean Paul Guerlain</span>
                </p>
                
                <p>Descubra nossa coleção exclusiva de perfumes importados e encontre a fragrância perfeita para você.</p>
                
                <p style="text-align: center; margin: 30px 0;">
                    <a href="https://importseverytime.com/catalogo" class="button">Explorar Catálogo</a>
                </p>
            </div>
            <div class="footer">
                <p>Imports Every Time - Perfumes de Luxo Importados</p>
            </div>
        </div>
    </body>
    </html>
    """


def get_campaign_template(title: str, content: str, cta_text: str = "Ver Mais", cta_url: str = "#") -> str:
    """Generate marketing campaign email HTML"""
    return f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <style>
            body {{ font-family: 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }}
            .container {{ max-width: 600px; margin: 0 auto; }}
            .header {{ text-align: center; padding: 30px 20px; background: #1a1a1a; }}
            .logo {{ font-size: 28px; font-weight: bold; color: #d4af37; }}
            .content {{ padding: 40px 20px; background: #fff; }}
            .footer {{ text-align: center; padding: 20px; background: #f8f8f8; color: #888; font-size: 12px; }}
            .button {{ display: inline-block; background: #d4af37; color: #1a1a1a; padding: 14px 40px; text-decoration: none; font-weight: bold; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <div class="logo">IMPORTSEVERYTIME</div>
            </div>
            <div class="content">
                <h1 style="text-align: center; color: #1a1a1a;">{title}</h1>
                <div style="margin: 20px 0;">
                    {content}
                </div>
                <p style="text-align: center; margin: 30px 0;">
                    <a href="{cta_url}" class="button">{cta_text}</a>
                </p>
            </div>
            <div class="footer">
                <p>Imports Every Time - Perfumes de Luxo Importados</p>
                <p><a href="#" style="color: #888;">Cancelar inscrição</a></p>
            </div>
        </div>
    </body>
    </html>
    """
