from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean
from ..database import Base

class PromoCode(Base):
    __tablename__ = "promo_codes"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String, unique=True, index=True)
    discount_percent = Column(Float)  # 0.10 for 10%
    expiration_date = Column(DateTime)
    is_active = Column(Boolean, default=True)
