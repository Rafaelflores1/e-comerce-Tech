# Despliegue: Netlify (Frontend) + Railway (Backend)

## 1) Crear variables en Railway (Backend)
En Railway → Variables:
- NODE_ENV = production
- PORT = 3000 (o dejar que Railway lo asigne; usa process.env.PORT)
- JWT_SECRET = generar con: `openssl rand -hex 64` (mín. 32 caracteres)
- DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASS = credenciales de tu MySQL (ClearDB/Aiven/PlanetScale/TiDB/tu propio)
- FRONTEND_URL = https://TU-DOMINIO-NETLIFY.netlify.app

Nota: En servidor.js ya se valida JWT_SECRET (fuerza >=32 en producción).

## 2) Desplegar Backend en Railway
1. Conectar repo GitHub (rama master/main).
2. Root Directory: `Ecomerce-Backend`
3. Build/Start: usa `npm start` (server.js). Node >=20 <21 fijado en engines.
4. Copiar la URL pública (https://xxxxx.up.railway.app).

## 3) Configurar Frontend (Netlify)
1. En `Ecomerce-Frontend/frontend/src/environments/environment.prod.ts` cambia `TU_APP_RAILWAY` por la URL de Railway (sin barra final).
   Ej.: `https://mi-app-tfm.up.railway.app`
2. Commit + push.
3. Netlify → Import repo → Base directory: `Ecomerce-Frontend/frontend`
   - Build command: `npm run build -- --configuration production`
   - Publish directory: `dist/TFM_UNIR/browser`
   (netlify.toml ya lo incluye)

## 4) Pruebas post-despliegue
- Backend: `https://<railway>/api/docs` (Swagger)
- Login con usuarios existentes (tokens viejos no sirven si rotaste JWT_SECRET)
- Subidas de imágenes: guardadas en `uploads-imagen/` (disco efímero en Railway → se pierden en redeploys). Es aceptable para TFM/demo.
- Revisar CORS: FRONTEND_URL debe coincidir exactamente con el dominio Netlify (sin slash).

## Notas
- Angular zoneless: la app no usa zone.js; los componentes mutan estado en subscribe() con `ChangeDetectorRef.detectChanges()` (corregido en páginas de moderación).
- Rate limiter auth: 20 req/15 min (register+login). Para seeds/tests usar SQL directo.
- SQL: `incidents` y `notifications` añadidas (BBDD.sql actualizado).
