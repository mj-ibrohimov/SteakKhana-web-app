from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class RegionCreate(BaseModel):
    code: str
    name: str
    vat_rate: float
    currency: str
    price_multiplier: float = 1.0

class RegionUpdate(BaseModel):
    vat_rate: Optional[float] = None
    price_multiplier: Optional[float] = None

class RegionOut(RegionCreate):
    id: int
    class Config:
        orm_mode = True

class DiscountTierCreate(BaseModel):
    region_code: Optional[str] = None
    threshold: Optional[float] = None
    rate: float
    product_id: Optional[int] = None
    category: Optional[str] = None

class DiscountTierOut(DiscountTierCreate):
    id: int
    class Config:
        orm_mode = True

class PromoCodeCreate(BaseModel):
    code: str
    discount_percent: float
    expiration_date: datetime

class PromoCodeOut(PromoCodeCreate):
    id: int
    is_active: bool
    class Config:
        orm_mode = True

