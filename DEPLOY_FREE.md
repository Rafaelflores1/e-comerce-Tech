# Publicar la demo gratis para LinkedIn

`http://localhost:8080` solo funciona en tu ordenador. Para que un reclutador pueda abrir el proyecto necesitas una URL pública con HTTPS. Esta guía despliega el proyecto **sin coste**:

| Capa | Servicio | URL resultante |
|---|---|---|
| Frontend (Angular) | Netlify | `https://tfm-unir-demo-netlify.netlify.app` |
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
| `FRONTEND_URL` | `https://tfm-unir-demo-netlify.netlify.app` (el site name de Netlify del paso 3) |

4. Render desplegará automáticamente. El nombre del servicio será `tfm-unir-api`, así que la URL será `https://tfm-unir-api.onrender.com`.
5. Comprueba:

```
https://tfm-unir-api.onrender.com/api/categories   → 200
https://tfm-unir-api.onrender.com/api/docs         → Swagger
```

> No hace falta configurar `API_URL`: el backend detecta sola la URL de Render (`RENDER_EXTERNAL_URL`) para Swagger.

> Si prefieres crear el servicio a mano en lugar del Blueprint: **New → Web Service**, selecciona el repo, `Root Directory = Ecomerce-Backend`, `Runtime = Node`, `Plan = Free`, `Build Command = npm ci --omit=dev`, `Start Command = npm start` y las mismas variables de entorno.

### Cambiar `FRONTEND_URL` después de crear el Blueprint

**Forma recomendada (a mano, más rápida):**

1. En https://dashboard.render.com pulsa el servicio **`tfm-unir-api`**.
2. En el menú lateral pulsa **Environment**.
3. Busca la fila `FRONTEND_URL` y pulsa el icono de **Edit / lápiz**.
4. Pon `https://tfm-unir-demo-netlify.netlify.app` y pulsa **Save Changes**.
5. Render suele desplegar solo; si no, pulsa **Manual Deploy → Deploy latest commit**.

**Forma alternativa (sincronizar el Blueprint):**

1. En el menú lateral de Render pulsa **Blueprints** (o **Infrastructure**).
2. Abre el Blueprint creado desde este repo.
3. Pulsa **Sync** / **Sync changes** y confirma el plan.

> Ojo: Render **ignora las variables con `sync: false` al actualizar** un Blueprint. Por eso, para secretos como `DB_PASS` usa siempre **Environment** del servicio. `FRONTEND_URL` ya no es `sync: false` en `render.yaml`, pero editarla a mano es igual de válido.

---

## 3. Frontend en Netlify

1. Entra en https://app.netlify.com/signup y regístrate con **GitHub**.
2. Pulsa **Add new project → Import an existing project** (o *Import from Git*) y selecciona el repo **`Rafaelflores1/e-comerce-Tech`**.
3. Configura el build:

| Campo | Valor |
|---|---|
| Branch to deploy | `master` |
| Base directory | **déjalo vacío** (ya viene en `netlify.toml` de la raíz) |
| Build command | `npm ci && npm run build:cloud` |
| Publish directory | `dist/TFM_UNIR/browser` |
| Site name | `tfm-unir-demo-netlify` → `https://tfm-unir-demo-netlify.netlify.app` |

> Si ya habías puesto un Base directory y te sale `base directory does not exist`, bórralo. El repo tiene `netlify.toml` en la raíz con `base = "Ecomerce-Frontend/frontend"`. Poner una ruta absoluta como `/opt/build` rompe el build.

4. En **Advanced → Environment variables** añade:

| Variable | Valor |
|---|---|
| `BACKEND_URL` | `https://tfm-unir-api.onrender.com` |
| `NODE_VERSION` | `22.14.0` |

5. Pulsa **Deploy site**.
6. **Haz el proyecto público** (obligatorio): Netlify crea los proyectos nuevos como *private* por defecto y devuelve `401 Login Redirect` a quien no esté logueado en tu cuenta.
   - **Project configuration → General → Visitor access → Project visibility → Edit visibility → Public → Save**
   - (En interfaces antiguas: **Site settings → General → Visitor access → Public**.)
   - Compruébalo en una ventana de incógnito o con `curl -I https://tfm-unir-demo-netlify.netlify.app`: debe dar `HTTP/1.1 200 OK`.
7. Copia la URL real que muestra Netlify en **Site overview → Site details**. Si el nombre estaba ocupado, Netlify añade un sufijo (p. ej. `tfm-unir-demo-netlify-abc123.netlify.app`).
8. Pon esa misma URL en `FRONTEND_URL` en Render (**tfm-unir-api → Environment**) y guarda.

> Nota: Cloudflare redirige los proyectos Git nuevos a *Workers Builds*, que no encaja con este Angular estático. Por eso usamos Netlify.

### Si te sale `Site not found`

Casi siempre es porque la URL no es exactamente la que esperabas:

1. Entra en https://app.netlify.com y pulsa tu sitio.
2. En **Site overview** copia la URL bajo **Production** (o en **Site configuration → Change site name**).
3. Abre esa URL copiada, no la del ejemplo.
4. Si quieres el nombre limpio `tfm-unir-demo-netlify`, ve a **Site configuration → Change site name** y ponlo si está libre; si no, usa el que tenga sufijo.
5. Actualiza `FRONTEND_URL` en Render con la URL final y espera a que vuelva a estar **Live**.

---

## 4. Probar la demo

Abre `https://tfm-unir-demo-netlify.netlify.app`.

| Rol | Email | Password |
|---|---|---|
| Usuario | `sofia@example.com` | `password` |
| Moderador | `carlos.mod@example.com` | `password` |
| Admin | `laura.admin@example.com` | `password` |

Comprueba que cargan categorías, artículos, imágenes, login, favoritos y el panel de moderación.

**Evita el despertar lento (opcional):** crea un job gratuito en https://cron-job.org que pida `https://tfm-unir-api.onrender.com/api/categories` cada 10 minutos. Así el servicio no se duerme (720 h/mes, por debajo de las 750 h gratuitas de Render).

---

## 5. Texto listo para LinkedIn

### Opción A — Para **Destacados / Proyectos** (recomendada, escaneable)

> 🎓 **TFM UNIR | Plataforma de compraventa de tecnología de segunda mano — en producción y lista para probar**

> Más que un CRUD: catálogo con 32 categorías, publicación de artículos, favoritos, mensajería, notificaciones, reportes y **3 roles con panel propio** (usuario, moderador y administrador), con API REST documentada en Swagger.

> 🔗 Demo en vivo: https://tfm-unir-demo-netlify.netlify.app  
> 📚 API / Swagger: https://tfm-unir-api.onrender.com/api/docs  
> 💻 Código: https://github.com/Rafaelflores1/e-comerce-Tech

> Acceso rápido: `sofia@example.com` / `password` (también `carlos.mod@example.com` y `laura.admin@example.com`, misma clave).

> **Stack:** Angular 21 · Express 5 · MySQL (TiDB Cloud) · JWT · Docker Compose + Nginx · CI/CD con GitHub → Netlify + Render. Todo en planes gratuitos, con HTTPS.

> #Angular #NodeJS #FullStack #Docker #MySQL #DesarrolloWeb

### Texto exacto para la tarjeta de **Destacados**

**Título:**
```text
TFM UNIR | Demo en vivo — Compraventa de tecnología
```

**Descripción:**
```text
Plataforma full stack de compraventa de tecnología de segunda mano: catálogo, favoritos, mensajería, reportes y 3 roles con panel propio. Angular, Express, MySQL, JWT y Docker.

Acceso demo (password: password):
· Usuario: sofia@example.com
· Moderador: carlos.mod@example.com
· Admin: laura.admin@example.com
```

> Incluir la cuenta de administrador es clave: permite al reclutador abrir el panel de administración, moderación, incidencias y estadísticas, que es la parte más representativa del TFM. Pon las tres cuentas en una línea compacta para no recargar la tarjeta.

### Opción B — Para un **post** (más storytelling, recomendada)

```text
Acabo de terminar el proyecto final del máster en UNIR y quería compartirlo porque puede interesar a quienes buscan un perfil Full Stack con experiencia real desplegando de punta a punta. 🙌

Es una plataforma de compraventa de tecnología de segunda mano. Además del catálogo y la publicación de artículos, incluye favoritos, mensajería entre usuarios, notificaciones, reportes, estadísticas y control de acceso por roles con tres dashboards distintos: usuario, moderador y administrador.

Lo que más me enseñó fue la parte de infraestructura:

· Entorno local reproducible con Docker Compose (frontend, backend y MySQL) y Nginx como reverse proxy, sin instalar nada en la máquina.
· Autenticación JWT y API REST documentada con Swagger.
· Despliegue público 100 % gratuito con GitHub → Netlify (Angular) + Render (Express) + TiDB Cloud (MySQL compatible), con TLS y CI/CD automático en cada push.

Puedes probarlo aquí 👇
🔗 https://tfm-unir-demo-netlify.netlify.app
📚 Swagger: https://tfm-unir-api.onrender.com/api/docs
💻 Repo: https://github.com/Rafaelflores1/e-comerce-Tech

👤 Para probar el rol de administrador (panel de moderación, reportes y estadísticas): laura.admin@example.com / password
También disponibles: sofia@example.com (usuario) y carlos.mod@example.com (moderador), misma clave.

Si estáis buscando un desarrollador Full Stack Junior con Angular, Node, Docker y ganas de aprender en equipo, me encantaría conversar. ¡Comentarios y feedback bienvenidos! 💬

#Angular #NodeJS #FullStack #Docker #MySQL #TFM #UNIR #OpenToWork
```

---

## Limitaciones del plan gratuito

- El backend se duerme tras 15 min inactivo (Solución: el cron del paso 4).
- Las **imágenes que subas** se pierden al reiniciar Render: su filesystem es efímero. Las fotos de los artículos de prueba son URL externas (`picsum.photos`), así que la demo se ve bien. Para subidas persistentes haría falta Cloudinary/R2.
- No pongas secretos reales en el repo: `.env` está ignorado por Git.
- No uses la base de datos gratuita de Render: expira a los 30 días.
