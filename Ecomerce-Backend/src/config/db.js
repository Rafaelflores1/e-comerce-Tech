const mysql = require('mysql2/promise');

// TiDB Cloud (plan Starter) exige TLS. En Docker/MySQL local se deja desactivado.
const ssl = process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined;

const pool = mysql.createPool({
  host:     process.env.DB_HOST,
  port:     process.env.DB_PORT || 3306,
  user:     process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  // Evita que TiDB/Render corten conexiones inactivas tras el "sleep" del plan gratuito.
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
  ...(ssl ? { ssl } : {}),
});

module.exports = pool;
