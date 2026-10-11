const pool = require('../config/db');

async function findAll({ status } = {}) {
  const where = status ? 'WHERE inc.status = ?' : "WHERE inc.status IN ('open', 'in_review')";
  const params = status ? [status] : [];

  const [rows] = await pool.query(
    `SELECT inc.id, inc.subject, inc.description, inc.status, inc.created_at, inc.resolved_at,
            inc.item_id, it.title AS item_title,
            inc.buyer_id, b.username AS buyer_username,
            inc.seller_id, s.username AS seller_username,
            inc.moderator_id, m.username AS moderator_username,
            inc.resolution_note
     FROM incidents inc
     JOIN items it ON it.id = inc.item_id
     JOIN users b ON b.id = inc.buyer_id
     JOIN users s ON s.id = inc.seller_id
     LEFT JOIN users m ON m.id = inc.moderator_id
     ${where}
     ORDER BY inc.created_at DESC`,
    params
  );
  return rows;
}

async function findById(id) {
  const [rows] = await pool.query(
    `SELECT inc.id, inc.subject, inc.description, inc.status, inc.created_at, inc.resolved_at,
            inc.item_id, it.title AS item_title, it.price AS item_price,
            inc.buyer_id, b.username AS buyer_username,
            inc.seller_id, s.username AS seller_username,
            inc.moderator_id, m.username AS moderator_username,
            inc.resolution_note
     FROM incidents inc
     JOIN items it ON it.id = inc.item_id
     JOIN users b ON b.id = inc.buyer_id
     JOIN users s ON s.id = inc.seller_id
     LEFT JOIN users m ON m.id = inc.moderator_id
     WHERE inc.id = ?`,
    [id]
  );
  return rows[0] || null;
}

async function create({ item_id, buyer_id, seller_id, subject, description }) {
  const [result] = await pool.query(
    'INSERT INTO incidents (item_id, buyer_id, seller_id, subject, description) VALUES (?, ?, ?, ?, ?)',
    [item_id, buyer_id, seller_id, subject, description || null]
  );
  return result.insertId;
}

async function resolve(id, { moderator_id, resolution_note, status }) {
  const [result] = await pool.query(
    'UPDATE incidents SET moderator_id = ?, resolution_note = ?, status = ?, resolved_at = NOW() WHERE id = ?',
    [moderator_id, resolution_note || null, status, id]
  );
  return result.affectedRows > 0;
}

async function updateStatus(id, status) {
  const valid = ['open', 'in_review'];
  const st = valid.includes(status) ? status : 'open';
  const [result] = await pool.query(
    'UPDATE incidents SET status = ? WHERE id = ?',
    [st, id]
  );
  return result.affectedRows > 0;
}

module.exports = { findAll, findById, create, resolve, updateStatus };