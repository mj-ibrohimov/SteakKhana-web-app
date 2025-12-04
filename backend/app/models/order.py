from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from ..database import Base

class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    guest_email = Column(String, nullable=True)
    guest_name = Column(String, nullable=True)
    guest_phone = Column(String, nullable=True)
    guest_address = Column(String, nullable=True)
    
    region_code = Column(String)
    
    subtotal = Column(Float)
    vat_amount = Column(Float)
    discount_amount = Column(Float)
    delivery_fee = Column(Float, default=0.0)
    total = Column(Float)
    
    delivery_option = Column(String) # "pickup" or "delivery"
    order_date = Column(String)
    time_slot = Column(String)
    notes = Column(String, nullable=True)
    promo_code = Column(String, nullable=True)

    status = Column(String, default="PENDING")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    items = relationship("OrderItem", back_populates="order")
    user = relationship("User")

class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"))
    product_id = Column(Integer, ForeignKey("products.id"))
    quantity = Column(Integer)
    unit_price = Column(Float) # Price at time of order
    modifiers = Column(JSON) # e.g. {"toppings": ["cheese"], "size": "large"}
    
    order = relationship("Order", back_populates="items")
    product = relationship("Product")

