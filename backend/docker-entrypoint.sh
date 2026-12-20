#!/bin/sh
set -e

# Asegurar archivo .env
if [ ! -f .env ]; then
    echo "[JobFit Backend] Archivo .env no encontrado. Copiando desde .env.example..."
    cp .env.example .env
fi

# Asegurar base de datos SQLite
if [ ! -f database/database.sqlite ]; then
    echo "[JobFit Backend] Creando base de datos SQLite..."
    touch database/database.sqlite
fi

# Permisos para storage, cache y base de datos
chmod -R 777 database storage bootstrap/cache 2>/dev/null || true

# Generar APP_KEY si falta
if ! grep -q "^APP_KEY=base64:" .env && ! grep -q "^APP_KEY=.\+" .env; then
    echo "[JobFit Backend] Generando clave de aplicación (APP_KEY)..."
    php artisan key:generate --force
fi

# Ejecutar migraciones
echo "[JobFit Backend] Ejecutando migraciones de base de datos..."
php artisan migrate --force

echo "[JobFit Backend] Iniciando servidor Laravel en el puerto 8000..."
exec "$@"
