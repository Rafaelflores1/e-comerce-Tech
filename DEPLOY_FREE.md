# Publicar la demo gratis para LinkedIn

`http://localhost:8080` solo funciona en tu ordenador. Para que un reclutador pueda abrir el proyecto necesitas una URL pública con HTTPS. Esta guía despliega el proyecto **sin coste**:

| Capa | Servicio | URL resultante |
|---|---|---|
| Frontend (Angular) | Cloudflare Pages | `https://tfm-unir-demo.pages.dev` |
| Backend (Express) | Render (Web Service Free) | `https://tfm-unir-api.onrender.com` |
| Base de datos | TiDB Cloud Starter (MySQL compatible) | endpoint público con TLS de TiDB |

> El plan gratuito de Render duerme el backend tras 15 min sin peticiones; el primer acceso tarda ~1 min. Hay una forma de evitarlo al final de esta guía.

---

## 0. Subir el código a GitHub

El repo ya tiene `origin`:

```bash
git add .
git commit -m "chore: preparar despliegue gratuito para demo pública"
git push origin master
```

---

## 1. Base de datos gratuita (TiDB Cloud Starter)

1. Entra en https://tidbcloud.com y crea una cuenta (puedes registrarte con GitHub).
2. En **My TiDB** pulsa **Create Resource**.
3. Selecciona el plan **Starter** y la compatibilidad **MySQL Compatible** (no la de PostgreSQL).
4. Ponle un nombre (p. ej. `tfm-unir`), elige proveedor AWS y la región más cercana (p. ej. Frankfurt/Europa).
5. Deja el **spending limit en 0** para que siga siendo gratis. No hace falta tarjeta. Pulsa **Create**: tarda ~30 segundos.
6. En **Connect** (arriba a la derecha de la instancia) copia:
   - `Host` (parecido a `gateway01.eu-central-1.prod.aws.tidbcloud.com`)
   - `Port`: `4000`
   - `User`: tiene un prefijo único, por ejemplo `3pTAoNNegb47Uc8.root`. En la app ponlo **sin comillas** y tal cual aparece.
   - `Password`: pulsa **Generate Password** si aún no la tienes y guárdala en un lugar seguro (no se vuelve a mostrar).
7. En **Settings → Networking** verifica que **Public Endpoint** esté activo. TiDB Cloud permite todas las IPs por defecto (`Allow_all_public_connections`): déjalo así, porque Render conectará desde IPs que cambian. TiDB exige TLS; el proyecto ya envía `DB_SSL=true`.
8. **No hace falta crear la BD a mano.** El script de importación crea `Proyecto_Final_UNIR_demo` automáticamente. Ignora el desplegable `DATABASE` del cuadro Connect (solo muestra `sys`/`test`) y deja `DB_NAME=Proyecto_Final_UNIR_demo` en tu `.env`.
9. En tu máquina, desde `Ecomerce-Backend`:

```bash
copy .env.demo.example .env   # Windows
notepad .env                  # rellena DB_HOST, DB_USER, DB_PASS y deja DB_NAME=Proyecto_Final_UNIR_demo
node scripts/import-sql.js
```

La salida debe terminar con algo como:

```
Listo: 10 usuarios, 39 artículos y 32 categorías.
```

> Si prefieres no instalar dependencias localmente, puedes importar `db/BBDD.sql` y `db/seed_data.sql` desde el **SQL Editor** de TiDB Cloud. El script existe para evitar tener que quitar las sentencias `CREATE DATABASE`/`USE`.

---

## 2. Backend en Render (plan Free)

1. Entra en https://dashboard.render.com y conecta tu GitHub.
2. **New → Blueprint** y selecciona el repo `Rafaelflores1/e-comerce-Tech`. Render detectará `render.yaml`.
3. Rellena los valores que pide (`sync: false`):

| Variable | Valor |
|---|---|
| `DB_HOST` | el host de TiDB Cloud |
| `DB_USER` | el usuario de TiDB Cloud |
| `DB_PASS` | la contraseña de TiDB Cloud |
| `DB_NAME` | `Proyecto_Final_UNIR_demo` |
| `JWT_SECRET` | genera uno con `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `FRONTEND_URL` | `https://tfm-unir-demo.pages.dev` (el nombre de proyecto de Cloudflare del paso 3) |

4. Render desplegará automáticamente. El nombre del servicio será `tfm-unir-api`, así que la URL será `https://tfm-unir-api.onrender.com`.
5. Comprueba:

```
https://tfm-unir-api.onrender.com/api/categories   → 200
https://tfm-unir-api.onrender.com/api/docs         → Swagger
```

> No hace falta configurar `API_URL`: el backend detecta sola la URL de Render (`RENDER_EXTERNAL_URL`) para Swagger.

> Si prefieres crear el servicio a mano en lugar del Blueprint: **New → Web Service**, selecciona el repo, `Root Directory = Ecomerce-Backend`, `Runtime = Node`, `Plan = Free`, `Build Command = npm ci --omit=dev`, `Start Command = npm start` y las mismas variables de entorno.

---

## 3. Frontend en Cloudflare Pages

1. Entra en https://dash.cloudflare.com → **Workers & Pages → Create application**.
2. Entre las opciones elige **From Git repository** (en algunas versiones aparece como *Import an existing Git repository*) → **GitHub** y selecciona el mismo repo.
3. Si aparece **Begin setup**, púlsalo. En versiones nuevas los campos de **Set up builds and deployments** se muestran directamente; rellénalos sin más.
4. Configura el build:

| Campo | Valor |
|---|---|
| Project name | `tfm-unir-demo` |
| Production branch | `master` |
| Root directory (advanced) → Path | `Ecomerce-Frontend/frontend` |
| Build command | `npm ci && npm run build:cloud` |
| Build output directory | `dist/TFM_UNIR/browser` |

5. Añade las variables de entorno del build:

| Variable | Valor |
|---|---|
| `BACKEND_URL` | `https://tfm-unir-api.onrender.com` |
| `NODE_VERSION` | `22.14.0` |

6. Si `tfm-unir-demo` está ocupado, elige otro nombre y actualiza `FRONTEND_URL` en Render.
7. Pulsa **Save and Deploy**. La URL será `https://tfm-unir-demo.pages.dev`.

> Alternativa: Netlify. Usa `Ecomerce-Frontend/frontend` como base directory, `npm ci && npm run build:cloud` como comando y `dist/TFM_UNIR/browser` como publish directory, con las mismas variables.

---

## 4. Probar la demo

Abre `https://tfm-unir-demo.pages.dev`.

| Rol | Email | Password |
|---|---|---|
| Usuario | `sofia@example.com` | `password` |
| Moderador | `carlos.mod@example.com` | `password` |
| Admin | `laura.admin@example.com` | `password` |

Comprueba que cargan categorías, artículos, imágenes, login, favoritos y el panel de moderación.

**Evita el despertar lento (opcional):** crea un job gratuito en https://cron-job.org que pida `https://tfm-unir-api.onrender.com/api/categories` cada 10 minutos. Así el servicio no se duerme (720 h/mes, por debajo de las 750 h gratuitas de Render).

---

## 5. Texto listo para LinkedIn

Pega esto en **Destacados** o en la sección **Proyectos**:

> 🎓 Proyecto final de UNIR — plataforma de compraventa de tecnología de segunda mano.
>
> 🔗 Demo en vivo: https://tfm-unir-demo.pages.dev
> 📚 API / Swagger: https://tfm-unir-api.onrender.com/api/docs
> 💻 Código: https://github.com/Rafaelflores1/e-comerce-Tech
>
> Acceso de prueba: `sofia@example.com` / `password` (también hay cuentas de moderador y administrador).
>
> Stack: Angular 21, Express 5, MySQL, Docker Compose, Nginx, JWT y Swagger. Backend en Render, frontend en Cloudflare Pages y base de datos TiDB Cloud, todo en planes gratuitos.

---

## Limitaciones del plan gratuito

- El backend se duerme tras 15 min inactivo (Solución: el cron del paso 4).
- Las **imágenes que subas** se pierden al reiniciar Render: su filesystem es efímero. Las fotos de los artículos de prueba son URL externas (`picsum.photos`), así que la demo se ve bien. Para subidas persistentes haría falta Cloudinary/R2.
- No pongas secretos reales en el repo: `.env` está ignorado por Git.
- No uses la base de datos gratuita de Render: expira a los 30 días.
