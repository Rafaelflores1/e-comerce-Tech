/*
 * Importa el esquema y los datos de prueba en una base MySQL / TiDB Cloud vacía.
 *
 * Uso desde Ecomerce-Backend:
 *   DB_HOST=... DB_USER=... DB_PASS=... DB_NAME=... node scripts/import-sql.js
 * O, si ya copiaste .env.demo.example a .env:
 *   node scripts/import-sql.js
 */
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const required = ['DB_HOST', 'DB_USER', 'DB_PASS', 'DB_NAME'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Faltan variables de entorno: ${missing.join(', ')}`);
  process.exit(1);
}

function prepareSql(file) {
  const source = fs.readFileSync(path.join(__dirname, '..', 'db', file), 'utf8');

  // Nos conectamos directamente a DB_NAME: eliminamos lo que crea/elige la BD
  // y lo que vacía tablas (la base debe estar vacía la primera vez).
  return source
    .replace(/^\s*DROP DATABASE[^;]*;/gim, '')
    .replace(/^\s*CREATE DATABASE[^;]*;/gim, '')
    .replace(/^\s*USE\s+[^;]*;/gim, '')
    .replace(/^\s*SET FOREIGN_KEY_CHECKS\s*=\s*\d+\s*;/gim, '')
    .replace(/^\s*TRUNCATE TABLE[^;]*;/gim, '');
}

(async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    multipleStatements: true,
    ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: false } } : {}),
  });

  try {
    console.log(`Importando esquema en ${process.env.DB_NAME}...`);
    await connection.query(prepareSql('BBDD.sql'));

    console.log('Importando datos de prueba...');
    await connection.query(prepareSql('seed_data.sql'));

    const [rows] = await connection.query(
      'SELECT (SELECT COUNT(*) FROM users) AS users, ' +
        '(SELECT COUNT(*) FROM items) AS items, ' +
        '(SELECT COUNT(*) FROM categories) AS categories'
    );
    const { users, items, categories } = rows[0];
    console.log(`Listo: ${users} usuarios, ${items} artículos y ${categories} categorías.`);
  } finally {
    await connection.end();
  }
})().catch((error) => {
  console.error('Error al importar la base de datos:', error.message);
  process.exit(1);
});
