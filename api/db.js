import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const isLocal = process.env.DATABASE_URL && (
  process.env.DATABASE_URL.includes('localhost') || 
  process.env.DATABASE_URL.includes('127.0.0.1')
);

// Connection pool configured dynamically: SSL off for local, SSL on for Neon
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isLocal ? false : {
    rejectUnauthorized: false // Crucial for Neon cloud databases
  }
});

/**
 * Utility function to run SQL queries in a simple way.
 */
export const query = (text, params) => pool.query(text, params);
