/*
 * Genera environment.cloud.generated.ts con la URL pública del backend.
 * Cloudflare Pages / Netlify ejecutan este script antes de compilar:
 *   BACKEND_URL=https://tu-api.onrender.com npm run build:cloud
 */
const fs = require('fs');
const path = require('path');

const raw = process.env.BACKEND_URL;
if (!raw) {
  console.error('Falta BACKEND_URL. Ejemplo: BACKEND_URL=https://tfm-unir-api.onrender.com npm run build:cloud');
  process.exit(1);
}

const base = raw.trim().replace(/\/+$/, '');
if (!/^https:\/\/[^\s/]+/.test(base)) {
  console.error(`BACKEND_URL debe ser una URL HTTPS pública. Valor recibido: ${base}`);
  process.exit(1);
}

const target = path.join(__dirname, '..', 'src', 'environments', 'environment.cloud.generated.ts');
const content =
  '// Generado automáticamente durante el build. No editar a mano.\n' +
  'export const environment = {\n' +
  `  apiUrl: '${base}/api',\n` +
  `  serverUrl: '${base}',\n` +
  '};\n';

fs.writeFileSync(target, content, 'utf8');
console.log(`Frontend configurado contra ${base}`);
