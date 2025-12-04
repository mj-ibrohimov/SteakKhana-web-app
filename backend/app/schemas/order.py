from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime

class OrderItemCreate(BaseModel):
    product_id: int
    quantity: int
    modifiers: Optional[Dict[str, Any]] = None

class OrderCreate(BaseModel):
    region_code: str
    items: List[OrderItemCreate]
    promo_code: Optional[str] = None
    delivery_option: str # "pickup" or "delivery"
    
    # Customer Details
    full_name: str
    phone: str
    email: str
    address: Optional[str] = None
    
    # Order Details
    order_date: str
    time_slot: str
    notes: Optional[str] = None

class ProductSimple(BaseModel):
    name: str
    image_url: Optional[str] = None
    base_price: Optional[float] = None
    
    class Config:
        orm_mode = True

class OrderItemOut(BaseModel):
    id: int
    product_id: int
    quantity: int
    unit_price: float
    modifiers: Optional[Dict[str, Any]] = None
    product: Optional[ProductSimple] = None

    class Config:
        orm_mode = True

class OrderOut(BaseModel):
    id: int
    user_id: Optional[int]
    region_code: str
    
    # Totals
    subtotal: float
    vat_amount: float
    discount_amount: float
    delivery_fee: float
    total: float
    
    # Details
    delivery_option: Optional[str]
    order_date: Optional[str]
    time_slot: Optional[str]
    status: str
    created_at: datetime
    items: List[OrderItemOut]

    class Config:
        orm_mode = True

