import { query } from '../db.js';
import { getDimensionForUnit } from '../utils/conversions.js';

/**
 * Retrieve products list using raw SQL. Supports optional search and dimension filters.
 */
export async function getProducts(req, res) {
  const { search, dimension } = req.query;

  try {
    let sql = 'SELECT id, sku, name, description, dimension, base_unit AS "baseUnit", price_per_base_unit AS "pricePerBaseUnit", stock_quantity AS "stockQuantity", created_at AS "createdAt", updated_at AS "updatedAt" FROM products';
    const params = [];
    const clauses = [];

    if (search) {
      clauses.push(`(name ILIKE $${params.length + 1} OR sku ILIKE $${params.length + 1})`);
      params.push(`%${search}%`);
    }

    if (dimension) {
      clauses.push(`dimension = $${params.length + 1}`);
      params.push(dimension);
    }

    if (clauses.length > 0) {
      sql += ' WHERE ' + clauses.join(' AND ');
    }

    sql += ' ORDER BY name ASC';

    const result = await query(sql, params);
    return res.json({ products: result.rows });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch products: ' + error.message });
  }
}

/**
 * Creates a new product. (Admin only)
 */
export async function createProduct(req, res) {
  const { sku, name, description, dimension, baseUnit, pricePerBaseUnit, stockQuantity } = req.body;

  if (!sku || !name || !dimension || !baseUnit || pricePerBaseUnit === undefined || stockQuantity === undefined) {
    return res.status(400).json({ error: 'Missing required product fields.' });
  }

  const expectedDimension = getDimensionForUnit(baseUnit);
  if (expectedDimension !== dimension) {
    return res.status(400).json({ error: `Unit '${baseUnit}' is not valid for dimension '${dimension}'.` });
  }

  try {
    // Check SKU uniqueness
    const checkResult = await query('SELECT id FROM products WHERE sku = $1', [sku]);
    if (checkResult.rows.length > 0) {
      return res.status(400).json({ error: `Product SKU '${sku}' already exists.` });
    }

    const insertResult = await query(
      `INSERT INTO products (sku, name, description, dimension, base_unit, price_per_base_unit, stock_quantity) 
       VALUES ($1, $2, $3, $4, $5, $6, $7) 
       RETURNING id, sku, name, description, dimension, base_unit AS "baseUnit", price_per_base_unit AS "pricePerBaseUnit", stock_quantity AS "stockQuantity"`,
      [sku, name, description || null, dimension, baseUnit, pricePerBaseUnit.toString(), stockQuantity.toString()]
    );

    return res.status(201).json({ 
      message: 'Product created successfully.', 
      product: insertResult.rows[0] 
    });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to create product: ' + error.message });
  }
}

/**
 * Updates an existing product. (Admin only)
 */
export async function updateProduct(req, res) {
  const { id } = req.params;
  const { sku, name, description, dimension, baseUnit, pricePerBaseUnit, stockQuantity } = req.body;

  try {
    // Check if product exists
    const prodCheck = await query('SELECT dimension, base_unit AS "baseUnit", sku FROM products WHERE id = $1', [id]);
    const product = prodCheck.rows[0];
    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    // Verify unit alignment if units or dimensions are updated
    const finalDimension = dimension !== undefined ? dimension : product.dimension;
    const finalBaseUnit = baseUnit !== undefined ? baseUnit : product.baseUnit;
    const expectedDimension = getDimensionForUnit(finalBaseUnit);

    if (expectedDimension !== finalDimension) {
      return res.status(400).json({ error: `Unit '${finalBaseUnit}' is not valid for dimension '${finalDimension}'.` });
    }

    // Verify SKU uniqueness if changing
    if (sku && sku !== product.sku) {
      const existingSku = await query('SELECT id FROM products WHERE sku = $1', [sku]);
      if (existingSku.rows.length > 0) {
        return res.status(400).json({ error: `Product SKU '${sku}' is already in use by another product.` });
      }
    }

    // Construct dynamic update statement
    const updateClauses = [];
    const params = [];

    const fields = { sku, name, description, dimension, base_unit: baseUnit, price_per_base_unit: pricePerBaseUnit, stock_quantity: stockQuantity };
    
    Object.keys(fields).forEach((key) => {
      const val = fields[key];
      if (val !== undefined) {
        params.push(val === '' && key === 'description' ? null : val.toString());
        updateClauses.push(`${key} = $${params.length}`);
      }
    });

    if (updateClauses.length === 0) {
      return res.json({ message: 'No updates provided.' });
    }

    // Add ID to params
    params.push(id);
    const sql = `UPDATE products SET ${updateClauses.join(', ')}, updated_at = CURRENT_TIMESTAMP 
                 WHERE id = $${params.length} 
                 RETURNING id, sku, name, description, dimension, base_unit AS "baseUnit", price_per_base_unit AS "pricePerBaseUnit", stock_quantity AS "stockQuantity"`;

    const updateResult = await query(sql, params);

    return res.json({ 
      message: 'Product updated successfully.', 
      product: updateResult.rows[0] 
    });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to update product: ' + error.message });
  }
}

/**
 * Deletes a product. (Admin only)
 */
export async function deleteProduct(req, res) {
  const { id } = req.params;

  try {
    const result = await query('DELETE FROM products WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    return res.json({ message: 'Product deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to delete product: ' + error.message });
  }
}
