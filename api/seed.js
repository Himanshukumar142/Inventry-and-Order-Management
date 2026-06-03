import bcrypt from 'bcryptjs';
import { pool } from './db.js';

async function seed() {
  console.log('[Seeder] Starting database seeding...');

  try {
    
    const adminEmail = 'admin@aasamedchem.com';
    const adminCheck = await pool.query('SELECT id FROM users WHERE email = $1', [adminEmail]);
    if (adminCheck.rows.length === 0) {
      const passwordHash = await bcrypt.hash('admin123', 10);
      await pool.query(
        'INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, $4)',
        [adminEmail, passwordHash, 'Dr. Sarah (Admin)', 'ADMIN']
      );
      console.log(`[Seeder] Created Admin user: ${adminEmail} (password: admin123)`);
    } else {
      console.log('[Seeder] Admin user already exists.');
    }

    
    const sellerEmail = 'seller@aasamedchem.com';
    const sellerCheck = await pool.query('SELECT id FROM users WHERE email = $1', [sellerEmail]);
    if (sellerCheck.rows.length === 0) {
      const passwordHash = await bcrypt.hash('seller123', 10);
      await pool.query(
        'INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, $4)',
        [sellerEmail, passwordHash, 'Rajesh Kumar (Seller)', 'SELLER']
      );
      console.log(`[Seeder] Created Seller user: ${sellerEmail} (password: seller123)`);
    } else {
      console.log('[Seeder] Seller user already exists.');
    }

    
    const products = [
      {
        sku: 'CHEM-ETH-L',
        name: 'Ethanol (99.8% Pure)',
        description: 'Industrial and laboratory grade pure ethanol solvent.',
        dimension: 'VOLUME',
        baseUnit: 'L',
        pricePerBaseUnit: '450.00000000', 
        stockQuantity: '1200.00000000'    
      },
      {
        sku: 'CHEM-SOD-KG',
        name: 'Sodium Chloride (Analytical Grade)',
        description: 'High-purity NaCl for buffer preparation and laboratory assays.',
        dimension: 'WEIGHT',
        baseUnit: 'kg',
        pricePerBaseUnit: '180.00000000', 
        stockQuantity: '500.00000000'     
      },
      {
        sku: 'CHEM-ASP-G',
        name: 'Acetylsalicylic Acid (Aspirin Powder)',
        description: 'Active Pharmaceutical Ingredient (API) powder.',
        dimension: 'WEIGHT',
        baseUnit: 'g',
        pricePerBaseUnit: '4.50000000',   
        stockQuantity: '25000.00000000'   
      },
      {
        sku: 'CHEM-ACE-ML',
        name: 'Acetone (HPLC Grade)',
        description: 'High-precision chromatography solvent.',
        dimension: 'VOLUME',
        baseUnit: 'mL',
        pricePerBaseUnit: '0.85000000',   
        stockQuantity: '50000.00000000'   
      },
      {
        sku: 'CHEM-GLA-PCS',
        name: 'Borosilicate Glass Beaker (250mL)',
        description: 'Heat-resistant labware for mixing and heating chemical liquids.',
        dimension: 'COUNT',
        baseUnit: 'items',
        pricePerBaseUnit: '220.00000000', 
        stockQuantity: '150.00000000'     
      },
      {
        sku: 'CHEM-PIP-PCS',
        name: 'Graduated Pipettes (10mL)',
        description: 'Precise volume transfer pipettes made of soda-lime glass.',
        dimension: 'COUNT',
        baseUnit: 'items',
        pricePerBaseUnit: '110.00000000', 
        stockQuantity: '80.00000000'      
      }
    ];

    for (const p of products) {
      const prodCheck = await pool.query('SELECT id FROM products WHERE sku = $1', [p.sku]);
      if (prodCheck.rows.length === 0) {
        await pool.query(
          `INSERT INTO products (sku, name, description, dimension, base_unit, price_per_base_unit, stock_quantity) 
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [p.sku, p.name, p.description, p.dimension, p.baseUnit, p.pricePerBaseUnit, p.stockQuantity]
        );
        console.log(`[Seeder] Created product SKU: ${p.sku} (${p.name})`);
      } else {
        
        await pool.query(
          'UPDATE products SET price_per_base_unit = $1, stock_quantity = $2, updated_at = CURRENT_TIMESTAMP WHERE sku = $3',
          [p.pricePerBaseUnit, p.stockQuantity, p.sku]
        );
        console.log(`[Seeder] Reset stock & price for SKU: ${p.sku}`);
      }
    }

    console.log('[Seeder] Database seeding completed successfully.');
  } catch (error) {
    console.error('[Seeder] Error during database seeding:', error);
  } finally {
    await pool.end();
  }
}

seed();
