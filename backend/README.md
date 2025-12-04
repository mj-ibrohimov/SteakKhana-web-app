# ⚙️ SteakKhana Backend

The backend is the brain of the SteakKhana platform. Built with **FastAPI**, it provides a high-performance, asynchronous API that handles everything from user authentication to complex pricing algorithms.

## 🏗️ Database Schema (ERD)

We use **SQLAlchemy** with **SQLite** for a relational database structure.

-   **Users**: Stores customer and admin profiles (`email`, `hashed_password`, `role`, `phone`).
-   **Regions**: Stores configuration for each country (`code`, `vat_rate`, `currency`, `price_multiplier`). This allows the admin to update tax rates dynamically without code changes.
-   **Products**: The menu items (`name`, `base_price`, `category`, `image_url`).
-   **Orders**: The core transaction record.
    -   Links to `User` (optional, for guests).
    -   Stores `subtotal`, `vat_amount`, `discount_amount`, `total`, and `region_code`.
    -   Stores a snapshot of pricing at the time of purchase.
-   **OrderItems**: Link table between `Orders` and `Products`, storing quantity and historical unit price.
-   **Discounts**: Configurable rules (`threshold`, `rate`, `region_code`).

## 🧩 Key Services & Logic

### 1. Pricing Service (`services/pricing_service.py`)
This is the most critical business logic component. It acts as a centralized "calculator" to ensure financial accuracy.
-   **Input**: List of item IDs + Quantities, User's Region, Promo Code (optional).
-   **Process**:
    1.  Fetches base prices from the DB.
    2.  Applies the Region's `price_multiplier`.
    3.  Calculates VAT based on the Region's `vat_rate`.
    4.  **Discount Engine**:
        -   Checks for Product-specific discounts.
        -   Checks for Category-based discounts.
        -   Checks for Order Total thresholds (e.g., > $50).
        -   Validates and applies Promo Codes (expiry, active status).
    5.  Adds Delivery Fee (if applicable).
-   **Output**: Final `total`, broken down by components (VAT, Discount, Subtotal).

### 2. Analytics Engine (`routers/analytics.py`)
This module powers the Admin Dashboard.
-   **Currency Normalization**:
    -   Since orders are stored in local currencies (UZS, KZT, etc.), a simple SUM would be meaningless.
    -   The query performs a **Join** with the `Region` table and divides the `Order.total` by `Region.price_multiplier` on the fly.
    -   Result: All reports are generated in a standardized **USD** format.
-   **Endpoints**:
    -   `GET /analytics/sales-by-region`: Aggregates revenue by country.
    -   `GET /analytics/sales-by-month`: Time-series data for trend analysis.

### 3. Data Seeding (`seed_analytics_data.py`)
To demonstrate the analytics capabilities, we include a robust seeder script.
-   **Function**: Populates the database with realistic test data.
-   **Volume**: Generates 150+ orders spread across 2024 and 2025.
-   **Logic**: Uses random weighted distribution to ensure realistic patterns (e.g., more orders on weekends or specific times).

## 🚀 API Documentation

FastAPI automatically generates interactive documentation.

1.  **Start the Server**:
    ```bash
    uvicorn app.main:app --reload
    ```
2.  **Open Swagger UI**:
    Visit `http://localhost:8000/docs`
    -   Test endpoints directly in the browser.
    -   See Request/Response schemas.
3.  **Open ReDoc**:
    Visit `http://localhost:8000/redoc`
    -   Cleaner, documentation-focused view.

## 🛠️ Development Setup

### 1. Environment
```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### 2. Database Migration (Manual)
Since we use SQLite, the database file is created automatically on first run.
To reset the database:
```bash
rm sql_app_v7.db
python seed_analytics_data.py
```

### 3. Authentication
-   **Algorithm**: HS256
-   **Token**: JWT (JSON Web Token)
-   **Expiry**: 600 minutes (10 hours) for development convenience.
