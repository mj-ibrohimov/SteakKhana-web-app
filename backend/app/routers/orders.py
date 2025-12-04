from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from ..models import Order, OrderItem
from ..schemas import OrderCreate, OrderOut
from .auth import get_current_user
from ..services.pricing_service import PricingService
from ..services.user_service import get_or_create_user

router = APIRouter(
    prefix="/orders",
    tags=["orders"]
)

from .auth import get_current_user_optional

from datetime import datetime
from ..models import PromoCode

@router.post("/validate-promo")
def validate_promo(code: str = None, promo_code: str = None, db: Session = Depends(get_db)):
    # Handle both query param 'code' and body field 'promo_code' (from some clients)
    # Actually, to handle body correctly in FastAPI without a Pydantic model, we'd need Body()
    # But let's just check if 'code' query param is present.
    # If the frontend sends JSON body { "promo_code": "XYZ" }, FastAPI won't map it to 'code' param automatically.
    # Let's simplify: expect 'code' as query param as defined in API.
    
    actual_code = code
    if not actual_code:
         raise HTTPException(status_code=422, detail="Promo code is required")

    # Case insensitive check
    from sqlalchemy import func
    promo = db.query(PromoCode).filter(func.upper(PromoCode.code) == code.upper(), PromoCode.is_active == True).first()
    
    if not promo:
        raise HTTPException(status_code=404, detail="Invalid promo code")
    
    if promo.expiration_date and promo.expiration_date < datetime.now():
        raise HTTPException(status_code=400, detail="Promo code expired")
        
    return {"code": promo.code, "discount_percent": promo.discount_percent}

@router.post("/", response_model=OrderOut)
def place_order(order_in: OrderCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user_optional)):
    # Logic to handle guest orders or link to user by email
    # The email entered during checkout determines which user the order belongs to.
    # We ignore current_user for assignment if the email differs.
    
    user = get_or_create_user(db, order_in.email, order_in.full_name, order_in.phone)
    user_id = user.id if user else None
            
    # 3. Create new order
    pricing_service = PricingService(db)
    
    # Convert schema items to list of dicts for service
    items_data = [{"product_id": item.product_id, "quantity": item.quantity, "modifiers": item.modifiers} for item in order_in.items]
    
    # Use the correct address for delivery fee calculation
    # If pickup, address is the venue name, but delivery_needed should be False
    is_delivery = (order_in.delivery_option == 'delivery')
    
    try:
        calc_result = pricing_service.calculate_order(
            items=items_data, 
            region_code=order_in.region_code, 
            promo_code_str=order_in.promo_code,
            delivery_needed=is_delivery
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    new_order = Order(
        user_id=user_id,
        guest_email=order_in.email,
        guest_name=order_in.full_name,
        guest_phone=order_in.phone,
        guest_address=order_in.address,
        region_code=order_in.region_code,
        
        subtotal=calc_result['subtotal'],
        vat_amount=calc_result['vat_amount'],
        discount_amount=calc_result['discount_amount'],
        delivery_fee=calc_result['delivery_fee'],
        total=calc_result['total'],
        
        delivery_option=order_in.delivery_option,
        order_date=order_in.order_date,
        time_slot=order_in.time_slot,
        notes=order_in.notes,
        promo_code=order_in.promo_code,
        
        status="CONFIRMED"
    )
    db.add(new_order)
    db.commit()
    db.refresh(new_order)

    # Add items
    for item_data in calc_result['items']:
        new_item = OrderItem(
            order_id=new_order.id,
            product_id=item_data['product_id'],
            quantity=item_data['quantity'],
            unit_price=item_data['unit_price'],
            modifiers=item_data['modifiers']
        )
        db.add(new_item)
    
    db.commit()
    db.refresh(new_order)
    return new_order

@router.get("/", response_model=List[OrderOut])
def get_my_orders(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    # Ensure orders are fetched for the logged-in user (by ID or Email)
    return db.query(Order).filter(
        (Order.user_id == current_user.id) | 
        (Order.guest_email == current_user.email)
    ).order_by(Order.created_at.desc()).all()

@router.get("/{id}", response_model=OrderOut)
def get_order(id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    order = db.query(Order).filter(Order.id == id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.user_id != current_user.id and current_user.role != "ADMIN":
         raise HTTPException(status_code=403, detail="Not authorized")
    return order

