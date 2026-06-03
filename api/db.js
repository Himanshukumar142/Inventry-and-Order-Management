import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

// Connection pool configured for Neon PostgreSQL (SSL enabled)
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false // Crucial for Neon cloud databases
  }
});

/**
 * Utility function to run SQL queries in a simple way.
 */
export const query = (text, params) => pool.query(text, params);
