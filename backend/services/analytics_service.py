"""
Analytics Service - Advanced analytics and metrics
"""
import logging
from datetime import datetime, timedelta, timezone
from typing import Dict, Any, List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_, case, distinct
from sqlalchemy.sql import text

from models import (
    Order, User, Lead, Perfume, Cart,
    Payment, Coupon, CouponUsage, LoyaltyTransaction,
    AbandonedCartNotification
)

logger = logging.getLogger(__name__)


class AnalyticsService:
    """Advanced analytics service"""
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    def _get_date_range(self, period: str) -> tuple:
        """Get start and end date for a period"""
        now = datetime.now(timezone.utc)
        
        if period == "today":
            start = now.replace(hour=0, minute=0, second=0, microsecond=0)
            end = now
        elif period == "yesterday":
            start = (now - timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
            end = now.replace(hour=0, minute=0, second=0, microsecond=0)
        elif period == "week":
            start = now - timedelta(days=7)
            end = now
        elif period == "month":
            start = now - timedelta(days=30)
            end = now
        elif period == "quarter":
            start = now - timedelta(days=90)
            end = now
        elif period == "year":
            start = now - timedelta(days=365)
            end = now
        else:
            start = now - timedelta(days=30)
            end = now
        
        return start, end
    
    async def get_sales_overview(self, period: str = "month") -> Dict[str, Any]:
        """Get sales overview metrics"""
        start, end = self._get_date_range(period)
        prev_start = start - (end - start)
        
        # Current period metrics
        current_result = await self.db.execute(
            select(
                func.count(Order.id).label("total_orders"),
                func.sum(Order.total).label("total_revenue"),
                func.avg(Order.total).label("avg_order_value")
            ).where(
                and_(
                    Order.created_at >= start,
                    Order.created_at <= end,
                    Order.status.in_(["paid", "processing", "shipped", "delivered"])
                )
            )
        )
        current = current_result.fetchone()
        
        # Previous period metrics for comparison
        prev_result = await self.db.execute(
            select(
                func.count(Order.id).label("total_orders"),
                func.sum(Order.total).label("total_revenue")
            ).where(
                and_(
                    Order.created_at >= prev_start,
                    Order.created_at < start,
                    Order.status.in_(["paid", "processing", "shipped", "delivered"])
                )
            )
        )
        prev = prev_result.fetchone()
        
        # Calculate growth
        revenue_growth = 0
        orders_growth = 0
        if prev.total_revenue and prev.total_revenue > 0:
            revenue_growth = ((current.total_revenue or 0) - prev.total_revenue) / prev.total_revenue * 100
        if prev.total_orders and prev.total_orders > 0:
            orders_growth = ((current.total_orders or 0) - prev.total_orders) / prev.total_orders * 100
        
        return {
            "period": period,
            "total_orders": current.total_orders or 0,
            "total_revenue": float(current.total_revenue or 0),
            "avg_order_value": float(current.avg_order_value or 0),
            "revenue_growth": round(revenue_growth, 1),
            "orders_growth": round(orders_growth, 1)
        }
    
    async def get_sales_by_day(self, period: str = "month") -> List[Dict[str, Any]]:
        """Get daily sales data for charts"""
        start, end = self._get_date_range(period)
        
        result = await self.db.execute(
            select(
                func.date(Order.created_at).label("date"),
                func.count(Order.id).label("orders"),
                func.sum(Order.total).label("revenue")
            ).where(
                and_(
                    Order.created_at >= start,
                    Order.created_at <= end,
                    Order.status.in_(["paid", "processing", "shipped", "delivered"])
                )
            ).group_by(func.date(Order.created_at)).order_by(func.date(Order.created_at))
        )
        
        return [
            {
                "date": str(row.date),
                "orders": row.orders,
                "revenue": float(row.revenue or 0)
            }
            for row in result.fetchall()
        ]
    
    async def get_top_products(self, period: str = "month", limit: int = 10) -> List[Dict[str, Any]]:
        """Get top selling products"""
        start, end = self._get_date_range(period)
        
        # Get orders with items
        result = await self.db.execute(
            select(Order).where(
                and_(
                    Order.created_at >= start,
                    Order.created_at <= end,
                    Order.status.in_(["paid", "processing", "shipped", "delivered"])
                )
            )
        )
        orders = result.scalars().all()
        
        # Aggregate by product
        product_sales = {}
        for order in orders:
            if order.items:
                for item in order.items:
                    pid = item.get("perfume_id")
                    if pid:
                        if pid not in product_sales:
                            product_sales[pid] = {
                                "id": pid,
                                "name": item.get("perfume_name", "Unknown"),
                                "quantity": 0,
                                "revenue": 0
                            }
                        product_sales[pid]["quantity"] += item.get("quantity", 0)
                        product_sales[pid]["revenue"] += item.get("total_price", 0)
        
        # Sort by revenue and limit
        sorted_products = sorted(product_sales.values(), key=lambda x: x["revenue"], reverse=True)[:limit]
        return sorted_products
    
    async def get_customer_metrics(self, period: str = "month") -> Dict[str, Any]:
        """Get customer acquisition and retention metrics"""
        start, end = self._get_date_range(period)
        
        # New customers
        new_users = await self.db.scalar(
            select(func.count(User.id)).where(
                and_(User.created_at >= start, User.created_at <= end)
            )
        )
        
        # New leads
        new_leads = await self.db.scalar(
            select(func.count(Lead.id)).where(
                and_(Lead.created_at >= start, Lead.created_at <= end)
            )
        )
        
        # Returning customers (users with more than 1 order)
        returning_result = await self.db.execute(
            select(func.count(distinct(Order.user_id))).where(
                and_(
                    Order.created_at >= start,
                    Order.created_at <= end,
                    Order.user_id.isnot(None)
                )
            )
        )
        unique_customers = returning_result.scalar() or 0
        
        # Total users
        total_users = await self.db.scalar(select(func.count(User.id)))
        total_leads = await self.db.scalar(select(func.count(Lead.id)))
        
        # Conversion rate (orders / leads in period)
        orders_count = await self.db.scalar(
            select(func.count(Order.id)).where(
                and_(Order.created_at >= start, Order.created_at <= end)
            )
        )
        conversion_rate = (orders_count / new_leads * 100) if new_leads > 0 else 0
        
        return {
            "new_customers": new_users or 0,
            "new_leads": new_leads or 0,
            "unique_customers": unique_customers,
            "total_customers": total_users or 0,
            "total_leads": total_leads or 0,
            "conversion_rate": round(conversion_rate, 2)
        }
    
    async def get_marketing_metrics(self, period: str = "month") -> Dict[str, Any]:
        """Get marketing and funnel metrics"""
        start, end = self._get_date_range(period)
        
        # Total carts created
        total_carts = await self.db.scalar(
            select(func.count(Cart.id)).where(
                and_(Cart.created_at >= start, Cart.created_at <= end)
            )
        )
        
        # Carts with items (carts that have items array with length > 0)
        result = await self.db.execute(
            select(Cart).where(
                and_(
                    Cart.created_at >= start,
                    Cart.total > 0
                )
            )
        )
        carts = result.scalars().all()
        carts_with_items = len([c for c in carts if c.items and len(c.items) > 0])
        
        # Completed orders
        completed_orders = await self.db.scalar(
            select(func.count(Order.id)).where(
                and_(
                    Order.created_at >= start,
                    Order.created_at <= end,
                    Order.status.in_(["paid", "processing", "shipped", "delivered"])
                )
            )
        )
        
        # Cart abandonment rate
        abandonment_rate = 0
        if carts_with_items and carts_with_items > 0:
            abandonment_rate = ((carts_with_items - (completed_orders or 0)) / carts_with_items) * 100
        
        # Coupon usage
        coupons_used = await self.db.scalar(
            select(func.count(CouponUsage.id)).where(
                CouponUsage.created_at >= start
            )
        )
        
        # Recovery notifications
        recovery_sent = await self.db.scalar(
            select(func.count(AbandonedCartNotification.id)).where(
                and_(
                    AbandonedCartNotification.created_at >= start,
                    AbandonedCartNotification.status == "sent"
                )
            )
        )
        
        recovery_converted = await self.db.scalar(
            select(func.count(AbandonedCartNotification.id)).where(
                and_(
                    AbandonedCartNotification.created_at >= start,
                    AbandonedCartNotification.status == "converted"
                )
            )
        )
        
        recovery_rate = (recovery_converted / recovery_sent * 100) if recovery_sent and recovery_sent > 0 else 0
        
        return {
            "total_carts": total_carts or 0,
            "carts_with_items": carts_with_items or 0,
            "completed_orders": completed_orders or 0,
            "abandonment_rate": round(abandonment_rate, 1),
            "coupons_used": coupons_used or 0,
            "recovery_sent": recovery_sent or 0,
            "recovery_converted": recovery_converted or 0,
            "recovery_rate": round(recovery_rate, 1)
        }
    
    async def get_loyalty_metrics(self, period: str = "month") -> Dict[str, Any]:
        """Get loyalty program metrics"""
        start, end = self._get_date_range(period)
        
        # Points earned
        points_earned = await self.db.scalar(
            select(func.sum(LoyaltyTransaction.points)).where(
                and_(
                    LoyaltyTransaction.created_at >= start,
                    LoyaltyTransaction.points > 0
                )
            )
        )
        
        # Points redeemed
        points_redeemed = await self.db.scalar(
            select(func.sum(func.abs(LoyaltyTransaction.points))).where(
                and_(
                    LoyaltyTransaction.created_at >= start,
                    LoyaltyTransaction.points < 0
                )
            )
        )
        
        # Users by level
        level_counts = {}
        for level in ["bronze", "silver", "gold", "platinum"]:
            count = await self.db.scalar(
                select(func.count(User.id)).where(User.loyalty_level == level)
            )
            level_counts[level] = count or 0
        
        return {
            "points_earned": int(points_earned or 0),
            "points_redeemed": int(points_redeemed or 0),
            "users_by_level": level_counts
        }
    
    async def get_full_dashboard(self, period: str = "month") -> Dict[str, Any]:
        """Get complete dashboard data"""
        return {
            "period": period,
            "sales": await self.get_sales_overview(period),
            "sales_by_day": await self.get_sales_by_day(period),
            "top_products": await self.get_top_products(period),
            "customers": await self.get_customer_metrics(period),
            "marketing": await self.get_marketing_metrics(period),
            "loyalty": await self.get_loyalty_metrics(period)
        }
