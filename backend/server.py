from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, Query, Header, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, delete, func, and_, or_
from sqlalchemy.orm import selectinload
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import json
import hmac
import hashlib

from database import get_db, AsyncSessionLocal
from models import (
    Perfume, PerfumeRating, User, Admin, Lead, Cart, Order, Payment,
    Promotion, Comment, LoyaltyLevel, LoyaltyTransaction, EmailCampaign,
    EmailLog, Settings, ChatHistory, OrderStatusEnum, PaymentMethodEnum,
    CommentStatusEnum, CampaignStatusEnum
)
from services import (
    MercadoPagoService, CoraService, EmailService, LoyaltyService,
    get_order_confirmation_template, get_welcome_template
)

# LLM Integration
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'luxury-perfumes-secret-key-2024')
JWT_ALGORITHM = 'HS256'

# Emergent LLM Key
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

# Create the main app
app = FastAPI(title="Luxury Perfumes API", version="2.0.0")

# Startup event to initialize data
@app.on_event("startup")
async def startup_event():
    """Initialize loyalty levels on startup"""
    async with AsyncSessionLocal() as db:
        loyalty_service = LoyaltyService(db)
        await loyalty_service.initialize_levels()
        logger.info("Loyalty levels initialized")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer(auto_error=False)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ==================== PYDANTIC SCHEMAS ====================

class FragranceNote(BaseModel):
    name: str
    image_url: Optional[str] = None

class OlfactoryPyramid(BaseModel):
    top_notes: List[FragranceNote] = []
    heart_notes: List[FragranceNote] = []
    base_notes: List[FragranceNote] = []

class Accord(BaseModel):
    name: str
    percentage: int
    color: Optional[str] = None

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

class PerfumeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    brand: str
    description: Optional[str]
    price: float
    original_price: Optional[float]
    volume_ml: int
    gender: str
    olfactory_family: Optional[str]
    pyramid: Dict[str, Any]
    accords: List[Dict[str, Any]]
    images: List[str]
    stock: int
    is_featured: bool
    is_promotion: bool
    launch_year: Optional[int]
    created_at: datetime

class RatingVote(BaseModel):
    rating_type: str
    when_to_use: Optional[List[str]] = None

class UserCreate(BaseModel):
    email: EmailStr
    name: str
    phone: Optional[str] = None
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    name: str
    phone: Optional[str]
    loyalty_level: str
    loyalty_points: int
    total_spent: float
    created_at: datetime

class AdminCreate(BaseModel):
    email: EmailStr
    name: str
    password: str

class AdminLogin(BaseModel):
    email: EmailStr
    password: str

class LeadCreate(BaseModel):
    email: Optional[str] = None
    phone: Optional[str] = None
    name: Optional[str] = None
    source: str = "website"
    fingerprint: Optional[str] = None

class CartItemSchema(BaseModel):
    perfume_id: str
    quantity: int
    price: float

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

class CommentCreate(BaseModel):
    content: str
    rating: Optional[int] = None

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

class ChatRequest(BaseModel):
    message: str
    session_id: str
    lead_id: Optional[str] = None

class ChatResponse(BaseModel):
    response: str
    session_id: str

# ==================== HELPER FUNCTIONS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def create_token(data: dict, expires_hours: int = 24) -> str:
    payload = data.copy()
    payload["exp"] = datetime.now(timezone.utc) + timedelta(hours=expires_hours)
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_db)
):
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(credentials.credentials)
    if payload.get("type") != "user":
        raise HTTPException(status_code=401, detail="Invalid token type")
    
    result = await db.execute(select(User).where(User.id == payload.get("user_id")))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

async def get_current_admin(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_db)
):
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(credentials.credentials)
    if payload.get("type") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    result = await db.execute(select(Admin).where(Admin.id == payload.get("admin_id")))
    admin = result.scalar_one_or_none()
    if not admin:
        raise HTTPException(status_code=404, detail="Admin not found")
    return admin

async def get_settings(db: AsyncSession) -> Settings:
    result = await db.execute(select(Settings).where(Settings.id == "global_settings"))
    settings = result.scalar_one_or_none()
    if not settings:
        settings = Settings()
        db.add(settings)
        await db.commit()
        await db.refresh(settings)
    return settings

# ==================== PUBLIC ROUTES ====================

@api_router.get("/")
async def root():
    return {"message": "Luxury Perfumes API", "version": "2.0.0", "database": "Supabase"}

@api_router.get("/health")
async def health_check(db: AsyncSession = Depends(get_db)):
    try:
        await db.execute(select(func.now()))
        return {"status": "healthy", "database": "connected", "timestamp": datetime.now(timezone.utc).isoformat()}
    except Exception as e:
        return {"status": "unhealthy", "database": "disconnected", "error": str(e)}

@api_router.get("/settings")
async def get_public_settings(db: AsyncSession = Depends(get_db)):
    settings = await get_settings(db)
    return {
        "whatsapp_number": settings.whatsapp_number,
        "store_name": settings.store_name,
        "store_email": settings.store_email,
        "currency": settings.currency,
        "loyalty_enabled": settings.loyalty_enabled,
        "mercadopago_enabled": settings.mercadopago_enabled,
        "mercadopago_public_key": settings.mercadopago_public_key,
        "cora_enabled": settings.cora_enabled,
        "default_payment_gateway": settings.default_payment_gateway
    }

# ==================== PERFUME ROUTES ====================

@api_router.get("/perfumes", response_model=List[PerfumeResponse])
async def get_perfumes(
    gender: Optional[str] = None,
    olfactory_family: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    is_featured: Optional[bool] = None,
    is_promotion: Optional[bool] = None,
    search: Optional[str] = None,
    limit: int = Query(default=50, le=100),
    skip: int = 0,
    db: AsyncSession = Depends(get_db)
):
    query = select(Perfume)
    
    conditions = []
    if gender:
        conditions.append(Perfume.gender == gender)
    if olfactory_family:
        conditions.append(Perfume.olfactory_family == olfactory_family)
    if min_price is not None:
        conditions.append(Perfume.price >= min_price)
    if max_price is not None:
        conditions.append(Perfume.price <= max_price)
    if is_featured is not None:
        conditions.append(Perfume.is_featured == is_featured)
    if is_promotion is not None:
        conditions.append(Perfume.is_promotion == is_promotion)
    if search:
        conditions.append(
            or_(
                Perfume.name.ilike(f"%{search}%"),
                Perfume.brand.ilike(f"%{search}%"),
                Perfume.description.ilike(f"%{search}%")
            )
        )
    
    if conditions:
        query = query.where(and_(*conditions))
    
    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()

@api_router.get("/perfumes/featured", response_model=List[PerfumeResponse])
async def get_featured_perfumes(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Perfume).where(Perfume.is_featured == True).limit(8)
    )
    return result.scalars().all()

@api_router.get("/perfumes/{perfume_id}", response_model=PerfumeResponse)
async def get_perfume(perfume_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Perfume).where(Perfume.id == perfume_id))
    perfume = result.scalar_one_or_none()
    if not perfume:
        raise HTTPException(status_code=404, detail="Perfume not found")
    return perfume

# ==================== RATING ROUTES ====================

@api_router.get("/perfumes/{perfume_id}/ratings")
async def get_perfume_ratings(perfume_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(PerfumeRating).where(PerfumeRating.perfume_id == perfume_id)
    )
    ratings = result.scalar_one_or_none()
    
    if not ratings:
        return {
            "perfume_id": perfume_id,
            "user_ratings": {"love": 0, "like": 0, "ok": 0, "dislike": 0, "hate": 0},
            "when_to_use": {"winter": 0, "spring": 0, "summer": 0, "autumn": 0, "day": 0, "night": 0},
            "average_score": 0.0,
            "total_votes": 0
        }
    
    return {
        "perfume_id": ratings.perfume_id,
        "user_ratings": ratings.user_ratings,
        "when_to_use": ratings.when_to_use,
        "average_score": ratings.average_score,
        "total_votes": ratings.total_votes
    }

@api_router.post("/perfumes/{perfume_id}/ratings")
async def vote_perfume(perfume_id: str, vote: RatingVote, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(PerfumeRating).where(PerfumeRating.perfume_id == perfume_id)
    )
    ratings = result.scalar_one_or_none()
    
    if not ratings:
        ratings = PerfumeRating(perfume_id=perfume_id)
        db.add(ratings)
    
    # Update rating
    user_ratings = ratings.user_ratings.copy()
    user_ratings[vote.rating_type] = user_ratings.get(vote.rating_type, 0) + 1
    ratings.user_ratings = user_ratings
    ratings.total_votes += 1
    
    # Update when to use
    if vote.when_to_use:
        when_to_use = ratings.when_to_use.copy()
        for when in vote.when_to_use:
            when_to_use[when] = when_to_use.get(when, 0) + 1
        ratings.when_to_use = when_to_use
    
    # Calculate average score
    ur = ratings.user_ratings
    total = ur.get("love", 0) + ur.get("like", 0) + ur.get("ok", 0) + ur.get("dislike", 0) + ur.get("hate", 0)
    if total > 0:
        score = (ur.get("love", 0) * 5 + ur.get("like", 0) * 4 + ur.get("ok", 0) * 3 + 
                ur.get("dislike", 0) * 2 + ur.get("hate", 0) * 1) / total
        ratings.average_score = round(score, 2)
    
    await db.commit()
    return {"status": "voted", "perfume_id": perfume_id}

# ==================== LEAD ROUTES ====================

@api_router.post("/leads")
async def create_or_update_lead(lead_data: LeadCreate, db: AsyncSession = Depends(get_db)):
    existing = None
    
    if lead_data.fingerprint:
        result = await db.execute(
            select(Lead).where(Lead.fingerprint == lead_data.fingerprint)
        )
        existing = result.scalar_one_or_none()
    
    if not existing and lead_data.email:
        result = await db.execute(
            select(Lead).where(Lead.email == lead_data.email)
        )
        existing = result.scalar_one_or_none()
    
    if existing:
        existing.visits += 1
        existing.last_activity = datetime.now(timezone.utc)
        if lead_data.email:
            existing.email = lead_data.email
        if lead_data.name:
            existing.name = lead_data.name
        if lead_data.phone:
            existing.phone = lead_data.phone
        await db.commit()
        await db.refresh(existing)
        return {
            "id": existing.id,
            "email": existing.email,
            "name": existing.name,
            "visits": existing.visits,
            "subscribed_newsletter": existing.subscribed_newsletter
        }
    
    lead = Lead(**lead_data.model_dump())
    db.add(lead)
    await db.commit()
    await db.refresh(lead)
    
    return {
        "id": lead.id,
        "email": lead.email,
        "name": lead.name,
        "visits": lead.visits,
        "subscribed_newsletter": lead.subscribed_newsletter
    }

@api_router.post("/leads/{lead_id}/view-product")
async def track_product_view(lead_id: str, perfume_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Lead).where(Lead.id == lead_id))
    lead = result.scalar_one_or_none()
    
    if lead:
        products = lead.products_viewed.copy() if lead.products_viewed else []
        if perfume_id not in products:
            products.append(perfume_id)
        lead.products_viewed = products
        lead.last_activity = datetime.now(timezone.utc)
        await db.commit()
    
    return {"status": "tracked"}

@api_router.post("/leads/{lead_id}/subscribe")
async def subscribe_newsletter(lead_id: str, email: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Lead).where(Lead.id == lead_id))
    lead = result.scalar_one_or_none()
    
    if lead:
        lead.subscribed_newsletter = True
        lead.email = email
        lead.last_activity = datetime.now(timezone.utc)
        await db.commit()
    
    return {"status": "subscribed"}

# ==================== CART ROUTES ====================

@api_router.post("/cart")
async def create_cart(
    lead_id: Optional[str] = None,
    user_id: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    cart = Cart(lead_id=lead_id, user_id=user_id)
    db.add(cart)
    await db.commit()
    await db.refresh(cart)
    
    return {
        "id": cart.id,
        "items": cart.items,
        "total": cart.total
    }

@api_router.get("/cart/{cart_id}")
async def get_cart(cart_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Cart).where(Cart.id == cart_id))
    cart = result.scalar_one_or_none()
    
    if not cart:
        raise HTTPException(status_code=404, detail="Cart not found")
    
    return {
        "id": cart.id,
        "items": cart.items,
        "total": cart.total
    }

@api_router.post("/cart/{cart_id}/items")
async def add_to_cart(cart_id: str, item: CartItemSchema, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Cart).where(Cart.id == cart_id))
    cart = result.scalar_one_or_none()
    
    if not cart:
        raise HTTPException(status_code=404, detail="Cart not found")
    
    items = cart.items.copy() if cart.items else []
    
    # Check if item exists
    item_exists = False
    for i, existing_item in enumerate(items):
        if existing_item["perfume_id"] == item.perfume_id:
            items[i]["quantity"] += item.quantity
            item_exists = True
            break
    
    if not item_exists:
        items.append(item.model_dump())
    
    cart.items = items
    cart.total = sum(i["price"] * i["quantity"] for i in items)
    cart.updated_at = datetime.now(timezone.utc)
    
    await db.commit()
    await db.refresh(cart)
    
    return {
        "id": cart.id,
        "items": cart.items,
        "total": cart.total
    }

@api_router.delete("/cart/{cart_id}/items/{perfume_id}")
async def remove_from_cart(cart_id: str, perfume_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Cart).where(Cart.id == cart_id))
    cart = result.scalar_one_or_none()
    
    if not cart:
        raise HTTPException(status_code=404, detail="Cart not found")
    
    items = [i for i in (cart.items or []) if i["perfume_id"] != perfume_id]
    cart.items = items
    cart.total = sum(i["price"] * i["quantity"] for i in items)
    cart.updated_at = datetime.now(timezone.utc)
    
    await db.commit()
    return {"status": "removed"}

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register")
async def register_user(user_data: UserCreate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == user_data.email))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(
        email=user_data.email,
        name=user_data.name,
        phone=user_data.phone,
        password_hash=hash_password(user_data.password)
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    
    # Initialize loyalty levels
    loyalty_service = LoyaltyService(db)
    await loyalty_service.initialize_levels()
    
    # Send welcome email
    settings = await get_settings(db)
    if settings.resend_api_key or settings.smtp_host:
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
        await email_service.send_email(
            user.email,
            "Bem-vindo(a) à Imports Every Time!",
            get_welcome_template(user.name)
        )
    
    token = create_token({"user_id": user.id, "email": user.email, "type": "user"})
    
    return {
        "token": token,
        "user": {
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "loyalty_level": user.loyalty_level,
            "loyalty_points": user.loyalty_points
        }
    }

@api_router.post("/auth/login")
async def login_user(credentials: UserLogin, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == credentials.email))
    user = result.scalar_one_or_none()
    
    if not user or not verify_password(credentials.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token({"user_id": user.id, "email": user.email, "type": "user"})
    
    return {
        "token": token,
        "user": {
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "loyalty_level": user.loyalty_level,
            "loyalty_points": user.loyalty_points
        }
    }

@api_router.get("/auth/me")
async def get_me(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    loyalty_service = LoyaltyService(db)
    loyalty_summary = await loyalty_service.get_user_loyalty_summary(user)
    
    return {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "phone": user.phone,
        "loyalty": loyalty_summary
    }

# ==================== ADMIN AUTH ROUTES ====================

@api_router.post("/admin/auth/setup")
async def setup_first_admin(admin_data: AdminCreate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Admin))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Admin already exists. Use login.")
    
    admin = Admin(
        email=admin_data.email,
        name=admin_data.name,
        password_hash=hash_password(admin_data.password),
        role="super_admin"
    )
    db.add(admin)
    
    # Initialize settings with payment credentials from env
    settings = Settings(
        mercadopago_access_token=os.environ.get('MERCADOPAGO_ACCESS_TOKEN'),
        mercadopago_public_key=os.environ.get('MERCADOPAGO_PUBLIC_KEY'),
        cora_client_id=os.environ.get('CORA_CLIENT_ID'),
        cora_cert_path=os.environ.get('CORA_CERT_PATH'),
        cora_key_path=os.environ.get('CORA_KEY_PATH')
    )
    db.add(settings)
    
    # Initialize loyalty levels
    loyalty_service = LoyaltyService(db)
    await loyalty_service.initialize_levels()
    
    await db.commit()
    await db.refresh(admin)
    
    token = create_token({"admin_id": admin.id, "email": admin.email, "type": "admin", "role": "super_admin"})
    
    return {
        "token": token,
        "admin": {
            "id": admin.id,
            "email": admin.email,
            "name": admin.name,
            "role": admin.role
        }
    }

@api_router.post("/admin/auth/login")
async def admin_login(credentials: AdminLogin, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Admin).where(Admin.email == credentials.email))
    admin = result.scalar_one_or_none()
    
    if not admin or not verify_password(credentials.password, admin.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token({"admin_id": admin.id, "email": admin.email, "type": "admin", "role": admin.role})
    
    return {
        "token": token,
        "admin": {
            "id": admin.id,
            "email": admin.email,
            "name": admin.name,
            "role": admin.role
        }
    }

# Include admin, checkout and extra routers
from routes import admin_router, checkout_router, extra_router
app.include_router(admin_router)
app.include_router(checkout_router)
app.include_router(extra_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==================== CHAT ROUTES ====================

@api_router.post("/chat", response_model=ChatResponse)
async def chat_with_ai(request: ChatRequest, db: AsyncSession = Depends(get_db)):
    """Chat with AI assistant"""
    # Get perfumes for context
    result = await db.execute(select(Perfume).limit(20))
    perfumes = result.scalars().all()
    
    # Build context
    perfume_list = []
    for p in perfumes:
        perfume_list.append(f"- {p.name} ({p.brand}): R${p.price:.2f}, {p.volume_ml}ml, {p.gender}, Estoque: {p.stock}")
    
    context = f"""Você é um consultor de perfumes de luxo da Imports Every Time.
Você ajuda clientes a escolher fragrâncias perfeitas para eles.

Perfumes disponíveis:
{chr(10).join(perfume_list)}

Seja elegante, sofisticado e prestativo. Responda sempre em português.
Se o cliente perguntar sobre compra, direcione para o WhatsApp ou catálogo.
"""
    
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            model="gemini-2.0-flash",
            system_prompt=context
        )
        
        response = await chat.send_async(request.message)
        
        # Save to history
        history = ChatHistory(
            session_id=request.session_id,
            lead_id=request.lead_id,
            user_message=request.message,
            assistant_response=response
        )
        db.add(history)
        await db.commit()
        
        return ChatResponse(response=response, session_id=request.session_id)
    except Exception as e:
        logger.error(f"Chat error: {e}")
        return ChatResponse(
            response="Desculpe, estou com dificuldades técnicas. Por favor, entre em contato pelo WhatsApp.",
            session_id=request.session_id
        )

# ==================== COMMENT ROUTES ====================

@api_router.get("/perfumes/{perfume_id}/comments")
async def get_approved_comments(perfume_id: str, db: AsyncSession = Depends(get_db)):
    """Get approved comments for a perfume"""
    result = await db.execute(
        select(Comment)
        .where(and_(
            Comment.perfume_id == perfume_id,
            Comment.status == CommentStatusEnum.approved.value
        ))
        .order_by(Comment.created_at.desc())
    )
    comments = result.scalars().all()
    
    results = []
    for comment in comments:
        user_result = await db.execute(select(User).where(User.id == comment.user_id))
        user = user_result.scalar_one_or_none()
        
        results.append({
            "id": comment.id,
            "content": comment.content,
            "rating": comment.rating,
            "created_at": comment.created_at,
            "user": {
                "name": user.name if user else "Anônimo",
                "loyalty_level": user.loyalty_level if user else "bronze"
            }
        })
    
    return results

class CommentCreate(BaseModel):
    content: str
    rating: Optional[int] = None

@api_router.post("/perfumes/{perfume_id}/comments")
async def create_comment(
    perfume_id: str,
    comment_data: CommentCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Create a comment (requires authentication)"""
    # Verify perfume exists
    perfume_result = await db.execute(select(Perfume).where(Perfume.id == perfume_id))
    if not perfume_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Perfume not found")
    
    comment = Comment(
        perfume_id=perfume_id,
        user_id=user.id,
        content=comment_data.content,
        rating=comment_data.rating,
        status=CommentStatusEnum.pending.value
    )
    db.add(comment)
    await db.commit()
    await db.refresh(comment)
    
    return {
        "id": comment.id,
        "status": "pending",
        "message": "Seu comentário foi enviado e será revisado pela nossa equipe."
    }

# ==================== LOYALTY ROUTES ====================

@api_router.get("/loyalty/levels")
async def get_public_loyalty_levels(db: AsyncSession = Depends(get_db)):
    """Get all loyalty levels (public)"""
    result = await db.execute(
        select(LoyaltyLevel).order_by(LoyaltyLevel.min_points)
    )
    levels = result.scalars().all()
    
    return [
        {
            "name": level.name,
            "min_points": level.min_points,
            "discount_percentage": level.discount_percentage,
            "benefits": level.benefits,
            "color": level.color,
            "icon": level.icon
        }
        for level in levels
    ]

@api_router.get("/loyalty/my-status")
async def get_my_loyalty_status(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's loyalty status"""
    loyalty_service = LoyaltyService(db)
    return await loyalty_service.get_user_loyalty_summary(user)

@api_router.get("/loyalty/my-transactions")
async def get_my_transactions(
    user: User = Depends(get_current_user),
    limit: int = Query(default=20, le=50),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's points transactions"""
    loyalty_service = LoyaltyService(db)
    transactions = await loyalty_service.get_user_transactions(user.id, limit)
    
    return [
        {
            "id": t.id,
            "points": t.points,
            "type": t.type,
            "description": t.description,
            "created_at": t.created_at
        }
        for t in transactions
    ]

# ==================== PROMOTIONS ROUTES ====================

@api_router.get("/promotions/active")
async def get_active_promotions(db: AsyncSession = Depends(get_db)):
    """Get currently active promotions"""
    now = datetime.now(timezone.utc)
    result = await db.execute(
        select(Promotion)
        .where(and_(
            Promotion.is_active == True,
            Promotion.start_date <= now,
            Promotion.end_date >= now
        ))
    )
    promos = result.scalars().all()
    
    return [
        {
            "id": promo.id,
            "name": promo.name,
            "description": promo.description,
            "discount_percentage": promo.discount_percentage,
            "end_date": promo.end_date,
            "banner_image": promo.banner_image
        }
        for promo in promos
    ]


# Include the router in the main app - must be at end to include all routes
app.include_router(api_router)
