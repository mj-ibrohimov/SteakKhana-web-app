from sqlalchemy import Column, Integer, String, Float, ForeignKey
from sqlalchemy.orm import relationship
from ..database import Base

class DiscountTier(Base):
    __tablename__ = "discount_tiers"

    id = Column(Integer, primary_key=True, index=True)
    region_code = Column(String, ForeignKey("regions.code"))
    threshold = Column(Float, nullable=True) # For order total threshold
    rate = Column(Float)  # 0.05 for 5%
    
    # New fields for specific targeting
    product_id = Column(Integer, ForeignKey("products.id"), nullable=True)
    category = Column(String, nullable=True) # e.g. "Main Course"

    region = relationship("Region")
    product = relationship("Product")
