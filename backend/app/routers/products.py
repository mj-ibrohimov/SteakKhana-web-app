from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List, Optional
import shutil
import uuid
import os

from ..database import get_db
from ..models import Product
from ..schemas import ProductCreate, ProductUpdate, ProductOut
from .auth import get_current_admin

router = APIRouter(
    prefix="/products",
    tags=["products"]
)

@router.get("/", response_model=List[ProductOut])
def get_products(category: str = None, db: Session = Depends(get_db)):
    # Modified to return all products regardless of availability
    # The frontend will handle displaying them as unavailable
    query = db.query(Product)
    if category:
        query = query.filter(Product.category == category)
    return query.all()

@router.get("/{id}", response_model=ProductOut)
def get_product(id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

# Admin Endpoints
@router.post("/", response_model=ProductOut)
def create_product(
    name: str = Form(...),
    description: str = Form(...),
    base_price: float = Form(...),
    category: str = Form(...),
    available: bool = Form(True),
    is_featured: bool = Form(False),
    image: UploadFile = File(None),
    db: Session = Depends(get_db),
    admin=Depends(get_current_admin)
):
    if is_featured:
        featured_count = db.query(Product).filter(Product.is_featured == True).count()
        if featured_count >= 3:
            raise HTTPException(status_code=400, detail="Maximum 3 featured products allowed")

    image_url = None
    if image:
        # Generate unique filename
        file_extension = os.path.splitext(image.filename)[1]
        filename = f"{uuid.uuid4()}{file_extension}"
        file_path = f"uploads/{filename}"
        
        # Save file
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(image.file, buffer)
            
        image_url = f"/uploads/{filename}"

    new_product = Product(
        name=name,
        description=description,
        base_price=base_price,
        category=category,
        availability=available,
        is_featured=is_featured,
        image_url=image_url
    )
    db.add(new_product)
    db.commit()
    db.refresh(new_product)
    return new_product

@router.put("/{id}", response_model=ProductOut)
def update_product(id: int, product: ProductUpdate, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    db_product = db.query(Product).filter(Product.id == id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    for key, value in product.dict(exclude_unset=True).items():
        if key == 'is_featured' and value is True:
             featured_count = db.query(Product).filter(Product.is_featured == True, Product.id != id).count()
             if featured_count >= 3:
                 raise HTTPException(status_code=400, detail="Maximum 3 featured products allowed")
        setattr(db_product, key, value)
    
    db.commit()
    db.refresh(db_product)
    return db_product

@router.delete("/{id}")
def delete_product(id: int, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    db_product = db.query(Product).filter(Product.id == id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found")
    db.delete(db_product)
    db.commit()
    return {"message": "Product deleted"}

