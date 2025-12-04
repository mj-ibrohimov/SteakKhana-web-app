from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import DiscountTier

router = APIRouter(
    prefix="/discounts",
    tags=["discounts"]
)

@router.get("/get-product-discount/{product_id}/{country_code}")
def get_product_discount(product_id: int, country_code: str, db: Session = Depends(get_db)):
    discount = db.query(DiscountTier).filter(DiscountTier.region_code == country_code).filter(DiscountTier.product_id == product_id).first() # type: ignore[attr-defined]
    return discount
