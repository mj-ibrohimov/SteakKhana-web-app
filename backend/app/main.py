from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import engine, Base, SessionLocal
from .routers import auth, products, orders, reservations, admin, analytics, discounts
from .models import Region, DiscountTier, User
from .utils.security import get_password_hash

from fastapi.staticfiles import StaticFiles

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI()

# Create uploads directory

# Mount static files
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# CORS
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://steakkhana-web-app.onrender.com",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router)
app.include_router(products.router)
app.include_router(orders.router)
app.include_router(reservations.router)
app.include_router(admin.router)
app.include_router(analytics.router)
app.include_router(discounts.router)

@app.get("/")
def root():
    return {"message": "Welcome to SteakKhana Backend"}

@app.get("/config/region-rules")
def get_region_rules():
    db = SessionLocal()
    regions = db.query(Region).all()
    data = {}
    for r in regions:
        tiers = db.query(DiscountTier).filter(DiscountTier.region_code == r.code).all()
        data[r.code] = {
            "vat_rate": r.vat_rate,
            "currency": r.currency,
            "price_multiplier": r.price_multiplier,
            # Ensure thresholds are sent in LOCAL currency for frontend comparison
            "discounts": [
                {
                    "threshold": t.threshold, 
                    "rate": t.rate,
                    "product_id": t.product_id,
                    "category": t.category
                } for t in tiers
            ]
        }
    db.close()
    return data

# Seed Initial Data (Mock)
def seed_data():
    db = SessionLocal()
    if db.query(Region).count() == 0:
        # UZB
        db.add(Region(code="UZB", name="Uzbekistan", vat_rate=0.15, currency="UZS", price_multiplier=12500.0))
        
        # Discounts
        db.add(DiscountTier(region_code="UZB", threshold=10, rate=0.10))
        db.add(DiscountTier(region_code="USA", threshold=5, rate=0.10))
        
        # KAZ
        kaz = Region(code="KAZ", name="Kazakhstan", vat_rate=0.20, currency="KZT", price_multiplier=450.0) # Approx conversion
        db.add(kaz)
        
        # GEO, UKR, CHN
        db.add(Region(code="GEO", name="Georgia", vat_rate=0.12, currency="GEL", price_multiplier=2.7))
        db.add(Region(code="UKR", name="Ukraine", vat_rate=0.08, currency="UAH", price_multiplier=37.0))
        db.add(Region(code="CHN", name="China", vat_rate=0.18, currency="CNY", price_multiplier=7.2))
        db.add(Region(code="USA", name="United States", vat_rate=0.10, currency="USD", price_multiplier=1.0))
        
        db.commit()

    # Seed Admin User
    admin_email = "admin@steakkhana.com"
    if not db.query(User).filter(User.email == admin_email).first():
        admin_user = User(
            email=admin_email,
            hashed_password=get_password_hash("admin123"),
            full_name="Super Admin",
            role="ADMIN",
            is_active=True
        )
        db.add(admin_user)
        db.commit()

    db.close()

seed_data()
