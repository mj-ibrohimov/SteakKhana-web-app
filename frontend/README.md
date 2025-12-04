# 🖥️ SteakKhana Frontend

This is the client-side application for SteakKhana. It is a robust Single Page Application (SPA) built with **React 18**, designed to provide a seamless ordering experience for customers and a detailed dashboard for administrators.

## 📂 Folder Structure

The project is structured for scalability:

```
frontend/src/
├── components/          # Reusable UI Components
│   ├── Cart/            # Cart Modal & Logic
│   ├── Header/          # Navigation & Country Selector
│   ├── ProductCard/     # Individual Item Display
│   ├── FeaturedDishes/  # Carousel Component
│   └── ProductModal/    # Product Customization Popup
├── context/             # Global State Management
│   └── AppContext.js    # Handles Cart, User, and Region state
├── config/              # Static Configuration
│   └── regionPricing.js # Default Region Rules (Fallback)
├── pages/               # Main Page Views
│   ├── Home/            # Landing Page
│   ├── Menu/            # Product Catalog
│   ├── Checkout/        # Order Placement Flow
│   ├── Admin/           # Admin Dashboard (Protected)
│   ├── Analytics/       # Data Visualization
│   └── Account/         # User Profile & History
├── services/            # API Integration Layer
│   └── api.js           # Centralized Axios instances & endpoints
└── App.js               # Main Router Setup
```

## 🧩 Key Implementations

### 1. Global State Management (AppContext)
We use React Context to manage application-wide state without prop drilling.
-   **`cartItems`**: Array of products added to cart. Includes logic for:
    -   `addToCart(product, quantity, modifiers)`
    -   `removeFromCart(id)`
    -   `updateQuantity(id, delta)`
-   **`country`**: The currently selected region (e.g., 'UZB', 'USA'). Changing this triggers a global update of prices across the entire app.
-   **`user`**: Stores the currently logged-in user's profile and token.

### 2. Dynamic Currency & Pricing
The frontend does not just display static prices. It performs real-time conversion.
-   **Formula**: `Display Price = (Base Price (USD) * Regional Multiplier) + VAT`
-   **Example**: A $10 steak in Uzbekistan (Multiplier 12,500) becomes `125,000 UZS` + 15% VAT.
-   This logic is encapsulated in helper functions within `ProductModal` and `Cart` components to ensure consistency.

### 3. Admin Analytics Dashboard
Located in `src/pages/Analytics`, this component is a powerhouse of data visualization.
-   **Library**: Uses `recharts` for Bar Charts.
-   **Features**:
    -   **Filtering**: Filter sales by Year (2024/2025) or Region.
    -   **Exporting**:
        -   **CSV**: Generates a comma-separated value string and triggers a browser download.
        -   **PDF**: Uses `html2canvas` to take a screenshot of the chart DOM element and embeds it into a PDF using `jspdf`.

### 4. API Service Layer (`api.js`)
We abstract all HTTP calls into a service layer using **Axios**.
-   **Interceptors**: Automatically attaches the `Authorization: Bearer <token>` header to every request if a user is logged in.
-   **Error Handling**: Centralized error catching for network issues or 401 Unauthorized responses.

## 🚀 Installation & Usage

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Setup
Create a `.env` file in the root of `frontend/`:
```env
REACT_APP_API_URL=http://localhost:8000
```

### 3. Run Development Server
```bash
npm start
```
The application will be available at `http://localhost:3000`.

### 4. Build for Production
```bash
npm run build
```
Creates an optimized production build in the `build/` folder.

## 🔒 Admin Access
To access the Admin Panel features (Product Management, Analytics):
1.  Log in with the seeded admin credentials:
    -   **Email**: `admin@steakkhana.com`
    -   **Password**: `admin123`
2.  Navigate to the **Admin** tab in the profile menu.
