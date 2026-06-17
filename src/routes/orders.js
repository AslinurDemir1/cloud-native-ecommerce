const express = require('express');
const { pool } = require('../config/database');

const router = express.Router();

router.post('/', async (req, res, next) => {
  const { sessionId } = req.body;
  if (!sessionId) {
    return res.status(400).json({ error: { message: 'sessionId gerekli' } });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const cartResult = await client.query(
      `SELECT ci.product_id, ci.quantity, p.price, p.stock, p.name
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.session_id = $1
       FOR UPDATE OF p`,
      [sessionId]
    );

    if (cartResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: { message: 'Sepet boş' } });
    }

    for (const item of cartResult.rows) {
      if (item.stock < item.quantity) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          error: { message: `Yetersiz stok: ${item.name}` },
        });
      }
    }

    const total = cartResult.rows.reduce(
      (sum, item) => sum + item.quantity * parseFloat(item.price),
      0
    );

    const orderResult = await client.query(
      `INSERT INTO orders (session_id, total_amount, status)
       VALUES ($1, $2, 'confirmed') RETURNING id`,
      [sessionId, total]
    );
    const orderId = orderResult.rows[0].id;

    for (const item of cartResult.rows) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price)
         VALUES ($1, $2, $3, $4)`,
        [orderId, item.product_id, item.quantity, item.price]
      );
      await client.query(
        'UPDATE products SET stock = stock - $1 WHERE id = $2',
        [item.quantity, item.product_id]
      );
    }

    await client.query('DELETE FROM cart_items WHERE session_id = $1', [sessionId]);
    await client.query('COMMIT');

    res.status(201).json({
      order: { id: orderId, total_amount: total.toFixed(2), status: 'confirmed' },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const orderResult = await pool.query(
      'SELECT id, session_id, total_amount, status, created_at FROM orders WHERE id = $1',
      [req.params.id]
    );
    if (orderResult.rows.length === 0) {
      return res.status(404).json({ error: { message: 'Sipariş bulunamadı' } });
    }

    const itemsResult = await pool.query(
      `SELECT oi.quantity, oi.unit_price, p.name
       FROM order_items oi
       JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = $1`,
      [req.params.id]
    );

    res.json({ order: orderResult.rows[0], items: itemsResult.rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
