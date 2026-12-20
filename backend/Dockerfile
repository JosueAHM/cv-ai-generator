FROM php:8.2-cli-alpine

# Instalar dependencias del sistema y extensiones de PHP necesarias
RUN apk add --no-cache \
    libzip \
    libzip-dev \
    git \
    curl \
    unzip \
    && docker-php-ext-install -j$(nproc) zip bcmath pcntl \
    && apk del --no-cache libzip-dev

# Instalar Composer
COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer

WORKDIR /var/www/html

# Copiar manifiestos de dependencias
COPY composer.json composer.lock ./

# Instalar dependencias con composer
RUN composer install --no-interaction --no-scripts --no-autoloader --prefer-dist

# Copiar el código fuente
COPY . .

# Generar autoloader optimizado
RUN composer dump-autoload --optimize

# Estructura de carpetas y permisos para Laravel
RUN mkdir -p storage/framework/cache/data \
    && mkdir -p storage/framework/sessions \
    && mkdir -p storage/framework/views \
    && mkdir -p storage/logs \
    && mkdir -p bootstrap/cache \
    && chmod -R 777 storage bootstrap/cache

# Configurar script de inicio
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN sed -i 's/\r$//' /usr/local/bin/docker-entrypoint.sh \
    && chmod +x /usr/local/bin/docker-entrypoint.sh

EXPOSE 8000

ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
CMD ["php", "artisan", "serve", "--host=0.0.0.0", "--port=8000"]
