function errorMiddleware(err, req, res, next) {
  const status = err.status || 500;
  const message = err.message || 'Error interno del servidor';

  if (process.env.NODE_ENV !== 'production') {
    console.error(`[${req.method}] ${req.originalUrl} ->`, err);
  }

  res.status(status).json({ error: message });
}

module.exports = errorMiddleware;
