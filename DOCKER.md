# Ejecución con Docker Compose

## Requisitos
- Docker Desktop instalado

## Pasos
1. Clonar repositorio
2. Copiar .env.example si lo deseas (o editar docker-compose.yml con tus credenciales)
3. Ejecutar: docker compose up --build
4. Frontend: http://localhost:8080
5. Backend API: http://localhost:3000
6. Swagger: http://localhost:3000/api/docs

## Detener
docker compose down

## Datos
- MySQL se inicializa con Ecomerce-Backend/db/BBDD.sql
- Imágenes subidas se guardan en Ecomerce-Backend/uploads-imagen/ (volumen montado)
