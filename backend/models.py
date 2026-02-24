from sqlalchemy import Column, String, Float, Integer, Boolean, DateTime, Text, JSON, ForeignKey, Enum as SQLEnum
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime, timezone
import uuid
import enum

def generate_uuid():
    return str(uuid.uuid4())

def utc_now():
    return datetime.now(timezone.utc)

# Enums
class GenderEnum(str, enum.Enum):
    masculine = "masculine"
    feminine = "feminine"
    unisex = "unisex"

class OrderStatusEnum(str, enum.Enum):
    pending = "pending"
    awaiting_payment = "awaiting_payment"
    paid = "paid"
    shipped = "shipped"
    delivered = "delivered"
    cancelled = "cancelled"

class PaymentMethodEnum(str, enum.Enum):
    pix = "pix"
    credit_card = "credit_card"
    boleto = "boleto"
    pending = "pending"

class PaymentGatewayEnum(str, enum.Enum):
    mercadopago = "mercadopago"
    cora = "cora"

class LoyaltyLevelEnum(str, enum.Enum):
    bronze = "bronze"
    silver = "silver"
    gold = "gold"
    platinum = "platinum"

class CommentStatusEnum(str, enum.Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"

class CampaignStatusEnum(str, enum.Enum):
    draft = "draft"
    scheduled = "scheduled"
    sent = "sent"
    cancelled = "cancelled"

# Models
class Perfume(Base):
    __tablename__ = "perfumes"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(255), nullable=False, index=True)
    brand = Column(String(255), nullable=False, index=True)
    description = Column(Text)
    price = Column(Float, nullable=False)
    original_price = Column(Float)
    volume_ml = Column(Integer, nullable=False)
    gender = Column(String(20), default="unisex", index=True)
    olfactory_family = Column(String(100), index=True)
    pyramid = Column(JSON, default={})
    accords = Column(JSON, default=[])
    images = Column(JSON, default=[])
    stock = Column(Integer, default=0)
    is_featured = Column(Boolean, default=False, index=True)
    is_promotion = Column(Boolean, default=False, index=True)
    launch_year = Column(Integer)
    created_at = Column(DateTime(timezone=True), default=utc_now)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)
    
    ratings = relationship("PerfumeRating", back_populates="perfume", cascade="all, delete-orphan")
    comments = relationship("Comment", back_populates="perfume", cascade="all, delete-orphan")

class PerfumeRating(Base):
    __tablename__ = "perfume_ratings"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    perfume_id = Column(String(36), ForeignKey("perfumes.id", ondelete="CASCADE"), nullable=False, index=True)
    user_ratings = Column(JSON, default={"love": 0, "like": 0, "ok": 0, "dislike": 0, "hate": 0})
    when_to_use = Column(JSON, default={"winter": 0, "spring": 0, "summer": 0, "autumn": 0, "day": 0, "night": 0})
    average_score = Column(Float, default=0.0)
    total_votes = Column(Integer, default=0)
    
    perfume = relationship("Perfume", back_populates="ratings")

class User(Base):
    __tablename__ = "users"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    email = Column(String(255), unique=True, nullable=False, index=True)
    name = Column(String(255), nullable=False)
    phone = Column(String(50))
    password_hash = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    loyalty_level = Column(String(20), default=LoyaltyLevelEnum.bronze.value)
    loyalty_points = Column(Integer, default=0)
    total_spent = Column(Float, default=0.0)
    created_at = Column(DateTime(timezone=True), default=utc_now)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)
    
    orders = relationship("Order", back_populates="user", cascade="all, delete-orphan")
    comments = relationship("Comment", back_populates="user", cascade="all, delete-orphan")
    carts = relationship("Cart", back_populates="user", cascade="all, delete-orphan")

class Admin(Base):
    __tablename__ = "admins"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    email = Column(String(255), unique=True, nullable=False, index=True)
    name = Column(String(255), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), default="admin")
    created_at = Column(DateTime(timezone=True), default=utc_now)

class Lead(Base):
    __tablename__ = "leads"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    email = Column(String(255), index=True)
    phone = Column(String(50))
    name = Column(String(255))
    source = Column(String(50), default="website")
    fingerprint = Column(String(255), unique=True, index=True)
    visits = Column(Integer, default=1)
    products_viewed = Column(JSON, default=[])
    cart_items = Column(JSON, default=[])
    subscribed_newsletter = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=utc_now)
    last_activity = Column(DateTime(timezone=True), default=utc_now)

class Cart(Base):
    __tablename__ = "carts"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    lead_id = Column(String(36), index=True)
    items = Column(JSON, default=[])
    total = Column(Float, default=0.0)
    created_at = Column(DateTime(timezone=True), default=utc_now)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)
    
    user = relationship("User", back_populates="carts")

class Order(Base):
    __tablename__ = "orders"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), index=True)
    items = Column(JSON, nullable=False)
    subtotal = Column(Float, nullable=False)
    discount = Column(Float, default=0.0)
    loyalty_discount = Column(Float, default=0.0)
    points_used = Column(Integer, default=0)
    points_earned = Column(Integer, default=0)
    total = Column(Float, nullable=False)
    shipping_address = Column(JSON)
    status = Column(String(30), default=OrderStatusEnum.pending.value, index=True)
    payment_method = Column(String(30), default=PaymentMethodEnum.pending.value)
    payment_gateway = Column(String(30))
    payment_id = Column(String(255), index=True)
    payment_data = Column(JSON, default={})
    boleto_url = Column(Text)
    boleto_barcode = Column(String(255))
    pix_qr_code = Column(Text)
    pix_code = Column(Text)
    created_at = Column(DateTime(timezone=True), default=utc_now)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)
    paid_at = Column(DateTime(timezone=True))
    
    user = relationship("User", back_populates="orders")

class Payment(Base):
    __tablename__ = "payments"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    order_id = Column(String(36), ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True)
    gateway = Column(String(30), nullable=False)
    external_id = Column(String(255), index=True)
    amount = Column(Float, nullable=False)
    status = Column(String(50), default="pending", index=True)
    status_detail = Column(String(255))
    method = Column(String(30))
    raw_response = Column(JSON, default={})
    created_at = Column(DateTime(timezone=True), default=utc_now)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)

class Promotion(Base):
    __tablename__ = "promotions"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(255), nullable=False)
    description = Column(Text)
    discount_percentage = Column(Float, nullable=False)
    start_date = Column(DateTime(timezone=True), nullable=False)
    end_date = Column(DateTime(timezone=True), nullable=False)
    perfume_ids = Column(JSON, default=[])
    is_active = Column(Boolean, default=True)
    banner_image = Column(Text)
    created_at = Column(DateTime(timezone=True), default=utc_now)

class Comment(Base):
    __tablename__ = "comments"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    perfume_id = Column(String(36), ForeignKey("perfumes.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    content = Column(Text, nullable=False)
    rating = Column(Integer)
    status = Column(String(20), default=CommentStatusEnum.pending.value, index=True)
    moderated_by = Column(String(36))
    moderated_at = Column(DateTime(timezone=True))
    rejection_reason = Column(Text)
    created_at = Column(DateTime(timezone=True), default=utc_now)
    
    perfume = relationship("Perfume", back_populates="comments")
    user = relationship("User", back_populates="comments")

class LoyaltyLevel(Base):
    __tablename__ = "loyalty_levels"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(50), unique=True, nullable=False)
    min_points = Column(Integer, nullable=False)
    discount_percentage = Column(Float, nullable=False)
    points_multiplier = Column(Float, default=1.0)
    benefits = Column(JSON, default=[])
    color = Column(String(20))
    icon = Column(String(50))

class LoyaltyTransaction(Base):
    __tablename__ = "loyalty_transactions"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    order_id = Column(String(36), ForeignKey("orders.id", ondelete="SET NULL"), index=True)
    points = Column(Integer, nullable=False)
    type = Column(String(20), nullable=False)
    description = Column(String(255))
    created_at = Column(DateTime(timezone=True), default=utc_now)

class EmailCampaign(Base):
    __tablename__ = "email_campaigns"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(255), nullable=False)
    subject = Column(String(255), nullable=False)
    html_content = Column(Text, nullable=False)
    target_audience = Column(String(50), default="all")
    filters = Column(JSON, default={})
    status = Column(String(20), default=CampaignStatusEnum.draft.value, index=True)
    scheduled_at = Column(DateTime(timezone=True))
    sent_at = Column(DateTime(timezone=True))
    total_recipients = Column(Integer, default=0)
    total_sent = Column(Integer, default=0)
    total_opened = Column(Integer, default=0)
    total_clicked = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), default=utc_now)
    created_by = Column(String(36))

class EmailLog(Base):
    __tablename__ = "email_logs"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    campaign_id = Column(String(36), ForeignKey("email_campaigns.id", ondelete="SET NULL"), index=True)
    recipient_email = Column(String(255), nullable=False, index=True)
    subject = Column(String(255))
    status = Column(String(20), default="sent")
    external_id = Column(String(255))
    opened_at = Column(DateTime(timezone=True))
    clicked_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), default=utc_now)

class Settings(Base):
    __tablename__ = "settings"
    
    id = Column(String(50), primary_key=True, default="global_settings")
    whatsapp_number = Column(String(50), default="5563991338936")
    store_name = Column(String(255), default="Imports Every Time")
    store_email = Column(String(255), default="contato@importseverytime.com")
    currency = Column(String(10), default="BRL")
    
    # Payment Gateways
    mercadopago_enabled = Column(Boolean, default=True)
    mercadopago_public_key = Column(String(255))
    mercadopago_access_token = Column(String(255))
    
    cora_enabled = Column(Boolean, default=False)
    cora_client_id = Column(String(255))
    cora_cert_path = Column(String(500))
    cora_key_path = Column(String(500))
    
    default_payment_gateway = Column(String(30), default="mercadopago")
    
    # Email Settings
    email_provider = Column(String(20), default="resend")
    resend_api_key = Column(String(255))
    smtp_host = Column(String(255))
    smtp_port = Column(Integer, default=587)
    smtp_user = Column(String(255))
    smtp_password = Column(String(255))
    smtp_use_tls = Column(Boolean, default=True)
    sender_email = Column(String(255), default="noreply@importseverytime.com")
    sender_name = Column(String(255), default="Imports Every Time")
    
    # Loyalty Settings
    loyalty_enabled = Column(Boolean, default=True)
    points_per_real = Column(Integer, default=1)
    points_value = Column(Float, default=0.01)
    
    # WAHA WhatsApp Settings
    waha_enabled = Column(Boolean, default=False)
    waha_api_url = Column(String(255), default="http://localhost:3000")
    waha_session_name = Column(String(100), default="default")
    waha_api_key = Column(String(255))
    whatsapp_notifications_enabled = Column(Boolean, default=True)
    
    # Cart Abandonment Settings
    cart_abandonment_enabled = Column(Boolean, default=True)
    cart_abandonment_hours = Column(Integer, default=48)
    cart_abandonment_coupon_id = Column(String(36), nullable=True)
    cart_abandonment_email_enabled = Column(Boolean, default=True)
    cart_abandonment_whatsapp_enabled = Column(Boolean, default=True)
    admin_abandonment_email_enabled = Column(Boolean, default=True)
    
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)

class ChatHistory(Base):
    __tablename__ = "chat_history"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    session_id = Column(String(255), nullable=False, index=True)
    lead_id = Column(String(36), index=True)
    user_message = Column(Text)
    assistant_response = Column(Text)
    created_at = Column(DateTime(timezone=True), default=utc_now)



class Coupon(Base):
    __tablename__ = "coupons"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    code = Column(String(50), unique=True, nullable=False, index=True)
    description = Column(String(255))
    discount_type = Column(String(20), default="percentage")  # percentage, fixed
    discount_value = Column(Float, nullable=False)
    min_purchase = Column(Float, default=0)
    max_uses = Column(Integer)  # null = unlimited
    used_count = Column(Integer, default=0)
    max_uses_per_user = Column(Integer, default=1)
    valid_from = Column(DateTime(timezone=True), default=utc_now)
    valid_until = Column(DateTime(timezone=True))
    is_active = Column(Boolean, default=True)
    applicable_perfumes = Column(JSON, default=[])  # empty = all products
    created_at = Column(DateTime(timezone=True), default=utc_now)

class CouponUsage(Base):
    __tablename__ = "coupon_usages"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    coupon_id = Column(String(36), ForeignKey("coupons.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), index=True)
    order_id = Column(String(36), ForeignKey("orders.id", ondelete="SET NULL"), index=True)
    discount_applied = Column(Float, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now)

class WhatsAppMessage(Base):
    __tablename__ = "whatsapp_messages"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    order_id = Column(String(36), ForeignKey("orders.id", ondelete="SET NULL"), index=True)
    phone_number = Column(String(50), nullable=False)
    message_type = Column(String(50), default="order_update")  # order_update, marketing, support
    content = Column(Text, nullable=False)
    status = Column(String(20), default="pending")  # pending, sent, delivered, failed
    external_id = Column(String(255))
    error_message = Column(Text)
    created_at = Column(DateTime(timezone=True), default=utc_now)
    sent_at = Column(DateTime(timezone=True))

class OrderTracking(Base):
    __tablename__ = "order_trackings"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    order_id = Column(String(36), ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(String(50), nullable=False)
    description = Column(String(255))
    location = Column(String(255))
    tracking_code = Column(String(100))
    carrier = Column(String(100))
    created_at = Column(DateTime(timezone=True), default=utc_now)

class AbandonedCartNotification(Base):
    """Track notifications sent for abandoned carts"""
    __tablename__ = "abandoned_cart_notifications"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    cart_id = Column(String(36), ForeignKey("carts.id", ondelete="CASCADE"), nullable=False, index=True)
    lead_id = Column(String(36), ForeignKey("leads.id", ondelete="SET NULL"), nullable=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    
    # Notification status
    status = Column(String(20), default="pending")  # pending, authorized, sent, failed, converted
    authorized_by = Column(String(36), ForeignKey("admins.id", ondelete="SET NULL"), nullable=True)
    authorized_at = Column(DateTime(timezone=True), nullable=True)
    
    # Notification details
    notification_type = Column(String(20))  # email, whatsapp, both
    coupon_id = Column(String(36), ForeignKey("coupons.id", ondelete="SET NULL"), nullable=True)
    coupon_code = Column(String(50))
    
    # Cart snapshot
    cart_total = Column(Float, default=0)
    items_count = Column(Integer, default=0)
    cart_items = Column(JSON, default=list)
    
    # Customer info
    customer_name = Column(String(255))
    customer_email = Column(String(255))
    customer_phone = Column(String(50))
    
    # Tracking
    email_sent_at = Column(DateTime(timezone=True), nullable=True)
    whatsapp_sent_at = Column(DateTime(timezone=True), nullable=True)
    opened_at = Column(DateTime(timezone=True), nullable=True)
    clicked_at = Column(DateTime(timezone=True), nullable=True)
    converted_at = Column(DateTime(timezone=True), nullable=True)
    converted_order_id = Column(String(36), nullable=True)
    
    created_at = Column(DateTime(timezone=True), default=utc_now)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)

