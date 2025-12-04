from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, extract, desc
from ..database import get_db
from ..models import Order, Region
from .auth import get_current_admin

router = APIRouter(
    prefix="/analytics",
    tags=["analytics"]
)

@router.get("/summary")
def get_summary(db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    total_orders = db.query(Order).count()
    
    # Calculate totals in USD
    # We sum up the components normalized by price_multiplier
    stats = db.query(
        func.sum(Order.total / Region.price_multiplier).label('revenue'),
        func.sum(Order.subtotal / Region.price_multiplier).label('subtotal'),
        func.sum(Order.vat_amount / Region.price_multiplier).label('vat'),
        func.sum(Order.discount_amount / Region.price_multiplier).label('discount')
    ).join(Region, Order.region_code == Region.code).first()

    total_revenue = stats.revenue or 0
    total_subtotal = stats.subtotal or 0
    total_vat = stats.vat or 0
    total_discount = stats.discount or 0
        
    # Average order value (in USD)
    avg_order_value = total_revenue / total_orders if total_orders > 0 else 0
    
    return {
        "total_orders": total_orders,
        "total_revenue": total_revenue,
        "total_subtotal": total_subtotal,
        "total_vat": total_vat,
        "total_discount": total_discount,
        "avg_order_value": avg_order_value
    }

@router.get("/sales-by-region")
def get_sales_by_region(
    period: str = Query("all", enum=["all", "2024", "2025"]),
    db: Session = Depends(get_db), 
    admin=Depends(get_current_admin)
):
    query = db.query(
        Order.region_code, 
        func.count(Order.id), 
        func.sum(Order.total / Region.price_multiplier),
        func.sum(Order.subtotal / Region.price_multiplier),
        func.sum(Order.vat_amount / Region.price_multiplier),
        func.sum(Order.discount_amount / Region.price_multiplier)
    ).join(Region, Order.region_code == Region.code)
    
    if period != "all":
        try:
            year = int(period)
            query = query.filter(extract('year', Order.created_at) == year)
        except ValueError:
            pass
            
    results = query.group_by(Order.region_code).all()
    
    return [{
        "region": r[0], 
        "orders": r[1], 
        "revenue": r[2] or 0,
        "subtotal": r[3] or 0,
        "vat": r[4] or 0,
        "discount": r[5] or 0
    } for r in results]

@router.get("/sales-by-month")
def get_sales_by_month(
    region: str = Query("all"),
    year: int = Query(2025),
    db: Session = Depends(get_db), 
    admin=Depends(get_current_admin)
):
    query = db.query(
        extract('month', Order.created_at).label('month'),
        func.count(Order.id),
        func.sum(Order.total / Region.price_multiplier),
        func.sum(Order.subtotal / Region.price_multiplier),
        func.sum(Order.vat_amount / Region.price_multiplier),
        func.sum(Order.discount_amount / Region.price_multiplier)
    ).join(Region, Order.region_code == Region.code)
    
    query = query.filter(extract('year', Order.created_at) == year)
    
    if region != "all":
        query = query.filter(Order.region_code == region)
        
    results = query.group_by(extract('month', Order.created_at)).order_by('month').all()
    
    # Map month numbers to names
    month_names = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    
    data = []
    # Ensure all months are represented if needed, or just return existing
    # Let's return what we have, frontend can fill gaps if needed, but better to be sparse
    for r in results:
        month_idx = int(r[0])
        data.append({
            "month": month_names[month_idx],
            "orders": r[1],
            "revenue": r[2] or 0,
            "subtotal": r[3] or 0,
            "vat": r[4] or 0,
            "discount": r[5] or 0
        })
        
    return data
