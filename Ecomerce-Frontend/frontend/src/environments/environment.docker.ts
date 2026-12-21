// Entorno usado por la imagen Docker: el mismo origen sirve la app y hace de proxy
// de /api y /uploads-imagen hacia el backend (ver nginx.conf).
export const environment = {
  apiUrl: '/api',
  serverUrl: '',
};
