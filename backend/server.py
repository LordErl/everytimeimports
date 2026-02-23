from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import jwt
import bcrypt
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'luxury-perfumes-secret-key-2024')
JWT_ALGORITHM = 'HS256'

# Emergent LLM Key
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

# Create the main app
app = FastAPI(title="Luxury Perfumes API", version="1.0.0")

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

# ==================== MODELS ====================

# Fragrance Note Model
class FragranceNote(BaseModel):
    name: str
    image_url: Optional[str] = None

class OlfactoryPyramid(BaseModel):
    top_notes: List[FragranceNote] = []
    heart_notes: List[FragranceNote] = []
    base_notes: List[FragranceNote] = []

class Accord(BaseModel):
    name: str
    percentage: int  # 0-100
    color: Optional[str] = None  # hex color for display

# Rating Models
class UserRating(BaseModel):
    love: int = 0
    like: int = 0
    ok: int = 0
    dislike: int = 0
    hate: int = 0

class WhenToUse(BaseModel):
    winter: int = 0
    spring: int = 0
    summer: int = 0
    autumn: int = 0
    day: int = 0
    night: int = 0

class PerfumeRatings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    perfume_id: str
    user_ratings: UserRating = Field(default_factory=UserRating)
    when_to_use: WhenToUse = Field(default_factory=WhenToUse)
    average_score: float = 0.0
    total_votes: int = 0

class RatingVote(BaseModel):
    rating_type: str  # love, like, ok, dislike, hate
    when_to_use: Optional[List[str]] = None  # winter, spring, summer, autumn, day, night

# Perfume Models
class PerfumeBase(BaseModel):
    name: str
    brand: str
    description: str
    price: float
    original_price: Optional[float] = None
    volume_ml: int
    gender: str  # masculine, feminine, unisex
    olfactory_family: str  # woody, floral, oriental, fresh, etc.
    pyramid: OlfactoryPyramid
    accords: List[Accord] = []
    images: List[str] = []
    stock: int = 0
    is_featured: bool = False
    is_promotion: bool = False
    launch_year: Optional[int] = None

class PerfumeCreate(PerfumeBase):
    pass

class Perfume(PerfumeBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Lead Models
class LeadBase(BaseModel):
    email: Optional[str] = None
    phone: Optional[str] = None
    name: Optional[str] = None
    source: str = "website"  # website, whatsapp, campaign
    fingerprint: Optional[str] = None

class LeadCreate(LeadBase):
    pass

class Lead(LeadBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    last_activity: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    visits: int = 1
    products_viewed: List[str] = []
    cart_items: List[str] = []
    subscribed_newsletter: bool = False

# Cart Models
class CartItem(BaseModel):
    perfume_id: str
    quantity: int
    price: float

class CartBase(BaseModel):
    items: List[CartItem] = []

class Cart(CartBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    lead_id: Optional[str] = None
    user_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    total: float = 0.0

# User/Customer Models
class UserBase(BaseModel):
    email: EmailStr
    name: str
    phone: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(UserBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    is_active: bool = True
    loyalty_points: int = 0

# Admin Models
class AdminBase(BaseModel):
    email: EmailStr
    name: str
    role: str = "admin"  # admin, super_admin

class AdminCreate(AdminBase):
    password: str

class AdminLogin(BaseModel):
    email: EmailStr
    password: str

class Admin(AdminBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Promotion Models
class PromotionBase(BaseModel):
    name: str
    description: str
    discount_percentage: float
    start_date: datetime
    end_date: datetime
    perfume_ids: List[str] = []  # Empty = all products
    is_active: bool = True
    banner_image: Optional[str] = None

class PromotionCreate(PromotionBase):
    pass

class Promotion(PromotionBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Order Models
class OrderItem(BaseModel):
    perfume_id: str
    perfume_name: str
    quantity: int
    unit_price: float
    total_price: float

class OrderBase(BaseModel):
    items: List[OrderItem]
    subtotal: float
    discount: float = 0.0
    total: float
    shipping_address: Dict[str, str]
    payment_method: str = "pending"
    status: str = "pending"  # pending, paid, shipped, delivered, cancelled

class OrderCreate(OrderBase):
    user_id: str

class Order(OrderBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Settings Model
class Settings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = "global_settings"
    whatsapp_number: str = "5563991338936"
    store_name: str = "Imports Every Time"
    store_email: str = "contato@importseverytime.com"
    currency: str = "BRL"
    waha_webhook_url: Optional[str] = None

# Chat Models
class ChatMessage(BaseModel):
    role: str  # user, assistant
    content: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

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

def create_token(data: dict) -> str:
    return jwt.encode(data, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(credentials.credentials)
    return payload

async def get_current_admin(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(credentials.credentials)
    if payload.get("type") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return payload

# ==================== PUBLIC ROUTES ====================

@api_router.get("/")
async def root():
    return {"message": "Luxury Perfumes API", "version": "1.0.0"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# Settings (Public - Read Only)
@api_router.get("/settings", response_model=Settings)
async def get_settings():
    settings = await db.settings.find_one({"id": "global_settings"}, {"_id": 0})
    if not settings:
        default_settings = Settings()
        await db.settings.insert_one(default_settings.model_dump())
        return default_settings
    return Settings(**settings)

# ==================== PERFUME ROUTES ====================

@api_router.get("/perfumes", response_model=List[Perfume])
async def get_perfumes(
    gender: Optional[str] = None,
    olfactory_family: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    is_featured: Optional[bool] = None,
    is_promotion: Optional[bool] = None,
    search: Optional[str] = None,
    limit: int = Query(default=50, le=100),
    skip: int = 0
):
    query = {}
    if gender:
        query["gender"] = gender
    if olfactory_family:
        query["olfactory_family"] = olfactory_family
    if min_price is not None:
        query["price"] = {"$gte": min_price}
    if max_price is not None:
        query.setdefault("price", {})["$lte"] = max_price
    if is_featured is not None:
        query["is_featured"] = is_featured
    if is_promotion is not None:
        query["is_promotion"] = is_promotion
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"brand": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}}
        ]
    
    perfumes = await db.perfumes.find(query, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
    return [Perfume(**p) for p in perfumes]

@api_router.get("/perfumes/{perfume_id}", response_model=Perfume)
async def get_perfume(perfume_id: str):
    perfume = await db.perfumes.find_one({"id": perfume_id}, {"_id": 0})
    if not perfume:
        raise HTTPException(status_code=404, detail="Perfume not found")
    return Perfume(**perfume)

# ==================== RATING ROUTES ====================

@api_router.get("/perfumes/{perfume_id}/ratings", response_model=PerfumeRatings)
async def get_perfume_ratings(perfume_id: str):
    ratings = await db.ratings.find_one({"perfume_id": perfume_id}, {"_id": 0})
    if not ratings:
        # Return default ratings if none exist
        return PerfumeRatings(perfume_id=perfume_id)
    return PerfumeRatings(**ratings)

@api_router.post("/perfumes/{perfume_id}/ratings")
async def vote_perfume(perfume_id: str, vote: RatingVote, lead_id: Optional[str] = None):
    # Get or create ratings document
    ratings = await db.ratings.find_one({"perfume_id": perfume_id})
    
    if not ratings:
        ratings = {
            "perfume_id": perfume_id,
            "user_ratings": {"love": 0, "like": 0, "ok": 0, "dislike": 0, "hate": 0},
            "when_to_use": {"winter": 0, "spring": 0, "summer": 0, "autumn": 0, "day": 0, "night": 0},
            "average_score": 0.0,
            "total_votes": 0
        }
    
    # Update rating
    rating_key = f"user_ratings.{vote.rating_type}"
    await db.ratings.update_one(
        {"perfume_id": perfume_id},
        {
            "$inc": {rating_key: 1, "total_votes": 1},
        },
        upsert=True
    )
    
    # Update when to use if provided
    if vote.when_to_use:
        for when in vote.when_to_use:
            await db.ratings.update_one(
                {"perfume_id": perfume_id},
                {"$inc": {f"when_to_use.{when}": 1}}
            )
    
    # Calculate average score
    updated = await db.ratings.find_one({"perfume_id": perfume_id}, {"_id": 0})
    if updated:
        ur = updated.get("user_ratings", {})
        total = ur.get("love", 0) + ur.get("like", 0) + ur.get("ok", 0) + ur.get("dislike", 0) + ur.get("hate", 0)
        if total > 0:
            score = (ur.get("love", 0) * 5 + ur.get("like", 0) * 4 + ur.get("ok", 0) * 3 + 
                    ur.get("dislike", 0) * 2 + ur.get("hate", 0) * 1) / total
            await db.ratings.update_one(
                {"perfume_id": perfume_id},
                {"$set": {"average_score": round(score, 2)}}
            )
    
    # Track vote if lead_id provided
    if lead_id:
        await db.rating_votes.insert_one({
            "lead_id": lead_id,
            "perfume_id": perfume_id,
            "vote": vote.model_dump(),
            "timestamp": datetime.now(timezone.utc).isoformat()
        })
    
    return {"status": "voted", "perfume_id": perfume_id}

# ==================== LEAD ROUTES ====================

@api_router.post("/leads", response_model=Lead)
async def create_or_update_lead(lead_data: LeadCreate):
    # Check if lead exists by fingerprint or email
    existing = None
    if lead_data.fingerprint:
        existing = await db.leads.find_one({"fingerprint": lead_data.fingerprint}, {"_id": 0})
    if not existing and lead_data.email:
        existing = await db.leads.find_one({"email": lead_data.email}, {"_id": 0})
    
    if existing:
        # Update existing lead
        update_data = {
            "last_activity": datetime.now(timezone.utc).isoformat(),
            "visits": existing.get("visits", 0) + 1
        }
        if lead_data.email:
            update_data["email"] = lead_data.email
        if lead_data.name:
            update_data["name"] = lead_data.name
        if lead_data.phone:
            update_data["phone"] = lead_data.phone
            
        await db.leads.update_one(
            {"id": existing["id"]},
            {"$set": update_data}
        )
        updated = await db.leads.find_one({"id": existing["id"]}, {"_id": 0})
        return Lead(**updated)
    
    # Create new lead
    lead = Lead(**lead_data.model_dump())
    doc = lead.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['last_activity'] = doc['last_activity'].isoformat()
    await db.leads.insert_one(doc)
    return lead

@api_router.post("/leads/{lead_id}/view-product")
async def track_product_view(lead_id: str, perfume_id: str):
    await db.leads.update_one(
        {"id": lead_id},
        {"$addToSet": {"products_viewed": perfume_id}, "$set": {"last_activity": datetime.now(timezone.utc).isoformat()}}
    )
    return {"status": "tracked"}

@api_router.post("/leads/{lead_id}/subscribe")
async def subscribe_newsletter(lead_id: str, email: str):
    await db.leads.update_one(
        {"id": lead_id},
        {"$set": {"subscribed_newsletter": True, "email": email, "last_activity": datetime.now(timezone.utc).isoformat()}}
    )
    return {"status": "subscribed"}

# ==================== CART ROUTES ====================

@api_router.post("/cart", response_model=Cart)
async def create_cart(lead_id: Optional[str] = None, user_id: Optional[str] = None):
    cart = Cart(lead_id=lead_id, user_id=user_id)
    doc = cart.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    await db.carts.insert_one(doc)
    return cart

@api_router.get("/cart/{cart_id}", response_model=Cart)
async def get_cart(cart_id: str):
    cart = await db.carts.find_one({"id": cart_id}, {"_id": 0})
    if not cart:
        raise HTTPException(status_code=404, detail="Cart not found")
    return Cart(**cart)

@api_router.post("/cart/{cart_id}/items")
async def add_to_cart(cart_id: str, item: CartItem):
    cart = await db.carts.find_one({"id": cart_id}, {"_id": 0})
    if not cart:
        raise HTTPException(status_code=404, detail="Cart not found")
    
    # Check if item already in cart
    items = cart.get("items", [])
    item_exists = False
    for i, existing_item in enumerate(items):
        if existing_item["perfume_id"] == item.perfume_id:
            items[i]["quantity"] += item.quantity
            item_exists = True
            break
    
    if not item_exists:
        items.append(item.model_dump())
    
    # Calculate total
    total = sum(i["price"] * i["quantity"] for i in items)
    
    await db.carts.update_one(
        {"id": cart_id},
        {"$set": {"items": items, "total": total, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    updated_cart = await db.carts.find_one({"id": cart_id}, {"_id": 0})
    return Cart(**updated_cart)

@api_router.delete("/cart/{cart_id}/items/{perfume_id}")
async def remove_from_cart(cart_id: str, perfume_id: str):
    cart = await db.carts.find_one({"id": cart_id}, {"_id": 0})
    if not cart:
        raise HTTPException(status_code=404, detail="Cart not found")
    
    items = [i for i in cart.get("items", []) if i["perfume_id"] != perfume_id]
    total = sum(i["price"] * i["quantity"] for i in items)
    
    await db.carts.update_one(
        {"id": cart_id},
        {"$set": {"items": items, "total": total, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"status": "removed"}

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register", response_model=dict)
async def register_user(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(**user_data.model_dump(exclude={"password"}))
    doc = user.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['password_hash'] = hash_password(user_data.password)
    await db.users.insert_one(doc)
    
    token = create_token({"user_id": user.id, "email": user.email, "type": "user"})
    return {"token": token, "user": user.model_dump()}

@api_router.post("/auth/login", response_model=dict)
async def login_user(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token({"user_id": user["id"], "email": user["email"], "type": "user"})
    user_data = {k: v for k, v in user.items() if k != "password_hash"}
    return {"token": token, "user": user_data}

@api_router.get("/auth/me")
async def get_current_user_info(current_user: dict = Depends(get_current_user)):
    user = await db.users.find_one({"id": current_user["user_id"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

# ==================== ADMIN AUTH ROUTES ====================

@api_router.post("/admin/auth/login", response_model=dict)
async def admin_login(credentials: AdminLogin):
    admin = await db.admins.find_one({"email": credentials.email}, {"_id": 0})
    if not admin or not verify_password(credentials.password, admin.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token({"admin_id": admin["id"], "email": admin["email"], "type": "admin", "role": admin["role"]})
    admin_data = {k: v for k, v in admin.items() if k != "password_hash"}
    return {"token": token, "admin": admin_data}

@api_router.post("/admin/auth/setup", response_model=dict)
async def setup_first_admin(admin_data: AdminCreate):
    # Check if any admin exists
    existing = await db.admins.find_one({})
    if existing:
        raise HTTPException(status_code=400, detail="Admin already exists. Use login.")
    
    admin_dict = admin_data.model_dump(exclude={"password"})
    admin_dict["role"] = "super_admin"  # Override role for first admin
    admin = Admin(**admin_dict)
    doc = admin.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['password_hash'] = hash_password(admin_data.password)
    await db.admins.insert_one(doc)
    
    token = create_token({"admin_id": admin.id, "email": admin.email, "type": "admin", "role": "super_admin"})
    return {"token": token, "admin": admin.model_dump()}

# ==================== ADMIN PROTECTED ROUTES ====================

# Perfume Management
@api_router.post("/admin/perfumes", response_model=Perfume)
async def create_perfume(perfume_data: PerfumeCreate, admin: dict = Depends(get_current_admin)):
    perfume = Perfume(**perfume_data.model_dump())
    doc = perfume.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    await db.perfumes.insert_one(doc)
    return perfume

@api_router.put("/admin/perfumes/{perfume_id}", response_model=Perfume)
async def update_perfume(perfume_id: str, perfume_data: PerfumeCreate, admin: dict = Depends(get_current_admin)):
    existing = await db.perfumes.find_one({"id": perfume_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Perfume not found")
    
    update_data = perfume_data.model_dump()
    update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
    await db.perfumes.update_one({"id": perfume_id}, {"$set": update_data})
    
    updated = await db.perfumes.find_one({"id": perfume_id}, {"_id": 0})
    return Perfume(**updated)

@api_router.delete("/admin/perfumes/{perfume_id}")
async def delete_perfume(perfume_id: str, admin: dict = Depends(get_current_admin)):
    result = await db.perfumes.delete_one({"id": perfume_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Perfume not found")
    return {"status": "deleted"}

# Lead Management
@api_router.get("/admin/leads", response_model=List[Lead])
async def get_all_leads(
    limit: int = Query(default=50, le=100),
    skip: int = 0,
    admin: dict = Depends(get_current_admin)
):
    leads = await db.leads.find({}, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
    return [Lead(**l) for l in leads]

@api_router.get("/admin/leads/stats")
async def get_lead_stats(admin: dict = Depends(get_current_admin)):
    total = await db.leads.count_documents({})
    subscribed = await db.leads.count_documents({"subscribed_newsletter": True})
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    today_leads = await db.leads.count_documents({"created_at": {"$gte": today.isoformat()}})
    return {
        "total_leads": total,
        "subscribed": subscribed,
        "today_leads": today_leads
    }

# Promotion Management
@api_router.post("/admin/promotions", response_model=Promotion)
async def create_promotion(promo_data: PromotionCreate, admin: dict = Depends(get_current_admin)):
    promo = Promotion(**promo_data.model_dump())
    doc = promo.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['start_date'] = doc['start_date'].isoformat()
    doc['end_date'] = doc['end_date'].isoformat()
    await db.promotions.insert_one(doc)
    return promo

@api_router.get("/admin/promotions", response_model=List[Promotion])
async def get_promotions(admin: dict = Depends(get_current_admin)):
    promos = await db.promotions.find({}, {"_id": 0}).to_list(100)
    return [Promotion(**p) for p in promos]

@api_router.get("/promotions/active", response_model=List[Promotion])
async def get_active_promotions():
    now = datetime.now(timezone.utc).isoformat()
    promos = await db.promotions.find({
        "is_active": True,
        "start_date": {"$lte": now},
        "end_date": {"$gte": now}
    }, {"_id": 0}).to_list(100)
    return [Promotion(**p) for p in promos]

@api_router.put("/admin/promotions/{promo_id}", response_model=Promotion)
async def update_promotion(promo_id: str, promo_data: PromotionCreate, admin: dict = Depends(get_current_admin)):
    update_data = promo_data.model_dump()
    update_data['start_date'] = update_data['start_date'].isoformat()
    update_data['end_date'] = update_data['end_date'].isoformat()
    await db.promotions.update_one({"id": promo_id}, {"$set": update_data})
    updated = await db.promotions.find_one({"id": promo_id}, {"_id": 0})
    if not updated:
        raise HTTPException(status_code=404, detail="Promotion not found")
    return Promotion(**updated)

@api_router.delete("/admin/promotions/{promo_id}")
async def delete_promotion(promo_id: str, admin: dict = Depends(get_current_admin)):
    result = await db.promotions.delete_one({"id": promo_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Promotion not found")
    return {"status": "deleted"}

# Order Management
@api_router.get("/admin/orders", response_model=List[Order])
async def get_all_orders(
    status: Optional[str] = None,
    limit: int = Query(default=50, le=100),
    skip: int = 0,
    admin: dict = Depends(get_current_admin)
):
    query = {}
    if status:
        query["status"] = status
    orders = await db.orders.find(query, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
    return [Order(**o) for o in orders]

@api_router.put("/admin/orders/{order_id}/status")
async def update_order_status(order_id: str, status: str, admin: dict = Depends(get_current_admin)):
    valid_statuses = ["pending", "paid", "shipped", "delivered", "cancelled"]
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")
    
    await db.orders.update_one(
        {"id": order_id},
        {"$set": {"status": status, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"status": "updated"}

# Settings Management
@api_router.put("/admin/settings", response_model=Settings)
async def update_settings(settings_data: Settings, admin: dict = Depends(get_current_admin)):
    await db.settings.update_one(
        {"id": "global_settings"},
        {"$set": settings_data.model_dump()},
        upsert=True
    )
    return settings_data

# Dashboard Stats
@api_router.get("/admin/dashboard/stats")
async def get_dashboard_stats(admin: dict = Depends(get_current_admin)):
    total_perfumes = await db.perfumes.count_documents({})
    total_leads = await db.leads.count_documents({})
    total_orders = await db.orders.count_documents({})
    pending_orders = await db.orders.count_documents({"status": "pending"})
    low_stock = await db.perfumes.count_documents({"stock": {"$lt": 5}})
    
    # Revenue calculation
    pipeline = [
        {"$match": {"status": {"$in": ["paid", "shipped", "delivered"]}}},
        {"$group": {"_id": None, "total": {"$sum": "$total"}}}
    ]
    revenue_result = await db.orders.aggregate(pipeline).to_list(1)
    total_revenue = revenue_result[0]["total"] if revenue_result else 0
    
    return {
        "total_perfumes": total_perfumes,
        "total_leads": total_leads,
        "total_orders": total_orders,
        "pending_orders": pending_orders,
        "low_stock_products": low_stock,
        "total_revenue": total_revenue
    }

# ==================== CHATBOT ROUTES ====================

@api_router.post("/chat", response_model=ChatResponse)
async def chat_with_ai(request: ChatRequest):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="AI service not configured")
    
    # Get stock info for context
    perfumes = await db.perfumes.find({}, {"_id": 0, "name": 1, "brand": 1, "price": 1, "stock": 1, "olfactory_family": 1, "gender": 1}).to_list(50)
    stock_info = "\n".join([f"- {p['name']} ({p['brand']}): R${p['price']}, estoque: {p['stock']}, família: {p['olfactory_family']}, gênero: {p['gender']}" for p in perfumes])
    
    # Get settings
    settings = await db.settings.find_one({"id": "global_settings"}, {"_id": 0})
    whatsapp = settings.get("whatsapp_number", "5563991338936") if settings else "5563991338936"
    
    system_message = f"""Você é um especialista em perfumes de luxo da loja Imports Every Time. 
Você ajuda clientes a escolher perfumes baseado em suas preferências.

INFORMAÇÕES DE ESTOQUE ATUAL:
{stock_info}

REGRAS:
1. Seja elegante e sofisticado nas respostas
2. Recomende perfumes baseado nas preferências do cliente
3. Se o cliente quiser comprar ou falar com vendedor, forneça o WhatsApp: {whatsapp}
4. Informe sobre disponibilidade de estoque quando perguntado
5. Use termos de perfumaria: notas de topo, coração, fundo, acordes, sillage, longevidade
6. Seja conciso mas informativo
7. Se não souber algo específico sobre um perfume, seja honesto

Responda sempre em português brasileiro."""

    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=request.session_id,
            system_message=system_message
        ).with_model("gemini", "gemini-3-flash-preview")
        
        user_message = UserMessage(text=request.message)
        response = await chat.send_message(user_message)
        
        # Store chat history
        await db.chat_history.insert_one({
            "session_id": request.session_id,
            "lead_id": request.lead_id,
            "user_message": request.message,
            "assistant_response": response,
            "timestamp": datetime.now(timezone.utc).isoformat()
        })
        
        return ChatResponse(response=response, session_id=request.session_id)
    except Exception as e:
        logger.error(f"Chat error: {str(e)}")
        raise HTTPException(status_code=500, detail="Error processing chat request")

# ==================== WEBHOOK ROUTES ====================

@api_router.post("/webhook/waha")
async def waha_webhook(payload: Dict[str, Any]):
    """Webhook endpoint for WAHA WhatsApp integration"""
    logger.info(f"Received WAHA webhook: {payload}")
    # Process incoming WhatsApp messages
    # This can be extended to integrate with n8n workflows
    return {"status": "received"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
