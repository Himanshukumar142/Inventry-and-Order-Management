import Decimal from 'decimal.js';
import { pool, query } from '../db.js';
import { areUnitsCompatible, convertQuantity } from '../utils/conversions.js';

/**
 * Places a new order/quotation using a raw SQL transaction.
 * Row locks products using FOR UPDATE to prevent race conditions.
 */
export async function placeOrder(req, res) {
  const { items } = req.body;
  const userId = req.user.id;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Order must contain at least one product item.' });
  }

  // Obtain a dedicated client from the pool to execute a transaction
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Create the main order record first with placeholder price (0)
    const orderInsert = await client.query(
      'INSERT INTO orders (user_id, status, total_price) VALUES ($1, \'PENDING\', 0) RETURNING id',
      [userId]
    );
    const orderId = orderInsert.rows[0].id;

    let orderTotalPrice = new Decimal(0);
    const itemsCreated = [];

    // 2. Loop through each item to validate, deduct stock, and calculate prices
    for (const item of items) {
      const { productId, orderedQuantity, orderedUnit } = item;

      if (!productId || orderedQuantity === undefined || !orderedUnit) {
        throw new Error('Invalid item parameters: productId, orderedQuantity, and orderedUnit are required.');
      }

      const quantityDecimal = new Decimal(orderedQuantity);
      if (quantityDecimal.lte(0)) {
        throw new Error('Quantity must be greater than zero.');
      }

      // Lock the product row FOR UPDATE to prevent concurrent modifications
      const productResult = await client.query(
        'SELECT id, name, sku, base_unit AS "baseUnit", price_per_base_unit AS "pricePerBaseUnit", stock_quantity AS "stockQuantity" FROM products WHERE id = $1 FOR UPDATE',
        [productId]
      );
      const product = productResult.rows[0];

      if (!product) {
        throw new Error(`Product with ID '${productId}' not found.`);
      }

      // Check unit compatibility
      if (!areUnitsCompatible(orderedUnit, product.baseUnit)) {
        throw new Error(`Incompatible unit: cannot order ${product.name} in '${orderedUnit}' (base unit is '${product.baseUnit}').`);
      }

      // Convert quantity to base unit
      const baseQuantity = convertQuantity(quantityDecimal, orderedUnit, product.baseUnit);

      // Verify stock
      const currentStock = new Decimal(product.stockQuantity);
      if (currentStock.lt(baseQuantity)) {
        throw new Error(`Insufficient stock for '${product.name}'. Available: ${currentStock.toString()} ${product.baseUnit}, Requested: ${baseQuantity.toString()} ${product.baseUnit} (${quantityDecimal.toString()} ${orderedUnit}).`);
      }

      // Price math
      const conversionMultiplier = convertQuantity(new Decimal(1), orderedUnit, product.baseUnit);
      const pricePerOrderedUnit = new Decimal(product.pricePerBaseUnit).mul(conversionMultiplier);
      const itemTotalPrice = quantityDecimal.mul(pricePerOrderedUnit);

      orderTotalPrice = orderTotalPrice.add(itemTotalPrice);

      // Deduct stock in database
      const updatedStock = currentStock.sub(baseQuantity);
      await client.query(
        'UPDATE products SET stock_quantity = $1 WHERE id = $2',
        [updatedStock.toString(), productId]
      );

      // Insert OrderItem
      const itemInsert = await client.query(
        `INSERT INTO order_items (order_id, product_id, ordered_quantity, ordered_unit, base_quantity, price_per_ordered_unit, item_total_price) 
         VALUES ($1, $2, $3, $4, $5, $6, $7) 
         RETURNING id, product_id, ordered_quantity, ordered_unit, base_quantity, price_per_ordered_unit, item_total_price`,
        [orderId, productId, quantityDecimal.toString(), orderedUnit, baseQuantity.toString(), pricePerOrderedUnit.toString(), itemTotalPrice.toString()]
      );

      const createdItem = itemInsert.rows[0];
      createdItem.product = product;
      itemsCreated.push(createdItem);
    }

    // 3. Update the main order total price
    await client.query(
      'UPDATE orders SET total_price = $1 WHERE id = $2',
      [orderTotalPrice.toString(), orderId]
    );

    await client.query('COMMIT');

    return res.status(201).json({
      message: 'Quotation/Order placed successfully.',
      order: {
        id: orderId,
        userId,
        status: 'PENDING',
        totalPrice: orderTotalPrice.toString(),
        items: itemsCreated
      }
    });
  } catch (error) {
    await client.query('ROLLBACK');
    return res.status(400).json({ error: error.message });
  } finally {
    client.release();
  }
}

/**
 * Retrieves orders.
 * Admin views all orders. Seller views their own.
 */
export async function getOrders(req, res) {
  const userId = req.user.id;
  const userRole = req.user.role;

  try {
    // 1. Fetch orders
    let ordersSql = `
      SELECT o.id, o.user_id AS "userId", o.status, o.total_price AS "totalPrice", o.created_at AS "createdAt",
             u.name AS "userName", u.email AS "userEmail"
      FROM orders o
      JOIN users u ON o.user_id = u.id
    `;
    const params = [];

    if (userRole !== 'ADMIN') {
      ordersSql += ' WHERE o.user_id = $1';
      params.push(userId);
    }

    ordersSql += ' ORDER BY o.created_at DESC';

    const ordersResult = await query(ordersSql, params);
    const orders = ordersResult.rows;

    if (orders.length === 0) {
      return res.json({ orders: [] });
    }

    // 2. Fetch items for all fetched orders to avoid N+1 queries
    const orderIds = orders.map(o => o.id);
    const itemsResult = await query(
      `SELECT oi.id, oi.order_id AS "orderId", oi.product_id AS "productId", 
              oi.ordered_quantity AS "orderedQuantity", oi.ordered_unit AS "orderedUnit", 
              oi.base_quantity AS "baseQuantity", oi.price_per_ordered_unit AS "pricePerOrderedUnit", 
              oi.item_total_price AS "itemTotalPrice",
              p.name AS "productName", p.sku AS "productSku", p.price_per_base_unit AS "pricePerBaseUnit", p.base_unit AS "baseUnit"
       FROM order_items oi
       JOIN products p ON oi.product_id = p.id
       WHERE oi.order_id = ANY($1)`,
      [orderIds]
    );

    const items = itemsResult.rows;

    // 3. Group items by order
    const ordersWithItems = orders.map((o) => {
      const orderItems = items
        .filter(item => item.orderId === o.id)
        .map(item => ({
          id: item.id,
          productId: item.productId,
          orderedQuantity: item.orderedQuantity,
          orderedUnit: item.orderedUnit,
          baseQuantity: item.baseQuantity,
          pricePerOrderedUnit: item.pricePerOrderedUnit,
          itemTotalPrice: item.itemTotalPrice,
          product: {
            name: item.productName,
            sku: item.productSku,
            pricePerBaseUnit: item.pricePerBaseUnit,
            baseUnit: item.baseUnit
          }
        }));

      return {
        id: o.id,
        userId: o.userId,
        status: o.status,
        totalPrice: o.totalPrice,
        createdAt: o.createdAt,
        user: {
          name: o.userName,
          email: o.userEmail
        },
        items: orderItems
      };
    });

    return res.json({ orders: ordersWithItems });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch orders: ' + error.message });
  }
}

/**
 * Updates order status (APPROVED / REJECTED).
 * Restocks products dynamically on REJECTED.
 */
export async function updateOrderStatus(req, res) {
  const { id } = req.params;
  const { status } = req.body;

  if (!['APPROVED', 'REJECTED'].includes(status)) {
    return res.status(400).json({ error: "Invalid status. Must be 'APPROVED' or 'REJECTED'." });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Fetch order details
    const orderResult = await client.query(
      'SELECT id, status FROM orders WHERE id = $1 FOR UPDATE',
      [id]
    );
    const order = orderResult.rows[0];

    if (!order) {
      throw new Error('Order not found.');
    }

    if (order.status !== 'PENDING') {
      throw new Error(`Order has already been processed with status: ${order.status}`);
    }

    // 2. Restock products if rejected
    if (status === 'REJECTED') {
      const itemsResult = await client.query(
        'SELECT product_id AS "productId", base_quantity AS "baseQuantity" FROM order_items WHERE order_id = $1',
        [id]
      );

      for (const item of itemsResult.rows) {
        const prodResult = await client.query(
          'SELECT id, stock_quantity AS "stockQuantity" FROM products WHERE id = $1 FOR UPDATE',
          [item.productId]
        );
        const product = prodResult.rows[0];

        if (product) {
          const currentStock = new Decimal(product.stockQuantity);
          const restockQuantity = new Decimal(item.baseQuantity);
          const restoredStock = currentStock.add(restockQuantity);

          await client.query(
            'UPDATE products SET stock_quantity = $1 WHERE id = $2',
            [restoredStock.toString(), item.productId]
          );
        }
      }
    }

    // 3. Update order status
    const updateResult = await client.query(
      'UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING id, status, total_price AS "totalPrice"',
      [status, id]
    );

    await client.query('COMMIT');

    return res.json({
      message: `Order status updated to ${status} successfully.`,
      order: updateResult.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    return res.status(400).json({ error: error.message });
  } finally {
    client.release();
  }
}
