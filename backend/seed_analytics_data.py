import sys
import os
import random
from datetime import datetime, timedelta
from sqlalchemy import create_engine, func
from sqlalchemy.orm import sessionmaker

# Add backend directory to path so we can import app modules
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database import Base, SessionLocal, engine
from app.models.user import User
from app.models.product import Product
from app.models.order import Order, OrderItem
from app.models.reservation import Reservation
from app.models.region import Region
from app.models.discount import DiscountTier
from app.utils.security import get_password_hash

def seed_analytics_data():
    # Ensure tables exist
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    print("Starting data seeding...")

    # Clear existing Orders and Reservations to start fresh
    print("Clearing old data...")
    db.query(OrderItem).delete()
    db.query(Order).delete()
    db.query(Reservation).delete()
    # Drop Products to ensure schema update (is_featured column)
    # Note: In production, use Alembic. For dev, we drop and recreate.
    try:
        Product.__table__.drop(engine)
        print("Dropped products table to update schema.")
    except Exception as e:
        print(f"Could not drop products table (might not exist): {e}")
    
    # Re-create tables
    Base.metadata.create_all(bind=engine)
    
    # Remove 'EN' region if it exists
    en_region = db.query(Region).filter(Region.code == "EN").first()
    if en_region:
        db.delete(en_region)
    
    db.commit()

    # 1. Ensure Regions exist or are updated
    print("Checking Regions...")
    
    regions_config = [
        {"code": "UZB", "name": "Uzbekistan", "vat_rate": 0.15, "currency": "UZS", "price_multiplier": 12500.0},
        {"code": "KAZ", "name": "Kazakhstan", "vat_rate": 0.20, "currency": "KZT", "price_multiplier": 450.0},
        {"code": "GEO", "name": "Georgia", "vat_rate": 0.12, "currency": "GEL", "price_multiplier": 2.7},
        {"code": "UKR", "name": "Ukraine", "vat_rate": 0.08, "currency": "UAH", "price_multiplier": 37.0},
        {"code": "CHN", "name": "China", "vat_rate": 0.18, "currency": "CNY", "price_multiplier": 7.2},
        {"code": "USA", "name": "United States", "vat_rate": 0.10, "currency": "USD", "price_multiplier": 1.0},
    ]

    for r_conf in regions_config:
        region = db.query(Region).filter(Region.code == r_conf["code"]).first()
        if not region:
            print(f"Adding region: {r_conf['name']}")
            db.add(Region(**r_conf))
        else:
            # Update existing region values
            region.name = r_conf["name"]
            region.vat_rate = r_conf["vat_rate"]
            region.currency = r_conf["currency"]
            region.price_multiplier = r_conf["price_multiplier"]
    
    db.commit()
    
    # Ensure Discounts are correct
    # Clear old discounts to ensure we set exactly what is requested
    db.query(DiscountTier).delete()
    db.commit()

    # Define discount tiers (USD Threshold -> Converted if needed, but logic uses multiplier on threshold? 
    # The prompt says: "1 00 3% UZB", "5 00 5% KAZ". 
    # Assuming these thresholds are in USD like "100", "500".
    # Our backend logic in PricingService compares (Subtotal+VAT) [which is local currency] against tier.threshold [local currency?].
    # Wait, the prompt says "Order Cost is defined in USD so convert to other region currency".
    # So we should store the threshold in LOCAL currency in the DB, calculated from USD base.
    
    # Apply Global Discount Tiers to ALL regions
    # Interpreting the prompt's table as global thresholds that apply to everyone
    global_discount_tiers = [
        {"usd_threshold": 10, "rate": 0.03},
        {"usd_threshold": 50, "rate": 0.05},
        {"usd_threshold": 70, "rate": 0.07},
        {"usd_threshold": 100, "rate": 0.10},
        {"usd_threshold": 500, "rate": 0.15},
    ]
    
    all_regions = db.query(Region).all()
    for region in all_regions:
        for tier in global_discount_tiers:
            # Convert USD threshold to local currency
            local_threshold = tier["usd_threshold"] * region.price_multiplier
            # Check if this specific tier already exists (deduplication)
            exists = db.query(DiscountTier).filter(
                DiscountTier.region_code == region.code,
                DiscountTier.rate == tier["rate"],
                DiscountTier.threshold == local_threshold
            ).first()
            
            if not exists:
                db.add(DiscountTier(
                    region_code=region.code,
                    threshold=local_threshold,
                    rate=tier["rate"]
                ))
            
    db.commit()
    print("Regions verified/updated.")

    regions = db.query(Region).all()
    print(f"Found {len(regions)} regions.")

    # 2. Create Products
    # Check if products exist
    if db.query(Product).count() < 5:
        print("Seeding Products...")
        products_data = [
            {"name": "Ribeye Steak", "description": "Prime ribeye, grilled to perfection.", "base_price": 35.00, "category": "main", "image_url": "/assets/main_page_steak.png"},
            {"name": "Filet Mignon", "description": "Tender filet mignon with herb butter.", "base_price": 42.00, "category": "main", "image_url": "/assets/featured_dishes.png"},
            {"name": "T-Bone Steak", "description": "Classic T-Bone served with roasted vegetables.", "base_price": 38.00, "category": "main", "image_url": "/assets/menu_one.png"},
            {"name": "Caesar Salad", "description": "Fresh romaine, parmesan, croutons, caesar dressing.", "base_price": 12.00, "category": "appetizer", "image_url": "/assets/menu_two.png"},
            {"name": "Lobster Bisque", "description": "Creamy soup with fresh lobster chunks.", "base_price": 15.00, "category": "appetizer", "image_url": "/assets/menu_one.png"},
            {"name": "Cheesecake", "description": "New York style cheesecake.", "base_price": 9.00, "category": "dessert", "image_url": "/assets/menu_two.png"},
            {"name": "Chocolate Lava Cake", "description": "Warm chocolate cake with liquid center.", "base_price": 11.00, "category": "dessert", "image_url": "/assets/featured_dishes.png"},
            {"name": "Red Wine", "description": "House Cabernet Sauvignon.", "base_price": 10.00, "category": "drink", "image_url": "/assets/menu_one.png"},
            {"name": "Cola", "description": "Classic cola.", "base_price": 3.00, "category": "drink", "image_url": "/assets/menu_two.png"},
            {"name": "Sparkling Water", "description": "Refreshing sparkling water.", "base_price": 4.00, "category": "drink", "image_url": "/assets/menu_one.png"},
        ]
        
        for p_data in products_data:
            p = Product(**p_data)
            db.add(p)
        db.commit()
        print("Products seeded.")
    else:
        print("Products already exist.")

    products = db.query(Product).all()

    # 3. Create Users
    print("Seeding Users...")
    users_data = [
        {"email": "john@example.com", "full_name": "John Doe", "phone": "+1234567890"},
        {"email": "jane@example.com", "full_name": "Jane Smith", "phone": "+1987654321"},
        {"email": "alice@example.com", "full_name": "Alice Johnson", "phone": "+1122334455"},
        {"email": "bob@example.com", "full_name": "Bob Brown", "phone": "+1555666777"},
        {"email": "charlie@example.com", "full_name": "Charlie Davis", "phone": "+1999888777"},
    ]
    
    users = []
    for u_data in users_data:
        user = db.query(User).filter(User.email == u_data["email"]).first()
        if not user:
            user = User(
                email=u_data["email"],
                hashed_password=get_password_hash("password123"),
                full_name=u_data["full_name"],
                phone=u_data["phone"],
                role="USER"
            )
            db.add(user)
            users.append(user)
        else:
            users.append(user)
    db.commit()

    # 4. Create Orders
    print("Seeding Orders...")
    
    # Distribution: mostly 2025, some 2024
    start_date_2025 = datetime(2025, 1, 1)
    end_date_2025 = datetime(2025, 12, 31)
    
    start_date_2024 = datetime(2024, 1, 1)
    end_date_2024 = datetime(2024, 12, 31)

    for i in range(150): # 150 orders
        # Pick region
        region = random.choice(regions)
        
        # Pick user (mostly valid users, some guest)
        if random.random() > 0.3:
            user = random.choice(users)
            guest_email = user.email
            guest_name = user.full_name
            user_id = user.id
        else:
            user_id = None
            guest_email = f"guest{i}@example.com"
            guest_name = f"Guest User {i}"

        # Date
        if random.random() > 0.2: # 80% in 2025
            delta = end_date_2025 - start_date_2025
            random_days = random.randrange(delta.days)
            order_date = start_date_2025 + timedelta(days=random_days)
        else: # 20% in 2024
            delta = end_date_2024 - start_date_2024
            random_days = random.randrange(delta.days)
            order_date = start_date_2024 + timedelta(days=random_days)
            
        # Time slot
        time_slot = random.choice(["12:00-13:00", "18:00-19:00", "19:00-20:00", "20:00-21:00"])
        
        # Create Items
        num_items = random.randint(1, 5)
        selected_products = random.sample(products, num_items)
        
        subtotal = 0.0
        order_items = []
        
        for prod in selected_products:
            qty = random.randint(1, 2)
            # Calculate local price
            unit_price = prod.base_price * region.price_multiplier
            item_total = unit_price * qty
            subtotal += item_total
            
            order_items.append(OrderItem(
                product_id=prod.id,
                quantity=qty,
                unit_price=unit_price,
                modifiers={"notes": "Regular"}
            ))
            
        # Calculate totals
        vat_amount = subtotal * region.vat_rate
        delivery_fee = 0.0
        delivery_option = random.choice(["pickup", "delivery"])
        
        if delivery_option == "delivery":
            delivery_fee = 10.0 * region.price_multiplier # approx 10 USD delivery
            
        discount_amount = 0.0
        if random.random() > 0.8: # 20% chance of discount
            discount_amount = subtotal * 0.10 # 10% discount
            
        total = subtotal + vat_amount - discount_amount + delivery_fee
        
        order = Order(
            user_id=user_id,
            guest_email=guest_email,
            guest_name=guest_name,
            guest_phone="+123456789",
            guest_address="123 Main St" if delivery_option == "delivery" else None,
            region_code=region.code,
            subtotal=subtotal,
            vat_amount=vat_amount,
            discount_amount=discount_amount,
            delivery_fee=delivery_fee,
            total=total,
            delivery_option=delivery_option,
            order_date=order_date.strftime("%Y-%m-%d"),
            time_slot=time_slot,
            status="COMPLETED",
            created_at=order_date # Important for analytics queries using created_at
        )
        
        db.add(order)
        db.flush() # get order id
        
        for item in order_items:
            item.order_id = order.id
            db.add(item)
            
    db.commit()
    print("Orders seeded.")

    # 5. Create Reservations
    print("Seeding Reservations...")
    for i in range(50):
        region = random.choice(regions)
        if random.random() > 0.5:
            user = random.choice(users)
            u_id = user.id
            g_name = user.full_name
            g_email = user.email
        else:
            u_id = None
            g_name = f"Guest Res {i}"
            g_email = f"guest_res_{i}@example.com"
            
        # Future or past dates
        if random.random() > 0.5:
            date = datetime.now().date() + timedelta(days=random.randint(1, 30))
        else:
            date = datetime.now().date() - timedelta(days=random.randint(1, 30))
            
        res = Reservation(
            user_id=u_id,
            guest_name=g_name,
            guest_email=g_email,
            guest_phone="+123456789",
            region_code=region.code,
            date=date,
            time=datetime.strptime("19:00", "%H:%M").time(),
            party_size=random.randint(2, 8),
            status="CONFIRMED"
        )
        db.add(res)
    
    db.commit()
    print("Reservations seeded.")
    print("Done!")
    db.close()

if __name__ == "__main__":
    seed_analytics_data()

