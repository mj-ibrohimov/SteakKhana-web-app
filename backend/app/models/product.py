from sqlalchemy import Column, Integer, String, Float, Boolean, JSON
from ..database import Base

class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    description = Column(String)
    base_price = Column(Float)
    image_url = Column(String)
    category = Column(String, index=True)
    availability = Column(Boolean, default=True)
    translations = Column(JSON, nullable=True)  # Stores {"uz": {"name": "...", "description": "..."}}
    is_featured = Column(Boolean, default=False)
