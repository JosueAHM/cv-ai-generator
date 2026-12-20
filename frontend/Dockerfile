# Etapa 1: Base de Node.js
FROM node:20-alpine AS base
WORKDIR /app
COPY package*.json ./

# Etapa 2: Entorno de desarrollo (Hot Reloading / Vite Dev Server)
FROM base AS development
RUN npm install
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

# Etapa 3: Compilación para producción
FROM base AS builder
RUN npm install
COPY . .
ARG VITE_API_BASE_URL=http://localhost:8000/api/v1
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN npm run build

# Etapa 4: Servidor web Nginx para producción
FROM nginx:alpine AS production
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
