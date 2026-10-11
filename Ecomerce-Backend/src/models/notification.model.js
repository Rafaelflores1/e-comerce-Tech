const pool = require('../config/db');

async function findAllByRecipient(recipientId) {
  const [rows] = await pool.query(
    `SELECT n.id, n.subject, n.message, n.is_read, n.created_at,
            u.username AS sender_username, u.role AS sender_role
     FROM notifications n
     LEFT JOIN users u ON u.id = n.sender_id
     WHERE n.recipient_id = ?
     ORDER BY n.created_at DESC`,
    [recipientId]
  );
  return rows;
}

async function countUnread(recipientId) {
  const [[row]] = await pool.query(
    'SELECT COUNT(*) AS unread FROM notifications WHERE recipient_id = ? AND is_read = FALSE',
    [recipientId]
  );
  return row.unread;
}

async function create({ recipient_id, sender_id, subject, message }) {
  const [result] = await pool.query(
    'INSERT INTO notifications (recipient_id, sender_id, subject, message) VALUES (?, ?, ?, ?)',
    [recipient_id, sender_id || null, subject, message]
  );
  return result.insertId;
}

async function markAsRead(id, recipientId) {
  const [result] = await pool.query(
    'UPDATE notifications SET is_read = TRUE WHERE id = ? AND recipient_id = ?',
    [id, recipientId]
  );
  return result.affectedRows > 0;
}

module.exports = { findAllByRecipient, countUnread, create, markAsRead };