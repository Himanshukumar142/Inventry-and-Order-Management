# AasaMedChem | High-Precision Inventory & Order Management System

Welcome to the **AasaMedChem Inventory & Order Management System**! This application is built as a highly realistic engineering solution for chemical inventory control and sales order processing. 

Rather than using Next.js or Prisma, this project has been fully developed with a **PERN Stack** using **pure React (Vite) for the frontend**, **Express.js (Node.js) for the backend**, and **raw PostgreSQL (via the `pg` client) for the database**, matching the exact constraints you requested.

---

## 🚀 Key Features

*   **Role-Based Access Control (RBAC):** Distinct dashboards for **Admins** and **Sellers/Users** protected by JWT authentication.
*   **Real-time Unit Conversion Calculator:** Sellers can search products and dynamically input order quantities in *any* compatible unit (e.g. grams, kilograms, liters, milliliters, or items). The calculator immediately verifies stock, performs conversions, and computes pricing in real-time.
*   **High-Precision Storage:** Implements PostgreSQL `DECIMAL(20, 8)` data types and `decimal.js` arithmetic on the backend/frontend to guarantee absolute mathematical precision (eliminating standard JavaScript floating-point errors).
*   **Atomic Order Processing Transactions:** Employs database transaction isolation (`BEGIN`, `COMMIT`, `ROLLBACK`) with row-level locks (`SELECT ... FOR UPDATE`) to prevent inventory double-selling during concurrent checkouts.
*   **Administrative Management:** Admins can configure product dimensions, set base prices and initial stock, monitor inventory levels, and process (approve/reject) pending quotations.
*   **Auto-Restocking on Rejection:** If an admin rejects a quotation order, the system automatically restores the deducted inventory back to the product's catalog count.
*   **Premium Vanilla CSS Design System:** Beautiful, responsive glassmorphic dark-slate layout with micro-animations and glowing gradient accent states.

---

## 🛠️ Tech Stack & System Architecture

```mermaid
graph TD
    User[Client Browser - React SPA] -->|HTTP Requests| Express[Express Server - API Router]
    Express -->|SQL Queries| DB[(Neon PostgreSQL DB)]
    Express -->|JWT Auth & BCrypt| Security[Security Engine]
    Express -->|Decimal.js| Math[Precision Calculator]
```

### System Flow
1.  **Frontend (React + Vite):** A single-page application (SPA). Requests to the API are made to `/api/*`, which are proxied to the backend in development and rewritten in production.
2.  **Backend (Node.js + Express):** Exposes REST API endpoints. Validates tokens via JWT middleware and enforces roles (`ADMIN`/`SELLER`).
3.  **Database (Neon PostgreSQL):** Hosts the tables. The Express server executes raw SQL queries using the standard `pg` connection pool.

---

## 🗄️ Database Schema & Data Types

We use raw SQL commands to define tables under `api/initDb.js`. Key tables and data types are:

### 1. `users` Table
Stores authentication details.
*   `id`: `UUID` (Primary Key, defaults to `gen_random_uuid()`)
*   `email`: `VARCHAR(255)` (Unique index, used for authentication)
*   `password_hash`: `VARCHAR(255)` (Stored securely using `bcryptjs`)
*   `name`: `VARCHAR(255)` (Display name)
*   `role`: `VARCHAR(50)` (Defaults to `'SELLER'`, can be `'ADMIN'`)
*   `created_at`: `TIMESTAMP`

### 2. `products` Table
Stores chemical inventory.
*   `id`: `UUID` (Primary Key)
*   `sku`: `VARCHAR(255)` (Unique index, SKU identifier)
*   `name`: `VARCHAR(255)` (Product name)
*   `description`: `TEXT`
*   `dimension`: `VARCHAR(50)` (`WEIGHT`, `VOLUME`, or `COUNT`)
*   `base_unit`: `VARCHAR(50)` (Stored reference unit: `g`, `kg`, `mL`, `L`, or `items`)
*   `price_per_base_unit`: `DECIMAL(20, 8)` (Base price rate in INR)
*   `stock_quantity`: `DECIMAL(20, 8)` (Available stock in the base unit)
*   `created_at` & `updated_at`: `TIMESTAMP`

### 3. `orders` Table
Stores quotation headings.
*   `id`: `UUID` (Primary Key)
*   `user_id`: `UUID` (Foreign Key referencing `users(id)`)
*   `status`: `VARCHAR(50)` (`PENDING`, `APPROVED`, or `REJECTED`)
*   `total_price`: `DECIMAL(20, 8)` (Total order price in INR)
*   `created_at` & `updated_at`: `TIMESTAMP`

### 4. `order_items` Table
Stores lines of ordered items.
*   `id`: `UUID` (Primary Key)
*   `order_id`: `UUID` (Foreign Key referencing `orders(id)` with cascade deletion)
*   `product_id`: `UUID` (Foreign Key referencing `products(id)`)
*   `ordered_quantity`: `DECIMAL(20, 8)` (Quantity inputted by user in ordered unit)
*   `ordered_unit`: `VARCHAR(50)` (The unit selected by user)
*   `base_quantity`: `DECIMAL(20, 8)` (Quantity converted to product base unit)
*   `price_per_ordered_unit`: `DECIMAL(20, 8)` (Unit price scaled to ordered unit)
*   `item_total_price`: `DECIMAL(20, 8)` (Line total)

---

## ⚖️ Unit Storage & Conversion Strategy

To handle conversions between dimensions without physical dimensions mixing (e.g. preventing liters converting to kilograms), we categorize units into three group bounds:

| Dimension | Supported Units | Reference Multipliers |
| :--- | :--- | :--- |
| **WEIGHT** | `g`, `kg` | `1 kg = 1000 g` |
| **VOLUME** | `mL`, `L` | `1 L = 1000 mL` |
| **COUNT** | `items` | `1 item = 1 item` |

### Math Logic
All conversion math is defined under `api/utils/conversions.js` using `decimal.js`.

1.  **Stock Checking:** If a seller inputs `quantity` in `orderedUnit` for a product with `baseUnit`:
    $$\text{base\_quantity} = \text{ordered\_quantity} \times \text{CONVERSIONS}[\text{orderedUnit}][\text{baseUnit}]$$
    Example: Seller orders $500\text{ g}$ of a product with base unit $\text{kg}$.
    $$\text{base\_quantity} = 500 \times 0.001 = 0.5\text{ kg}$$
    If $0.5\text{ kg} > \text{product.stockQuantity}$, the checkout is blocked.

2.  **Price Scaling:** The price is stored per `base_unit`. To scale the rate to the user's selected unit:
    $$\text{price\_per\_ordered\_unit} = \text{price\_per\_base\_unit} \times \text{CONVERSIONS}[\text{orderedUnit}][\text{baseUnit}]$$
    Example: Product base is $\text{kg}$ with price $\text{₹}500.00$. User orders in $\text{g}$.
    $$\text{price\_per\_ordered\_unit} = 500 \times 0.001 = \text{₹}0.50 \text{ per gram}$$
    $$\text{item\_total\_price} = 500 \text{ grams} \times \text{₹}0.50 = \text{₹}250.00$$

---

## 💻 Local Setup Instructions

### Prerequisites
*   Node.js (v18+)
*   NPM
*   A running PostgreSQL instance (or Neon project database connection)

### Steps
1.  **Clone / Copy the codebase** to your workspace folder.
2.  **Install dependencies:**
    ```bash
    npm install
    ```
3.  **Setup environment variables:**
    Create a `.env` file in the root folder (or copy `.env.example`):
    ```env
    DATABASE_URL="postgresql://[username]:[password]@[host]/[dbname]?sslmode=require"
    JWT_SECRET="development-secret-key-321"
    PORT=3001
    ```
4.  **Initialize database tables:**
    Run the SQL DDL runner to build the tables in PostgreSQL:
    ```bash
    npm run db:init
    ```
5.  **Seed the database:**
    Insert the test credentials and default catalog products:
    ```bash
    npm run db:seed
    ```
6.  **Run in development mode:**
    Starts both the Vite React dev server (port 5173) and the Express backend server (port 3001) simultaneously:
    ```bash
    npm run dev
    ```
7.  Open your browser and navigate to `http://localhost:5173`.

---

## ⚡ Deployment to Vercel

The application is structured to deploy to Vercel as a single repository without CORS hassles. 

1.  **Upload the code** to a GitHub repository.
2.  Import the repository into Vercel.
3.  **Environment Variables:** Add `DATABASE_URL` and `JWT_SECRET` in Vercel settings.
4.  Vercel automatically detects the Vite config and deploys static assets from `/dist`. 
5.  Vercel hosts the `/api` directory serverless (running `/api/index.js`).
6.  **Database Migration on Cloud:** When deploying first, make sure to execute the table initialization on your Neon database (you can run `npm run db:init` locally pointing to your Neon database URL once).

---

## 🔑 Test Credentials & Verification

Use the following logins to test the systems:

### 1. Admin Agent
*   **Email:** `admin@aasamedchem.com`
*   **Password:** `admin123`
*   **What to test:**
    *   Add new products with dimensions (g, kg, mL, L, items).
    *   Edit existing product prices or stock.
    *   Monitor low stock alerts.
    *   Open "Verify Rates" drawer in incoming orders to audit conversion mathematics.
    *   Approve or reject orders.

### 2. Seller Agent
*   **Email:** `seller@aasamedchem.com`
*   **Password:** `seller123`
*   **What to test:**
    *   Search and filter chemical products by dimension.
    *   Select units in product card calculator (e.g. grams vs kilograms) to watch pricing adapt on keyup.
    *   Add items to cart.
    *   Submit a checkout order.
    *   Track pending/approved order states in history.

---

## 💡 How to Explain this Project to the Recruiter

If the recruiter asks you about the technical highlights of this project, you can outline these five key decisions:

1.  **Why Raw SQL (instead of Prisma/ORMs)?**
    *"I chose to write raw SQL using the standard `pg` client to demonstrate my direct database query competence. ORMs can mask query performance; writing raw JOIN queries and indexes shows I understand DDL schema initialization, parameter binding to prevent SQL Injection, and database performance optimization."*
2.  **How are floating-point errors prevented?**
    *"JavaScript's standard double-precision float math creates rounding errors (e.g. `0.1 + 0.2 === 0.30000000000000004`). In chemical inventories, these errors compound. I used PostgreSQL `DECIMAL(20, 8)` to store stock and rates, and used the `decimal.js` library for both frontend calculations and backend logic to guarantee exact precision."*
3.  **How is concurrency handled during checkout?**
    *"In a busy inventory, two sellers might check out the last 500g of a product at the exact same millisecond, leading to negative stock. To prevent this, I wrapped the checkout in a raw SQL transaction (`BEGIN/COMMIT`) and locked the queried product row using `SELECT ... FOR UPDATE` to block other reads/writes until the transaction commits or aborts."*
4.  **Auto-Restocking Business Logic:**
    *"Deducting stock during checkout reserves inventory for the order. However, if the quotation is rejected by the admin, that reserved stock must be released. I built transactional logic on the backend so that when an order's status transitions to `REJECTED`, the items are read and their base quantities are automatically added back into the product catalog stock."*
5.  **Single Vercel deployment deployment rewrites:**
    *"Instead of running frontend and backend on different hosting providers, I designed a single deployable structure. The `/api/*` requests rewrite to `/api/index.js` serverless function, and everything else fallbacks to `index.html`. This eliminates cross-origin preflight requests (CORS) and keeps hosting simple."*
