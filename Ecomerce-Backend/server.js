require('dotenv').config();
const app = require('./src/app');
const pool = require('./src/config/db');

function validateJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret === 'change_this_secret' || secret.includes(' ')) {
    console.error('FATAL: JWT_SECRET no configurado. Genera uno con: openssl rand -hex 64');
    process.exit(1);
  }
  const weak = process.env.NODE_ENV === 'production' && secret.length < 32;
  if (weak) {
    console.error('FATAL: JWT_SECRET demasiado corto (mínimo 32 caracteres en producción)');
    process.exit(1);
  }
}

validateJwtSecret();

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

function shutdown(signal) {
  console.log(`${signal} recibido, cerrando servidor...`);
  const forceExit = setTimeout(() => {
    console.error('Forzando cierre por timeout');
    process.exit(1);
  }, 10000);
  forceExit.unref();

  server.close(async () => {
    try {
      await pool.end();
    } finally {
      process.exit(0);
    }
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  console.error('UnhandledRejection:', reason);
  if (process.env.NODE_ENV === 'production') {
    shutdown('unhandledRejection');
  }
});
