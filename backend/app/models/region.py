from sqlalchemy import Column, Integer, String, Float
from ..database import Base

class Region(Base):
    __tablename__ = "regions"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String, unique=True, index=True)  # UZB, KAZ, etc.
    name = Column(String)
    vat_rate = Column(Float)  # 0.15 for 15%
    currency = Column(String)
    price_multiplier = Column(Float, default=1.0)

