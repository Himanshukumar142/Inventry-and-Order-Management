import { pool } from './db.js';

async function initDb() {
  console.log('[Database] Starting database initialization...');
  
  try {
    // 1. Create Users Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL DEFAULT 'SELLER',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('[Database] Verified "users" table.');

    // 2. Create Products Table (using DECIMAL(20, 8) for prices & quantities)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS products (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        sku VARCHAR(255) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        dimension VARCHAR(50) NOT NULL,
        base_unit VARCHAR(50) NOT NULL,
        price_per_base_unit DECIMAL(20, 8) NOT NULL,
        stock_quantity DECIMAL(20, 8) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('[Database] Verified "products" table.');

    // 3. Create Orders (Quotations) Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
        total_price DECIMAL(20, 8) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('[Database] Verified "orders" table.');

    // 4. Create Order Items Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
        ordered_quantity DECIMAL(20, 8) NOT NULL,
        ordered_unit VARCHAR(50) NOT NULL,
        base_quantity DECIMAL(20, 8) NOT NULL,
        price_per_ordered_unit DECIMAL(20, 8) NOT NULL,
        item_total_price DECIMAL(20, 8) NOT NULL
      );
    `);
    console.log('[Database] Verified "order_items" table.');

    console.log('[Database] Database tables initialized successfully.');
  } catch (error) {
    console.error('[Database] Failed to initialize database:', error);
  } finally {
    // End the pool so the CLI script exits cleanly
    await pool.end();
  }
}

initDb();
