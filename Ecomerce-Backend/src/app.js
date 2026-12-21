const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');
const errorMiddleware = require('./middlewares/error.middleware');

const app = express();

// El backend corre detrás del proxy de Nginx (frontend en el mismo compose)
app.set('trust proxy', 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:4200')
  .split(',')
  .map((origin) => origin.trim());
app.use(cors({ origin: allowedOrigins }));

app.use(express.json());

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Inténtalo de nuevo más tarde' },
});

app.use('/uploads-imagen', express.static(path.join(__dirname, '../uploads-imagen')));

// Swagger UI usa scripts/estilos inline: relajamos su CSP solo en /api/docs
app.use(
  '/api/docs',
  (req, res, next) => {
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'"
    );
    next();
  },
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec)
);

app.use('/api/auth', authLimiter, require('./routes/auth.routes'));
app.use('/api/items',      require('./routes/items.routes'));
app.use('/api/items',     require('./routes/photos.routes'));
app.use('/api/users',      require('./routes/users.routes'));
app.use('/api/categories', require('./routes/categories.routes'));
app.use('/api/favorites',  require('./routes/favorites.routes'));
app.use('/api/messages',   require('./routes/messages.routes'));
app.use('/api/brands',        require('./routes/brands.routes'));
// app.use('/api/conversations', require('./routes/conversations.routes'));
app.use('/api/reports',       require('./routes/reports.routes'));
app.use('/api/incidents',     require('./routes/incidents.routes'));
app.use('/api/notifications', require('./routes/notifications.routes'));
app.use('/api/admin/stats',   require('./routes/stats.routes'));
// app.use('/api/valuations',    require('./routes/valuations.routes'));

app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

app.use(errorMiddleware);

module.exports = app;
