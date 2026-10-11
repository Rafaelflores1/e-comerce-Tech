function errorMiddleware(err, req, res, next) {
  console.error(`[${req.method}] ${req.originalUrl} ->`, err);

  let status = err.status || 500;

  if (err.code === 'ER_DUP_ENTRY') status = 409;
  if (err.name === 'MulterError') status = 400;

  let message;
  if (process.env.NODE_ENV === 'production') {
    const known = {
      ER_DUP_ENTRY: 'Ya existe un registro con esos datos',
      MulterError: 'Error al subir el archivo',
      'entity.parse.failed': 'El cuerpo de la petición no es JSON válido',
    };
    message = err.expose ? err.message : (known[err.code || err.type] || 'Error interno del servidor');
  } else {
    message = err.message || 'Error interno del servidor';
  }

  res.status(status).json({ error: message });
}

module.exports = errorMiddleware;
