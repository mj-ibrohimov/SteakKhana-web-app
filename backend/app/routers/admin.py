from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from ..models import Region, DiscountTier, PromoCode
from ..schemas import RegionCreate, RegionOut, RegionUpdate, DiscountTierCreate, DiscountTierOut, PromoCodeCreate, PromoCodeOut
from .auth import get_current_admin

router = APIRouter(
    prefix="/admin",
    tags=["admin"]
)

# Regions
@router.post("/regions", response_model=RegionOut)
def create_region(region: RegionCreate, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    new_region = Region(**region.dict())
    db.add(new_region)
    db.commit()
    db.refresh(new_region)
    return new_region

@router.get("/regions", response_model=List[RegionOut])
def list_regions(db: Session = Depends(get_db)):
    return db.query(Region).all()

@router.put("/regions/{code}", response_model=RegionOut)
def update_region(code: str, region_update: RegionUpdate, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    region = db.query(Region).filter(Region.code == code).first()
    if not region:
        raise HTTPException(status_code=404, detail="Region not found")
    
    if region_update.vat_rate is not None:
        region.vat_rate = region_update.vat_rate
    if region_update.price_multiplier is not None:
        region.price_multiplier = region_update.price_multiplier
        
    db.commit()
    db.refresh(region)
    return region

# Discounts
@router.post("/discounts", response_model=DiscountTierOut)
def create_discount(tier: DiscountTierCreate, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    new_tier = DiscountTier(**tier.dict())
    db.add(new_tier)
    db.commit()
    db.refresh(new_tier)
    return new_tier

@router.get("/discounts", response_model=List[DiscountTierOut])
def list_discounts(db: Session = Depends(get_db)):
    return db.query(DiscountTier).all()

@router.delete("/discounts/{id}")
def list_discounts(id: int, db: Session = Depends(get_db)):
    discount = db.query(DiscountTier).filter(DiscountTier.id == id).first()
    if not discount:
        raise HTTPException(status_code=404, detail="Discount code not found")
    db.delete(discount)
    db.commit()
    return {"message": "Deleted"}

# Promos
@router.get("/promo-codes", response_model=List[PromoCodeOut])
def list_promos(db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    return db.query(PromoCode).all()

@router.post("/promo-codes", response_model=PromoCodeOut)
def create_promo(promo: PromoCodeCreate, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    # Check if code exists
    if db.query(PromoCode).filter(PromoCode.code == promo.code).first():
        raise HTTPException(status_code=400, detail="Promo code already exists")
        
    new_promo = PromoCode(**promo.dict())
    db.add(new_promo)
    db.commit()
    db.refresh(new_promo)
    return new_promo

@router.delete("/promo-codes/{id}")
def delete_promo(id: int, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    promo = db.query(PromoCode).filter(PromoCode.id == id).first()
    if not promo:
        raise HTTPException(status_code=404, detail="Promo code not found")
    db.delete(promo)
    db.commit()
    return {"message": "Deleted"}

