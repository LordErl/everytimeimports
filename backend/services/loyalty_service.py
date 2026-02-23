from typing import Optional, Dict, Any
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from models import User, LoyaltyLevel, LoyaltyTransaction, Order
import logging

logger = logging.getLogger(__name__)

# Default loyalty levels configuration
DEFAULT_LOYALTY_LEVELS = [
    {
        "name": "bronze",
        "min_points": 0,
        "discount_percentage": 0,
        "points_multiplier": 1.0,
        "benefits": ["Acesso às promoções"],
        "color": "#CD7F32",
        "icon": "medal"
    },
    {
        "name": "silver",
        "min_points": 500,
        "discount_percentage": 5,
        "points_multiplier": 1.25,
        "benefits": ["5% de desconto em todas as compras", "Frete grátis acima de R$300", "Acesso antecipado a lançamentos"],
        "color": "#C0C0C0",
        "icon": "award"
    },
    {
        "name": "gold",
        "min_points": 2000,
        "discount_percentage": 10,
        "points_multiplier": 1.5,
        "benefits": ["10% de desconto em todas as compras", "Frete grátis", "Amostras exclusivas", "Atendimento prioritário"],
        "color": "#FFD700",
        "icon": "crown"
    },
    {
        "name": "platinum",
        "min_points": 5000,
        "discount_percentage": 15,
        "points_multiplier": 2.0,
        "benefits": ["15% de desconto em todas as compras", "Frete grátis expresso", "Acesso VIP a eventos", "Consultor pessoal", "Presentes exclusivos"],
        "color": "#E5E4E2",
        "icon": "gem"
    }
]


class LoyaltyService:
    """Service for managing the loyalty club"""
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def initialize_levels(self) -> None:
        """Initialize default loyalty levels if not exist"""
        for level_data in DEFAULT_LOYALTY_LEVELS:
            result = await self.db.execute(
                select(LoyaltyLevel).where(LoyaltyLevel.name == level_data["name"])
            )
            existing = result.scalar_one_or_none()
            
            if not existing:
                level = LoyaltyLevel(**level_data)
                self.db.add(level)
        
        await self.db.commit()
    
    async def get_all_levels(self) -> list:
        """Get all loyalty levels"""
        result = await self.db.execute(
            select(LoyaltyLevel).order_by(LoyaltyLevel.min_points)
        )
        return result.scalars().all()
    
    async def get_user_level(self, user: User) -> Optional[LoyaltyLevel]:
        """Get user's current loyalty level based on points"""
        result = await self.db.execute(
            select(LoyaltyLevel)
            .where(LoyaltyLevel.min_points <= user.loyalty_points)
            .order_by(LoyaltyLevel.min_points.desc())
        )
        return result.scalars().first()
    
    async def get_next_level(self, user: User) -> Optional[Dict[str, Any]]:
        """Get next loyalty level and points needed"""
        result = await self.db.execute(
            select(LoyaltyLevel)
            .where(LoyaltyLevel.min_points > user.loyalty_points)
            .order_by(LoyaltyLevel.min_points)
        )
        next_level = result.scalars().first()
        
        if next_level:
            return {
                "level": next_level,
                "points_needed": next_level.min_points - user.loyalty_points
            }
        return None
    
    async def calculate_points_for_purchase(
        self,
        user: User,
        amount: float,
        points_per_real: int = 1
    ) -> int:
        """Calculate points earned for a purchase"""
        current_level = await self.get_user_level(user)
        multiplier = current_level.points_multiplier if current_level else 1.0
        
        base_points = int(amount * points_per_real)
        return int(base_points * multiplier)
    
    async def add_points(
        self,
        user_id: str,
        points: int,
        order_id: Optional[str] = None,
        description: str = "Pontos por compra"
    ) -> User:
        """Add points to user's account"""
        result = await self.db.execute(
            select(User).where(User.id == user_id)
        )
        user = result.scalar_one_or_none()
        
        if not user:
            raise ValueError("User not found")
        
        # Add points
        user.loyalty_points += points
        
        # Create transaction record
        transaction = LoyaltyTransaction(
            user_id=user_id,
            order_id=order_id,
            points=points,
            type="earn",
            description=description
        )
        self.db.add(transaction)
        
        # Update user level
        new_level = await self.get_user_level(user)
        if new_level and user.loyalty_level != new_level.name:
            user.loyalty_level = new_level.name
        
        await self.db.commit()
        await self.db.refresh(user)
        
        return user
    
    async def use_points(
        self,
        user_id: str,
        points: int,
        order_id: Optional[str] = None,
        description: str = "Pontos utilizados"
    ) -> User:
        """Use/redeem points from user's account"""
        result = await self.db.execute(
            select(User).where(User.id == user_id)
        )
        user = result.scalar_one_or_none()
        
        if not user:
            raise ValueError("User not found")
        
        if user.loyalty_points < points:
            raise ValueError("Insufficient points")
        
        # Subtract points
        user.loyalty_points -= points
        
        # Create transaction record
        transaction = LoyaltyTransaction(
            user_id=user_id,
            order_id=order_id,
            points=-points,
            type="redeem",
            description=description
        )
        self.db.add(transaction)
        
        # Update user level (might downgrade)
        new_level = await self.get_user_level(user)
        if new_level and user.loyalty_level != new_level.name:
            user.loyalty_level = new_level.name
        
        await self.db.commit()
        await self.db.refresh(user)
        
        return user
    
    async def calculate_discount(
        self,
        user: User,
        subtotal: float
    ) -> Dict[str, Any]:
        """Calculate loyalty discount for an order"""
        current_level = await self.get_user_level(user)
        
        if not current_level or current_level.discount_percentage == 0:
            return {
                "discount_percentage": 0,
                "discount_amount": 0,
                "level_name": current_level.name if current_level else "bronze"
            }
        
        discount_amount = subtotal * (current_level.discount_percentage / 100)
        
        return {
            "discount_percentage": current_level.discount_percentage,
            "discount_amount": round(discount_amount, 2),
            "level_name": current_level.name
        }
    
    async def get_user_transactions(
        self,
        user_id: str,
        limit: int = 50
    ) -> list:
        """Get user's points transaction history"""
        result = await self.db.execute(
            select(LoyaltyTransaction)
            .where(LoyaltyTransaction.user_id == user_id)
            .order_by(LoyaltyTransaction.created_at.desc())
            .limit(limit)
        )
        return result.scalars().all()
    
    async def get_user_loyalty_summary(self, user: User) -> Dict[str, Any]:
        """Get complete loyalty summary for a user"""
        current_level = await self.get_user_level(user)
        next_level_info = await self.get_next_level(user)
        all_levels = await self.get_all_levels()
        
        return {
            "current_points": user.loyalty_points,
            "current_level": {
                "name": current_level.name if current_level else "bronze",
                "discount_percentage": current_level.discount_percentage if current_level else 0,
                "benefits": current_level.benefits if current_level else [],
                "color": current_level.color if current_level else "#CD7F32",
                "icon": current_level.icon if current_level else "medal"
            },
            "next_level": {
                "name": next_level_info["level"].name,
                "points_needed": next_level_info["points_needed"],
                "discount_percentage": next_level_info["level"].discount_percentage,
                "benefits": next_level_info["level"].benefits
            } if next_level_info else None,
            "total_spent": user.total_spent,
            "all_levels": [
                {
                    "name": level.name,
                    "min_points": level.min_points,
                    "discount_percentage": level.discount_percentage,
                    "benefits": level.benefits,
                    "color": level.color,
                    "icon": level.icon,
                    "is_current": level.name == (current_level.name if current_level else "bronze")
                }
                for level in all_levels
            ]
        }
