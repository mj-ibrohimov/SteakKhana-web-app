from pydantic import BaseModel
from typing import Optional, Dict, Any

class ProductBase(BaseModel):
    name: str
    description: Optional[str] = None
    base_price: float
    image_url: Optional[str] = None
    category: str
    availability: bool = True
    translations: Optional[Dict[str, Any]] = None
    is_featured: Optional[bool] = False

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    base_price: Optional[float] = None
    image_url: Optional[str] = None
    category: Optional[str] = None
    availability: Optional[bool] = None
    translations: Optional[Dict[str, Any]] = None
    is_featured: Optional[bool] = None

class ProductOut(ProductBase):
    id: int

    class Config:
        orm_mode = True
