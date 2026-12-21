# Despliegue local con Docker Compose

Arquitectura: `nginx (frontend)` → proxy → `Express (backend)` → `MySQL 8`.

## Requisitos
- Docker Desktop en ejecución (Docker Engine + Compose plugin).

## Arranque

```bash
docker compose up --build -d
```

Espera a que los servicios estén sanos:

```bash
docker compose ps
docker compose logs -f backend
```

URLs:

- Frontend: http://localhost:8080
- API / Swagger: http://localhost:8080/api/docs (o directamente http://localhost:3000/api/docs)
- MySQL: `localhost:3307` (el 3306 puede estar ocupado por un MySQL local), BD `Proyecto_Final_UNIR`, usuario `appuser` / `apppass` (root: `rootpass`)

## Datos de prueba

El volumen `db_data` se inicializa **solo la primera vez** con:

1. `Ecomerce-Backend/db/BBDD.sql` (esquema + categorías y marcas)
2. `Ecomerce-Backend/db/seed_data.sql` (usuarios, artículos, mensajes, etc.)

Usuarios semilla: contraseña `password` (p. ej. `sofia@example.com`, `laura.admin@example.com`). El comment del SQL indicaba `Password1!`, pero el hash cargado corresponde a `password`.

Las imágenes subidas se guardan en `Ecomerce-Backend/uploads-imagen/` (montado en `/app/uploads-imagen`).

## Comandos útiles

```bash
docker compose down              # detiene y elimina contenedores (conserva db_data)
docker compose down -v           # borra también la base de datos
docker compose restart backend   # reinicia solo el backend
docker compose logs --tail=100 frontend
docker compose exec db mysql -uroot -prootpass Proyecto_Final_UNIR
```

Tras cambiar código del backend o frontend: `docker compose up --build -d`.

## Notas

- El frontend usa rutas relativas (`/api`, `/uploads-imagen`) y Nginx redirige a `backend:3000`, así que no hay problemas de CORS desde el navegador.
- La configuración `docker` de Angular está en `angular.json` y usa `src/environments/environment.docker.ts`. La configuración `production` (Netlify/Railway) no se ha tocado.
- `JWT_SECRET` en `docker-compose.yml` es solo para desarrollo local; cámbialo en un despliegue público.
