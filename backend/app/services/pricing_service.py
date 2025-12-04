from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime
from ..models import Product, Region, DiscountTier, PromoCode
from ..models import order as OrderModel
from typing import List, Dict, Any

class PricingService:
    def __init__(self, db: Session):
        self.db = db

    def calculate_order(self, items: List[Dict[str, Any]], region_code: str, promo_code_str: str = None, delivery_needed: bool = False):
        region = self.db.query(Region).filter(Region.code == region_code).first()
        if not region:
            raise ValueError("Invalid region code")

        subtotal = 0.0
        order_items_data = []

        for item in items:
            product = self.db.query(Product).filter(Product.id == item['product_id']).first()
            if not product:
                continue
            
            # Base price * region multiplier
            # CRITICAL FIX: 
            # The frontend sends unit_price that might already be converted or base_price.
            # We MUST use the product's base_price from the database (which is in USD) 
            # and multiply by the region multiplier to get the local currency price.
            # However, we need to check if the item['unit_price'] coming from frontend 
            # was already the converted price or base price?
            # Actually, the frontend logic seems to be sending product_id.
            # We should rely on DB product.base_price to be safe and consistent.
            
            # One edge case: If the user applied a "Discount" in the frontend modal (e.g. product specific),
            # the cart item might reflect a discounted base price. 
            # BUT, our pricing service recalculates everything from scratch.
            # So we ignore frontend prices and strictly use DB Product Base Price + DB Discounts.
            
            unit_price = product.base_price * region.price_multiplier
            item_total = unit_price * item['quantity']
            subtotal += item_total
            
            order_items_data.append({
                "product_id": product.id,
                "quantity": item['quantity'],
                "unit_price": unit_price,
                "modifiers": item.get('modifiers')
            })

        # VAT
        # Use updated region VAT rate from DB
        vat_amount = subtotal * region.vat_rate

        # Discounts (Tiered or Specific)
        # 1. Specific Product Discounts
        # 2. Category Discounts
        # 3. Order Threshold Discounts (Tiered)
        
        discount_amount = 0.0
        
        # Get all discounts for this region
        all_discounts = self.db.query(DiscountTier).filter(DiscountTier.region_code == region_code).all()
        
        # Calculate Item-level discounts first (Specific Product & Category)
        # We need to track which items got discounted to avoid double dipping if desired, 
        # or allow stacking. Let's assume stacking: Item Discount + Order Discount.
        
        for item in order_items_data:
            item_discount = 0.0
            product = self.db.query(Product).filter(Product.id == item['product_id']).first()
            
            if product:
                # Check specific product discount
                prod_discount = next((d for d in all_discounts if d.product_id == product.id), None)
                if prod_discount:
                    item_discount += item['unit_price'] * item['quantity'] * prod_discount.rate
                
                # Check category discount
                cat_discount = next((d for d in all_discounts if d.category == product.category and not d.product_id), None)
                if cat_discount:
                    item_discount += item['unit_price'] * item['quantity'] * cat_discount.rate
            
            discount_amount += item_discount

        # Order Threshold Discounts
        # Usually discount is on (Subtotal + VAT) or just Subtotal? 
        # Let's apply to Gross Amount (Subtotal + VAT) as before.
        gross_amount = subtotal + vat_amount
        
        order_discount_rate = 0.0
        # Filter only threshold discounts
        threshold_discounts = sorted([d for d in all_discounts if d.threshold is not None], key=lambda x: x.threshold, reverse=True)
        
        for tier in threshold_discounts:
            if gross_amount >= tier.threshold:
                order_discount_rate = tier.rate
                break
        
        discount_amount += gross_amount * order_discount_rate

        # Promo Code
        if promo_code_str:
            # Case insensitive check
            promo = self.db.query(PromoCode).filter(
                func.upper(PromoCode.code) == promo_code_str.upper(), 
                PromoCode.is_active == True
            ).first()
            
            if promo:
                # Check expiration
                if promo.expiration_date and promo.expiration_date >= datetime.now():
                     # Apply promo on top of other discounts
                    # If it's a percentage discount:
                    promo_discount_amount = gross_amount * promo.discount_percent
                    discount_amount += promo_discount_amount
                else:
                    # Expired
                    pass

        # Delivery Fee (Simplification)
        delivery_fee = 0.0
        if delivery_needed:
             # Base delivery fee is ~20,000 UZS.
             # UZS multiplier is 12000. So base fee in USD is ~1.66.
             # Let's say 20000 / 12000 * multiplier.
             delivery_fee = (20000 / 12000) * region.price_multiplier

        total = gross_amount - discount_amount + delivery_fee

        return {
            "subtotal": subtotal,
            "vat_amount": vat_amount,
            "discount_amount": discount_amount,
            "delivery_fee": delivery_fee,
            "total": total,
            "items": order_items_data
        }

