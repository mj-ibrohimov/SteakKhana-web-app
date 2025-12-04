# 🌍 SteakKhana - Advanced Web Café Platform

## 📖 Project Overview
**SteakKhana** is a comprehensive, full-stack web application designed to manage a multi-regional restaurant chain. This project was developed by **Team 6** as a capstone project to demonstrate mastery of modern software engineering practices, including **Agile/Scrum methodology**, **RESTful API design**, **Dynamic Pricing Algorithms**, and **Data Analytics**.

The platform serves two main user groups:
1.  **Customers**: Can browse localized menus, customize orders, book tables, and checkout with region-specific pricing (VAT, Currency).
2.  **Administrators**: Have access to a powerful dashboard for managing products, pricing rules, discounts, and viewing real-time sales analytics.

---

## 🏗️ System Architecture

The project follows a **Client-Server Architecture**:

-   **Frontend (Client)**: Single Page Application (SPA) built with **React.js**. It handles the UI, client-side routing, and state management (Cart, User Session).
-   **Backend (Server)**: High-performance REST API built with **FastAPI (Python)**. It manages business logic, database interactions, and authentication.
-   **Database**: **SQLite** (via **SQLAlchemy ORM**) for structured data storage (Users, Orders, Products, Regions).

```mermaid
graph TD
    Client[React Frontend] <-->|JSON / REST API| Server[FastAPI Backend]
    Server <-->|SQLAlchemy ORM| DB[(SQLite Database)]
    Server -->|Pricing Engine| Logic[Business Logic]
    Logic -->|Auth| Security[JWT Handler]
```

---

## 🛠️ Technology Stack

### **Frontend**
-   **Framework**: [React 18](https://react.dev/) (Functional Components, Hooks)
-   **Routing**: React Router DOM v6
-   **State Management**: Context API (for Global Cart & Region State)
-   **Styling**: CSS Modules, Responsive Flexbox/Grid layouts
-   **Data Visualization**: [Recharts](https://recharts.org/) for Analytics Charts
-   **HTTP Client**: Axios (with Interceptors for Auth)
-   **PDF Generation**: `html2canvas` + `jspdf`

### **Backend**
-   **Framework**: [FastAPI](https://fastapi.tiangolo.com/) (Async/Await support)
-   **ORM**: SQLAlchemy (Database abstraction)
-   **Validation**: Pydantic v2 (Data validation & serialization)
-   **Authentication**: OAuth2 with Password Flow + JWT (JSON Web Tokens)
-   **Security**: Passlib (Bcrypt hashing)
-   **Server**: Uvicorn (ASGI implementation)

### **Tools & DevOps**
-   **Version Control**: Git & GitHub
-   **Package Management**: `npm` (Frontend) / `pip` (Backend)
-   **Environment**: Python `venv`

---

## 🧩 Key Features & Implementation Logic

### 1. 🌍 Multi-Region Dynamic Pricing Engine
One of the most complex features of SteakKhana is its ability to adapt to different countries (Uzbekistan, USA, Kazakhstan, etc.).
-   **Logic**:
    -   Each `Region` in the database has a `price_multiplier` (e.g., 12,500 for UZS, 1.0 for USD) and a `vat_rate` (e.g., 15% for UZB).
    -   **Base Price**: Stored in USD in the database.
    -   **Frontend Calculation**: `Display Price = Base Price * Region Multiplier`.
    -   **Backend Calculation**: When an order is placed, the backend recalculates the total to ensure integrity, preventing client-side tampering.

### 2. 📊 Real-Time Analytics & Reporting
The Admin Panel features a sophisticated analytics dashboard.
-   **Implementation**:
    -   **Data Aggregation**: Backend performs SQL `GROUP BY` queries to aggregate sales by `Region` and `Month`.
    -   **Currency Normalization**: All sales data is converted back to USD in the backend query before being sent to the frontend charts, ensuring meaningful comparisons between regions.
    -   **Export**: Frontend can generate PDF reports (snapshotting the charts) or CSV files (raw data) for business intelligence.

### 3. 🛒 Smart Cart & Checkout
-   **Persistence**: Cart data is saved in `localStorage`, persisting across page reloads.
-   **Discount Logic**:
    -   **Tiered Discounts**: Automatically applied based on subtotal (e.g., "Spend $50, get 5% off").
    -   **Promo Codes**: Validated against the database for active status and expiration dates.
-   **Guest vs. User Checkout**: The system supports "Guest Checkout" by automatically checking if an email exists; if not, it creates a "shadow" user account to track the order history.

---

## 🚀 Quick Start Guide

### Prerequisites
-   Node.js (v14+)
-   Python (v3.9+)

### 1. Backend Setup
```bash
cd backend
# Create and activate virtual environment
python3 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Initialize Database & Seed Real-World Data
# This script creates 150+ mock orders, products, and users for analytics
python seed_analytics_data.py

# Start Server
uvicorn app.main:app --reload
```
*Server runs at `http://localhost:8000`*

### 2. Frontend Setup
```bash
cd frontend
# Install dependencies
npm install

# Start React App
npm start
```
*Client runs at `http://localhost:3000`*

---

## 👥 Team 6 - Project Roles
-   **Product Owner / Team Lead**: Overseeing project vision and sprint planning.
-   **Frontend Developer**: Implementing React components, responsiveness, and state logic.
-   **Backend Developer**: Building FastAPI endpoints, database models, and security.
-   **UI/UX Designer**: Designing the intuitive interface and assets.
-   **QA Engineer**: Testing end-to-end flows (Checkout, Admin features).

## 📄 License
This project is for educational purposes.
