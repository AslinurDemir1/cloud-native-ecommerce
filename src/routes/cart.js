const express = require('express');
const { pool } = require('../config/database');

const router = express.Router();

router.get('/:sessionId', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT ci.id, ci.quantity, p.id AS product_id, p.name, p.price,
              (ci.quantity * p.price) AS line_total
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.session_id = $1`,
      [req.params.sessionId]
    );

    const total = rows.reduce((sum, item) => sum + parseFloat(item.line_total), 0);
    res.json({ items: rows, total: total.toFixed(2) });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  const { sessionId, productId, quantity = 1 } = req.body;

  if (!sessionId || !productId) {
    return res.status(400).json({ error: { message: 'sessionId ve productId gerekli' } });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const stockCheck = await client.query(
      'SELECT stock FROM products WHERE id = $1 FOR UPDATE',
      [productId]
    );
    if (stockCheck.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: { message: 'Ürün bulunamadı' } });
    }

    await client.query(
      `INSERT INTO cart_items (session_id, product_id, quantity)
       VALUES ($1, $2, $3)
       ON CONFLICT (session_id, product_id)
       DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity`,
      [sessionId, productId, quantity]
    );

    await client.query('COMMIT');
    res.status(201).json({ message: 'Sepete eklendi' });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

router.delete('/:sessionId/:productId', async (req, res, next) => {
  try {
    await pool.query(
      'DELETE FROM cart_items WHERE session_id = $1 AND product_id = $2',
      [req.params.sessionId, req.params.productId]
    );
    res.json({ message: 'Sepetten kaldırıldı' });
  } catch (err) {
    next(err);
  }
});

router.put('/:sessionId/:productId', async (req, res, next) => {
  const { quantity } = req.body;
  const { sessionId, productId } = req.params;

  if (!quantity || quantity < 1) {
    await pool.query(
      'DELETE FROM cart_items WHERE session_id = $1 AND product_id = $2',
      [sessionId, productId]
    );
    return res.json({ message: 'Sepetten kaldırıldı' });
  }

  try {
    const stockCheck = await pool.query('SELECT stock FROM products WHERE id = $1', [productId]);
    if (stockCheck.rows.length === 0) {
      return res.status(404).json({ error: { message: 'Ürün bulunamadı' } });
    }
    if (stockCheck.rows[0].stock < quantity) {
      return res.status(400).json({ error: { message: 'Yetersiz stok' } });
    }

    const result = await pool.query(
      `UPDATE cart_items SET quantity = $3
       WHERE session_id = $1 AND product_id = $2 RETURNING id`,
      [sessionId, productId, quantity]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: { message: 'Sepet kalemi bulunamadı' } });
    }
    res.json({ message: 'Sepet güncellendi' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
