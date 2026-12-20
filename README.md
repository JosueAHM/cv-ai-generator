# JobFit AI - Optimizador Inteligente de CVs

JobFit AI es una aplicación web full stack que analiza la compatibilidad entre una hoja de vida (CV) y una oferta laboral usando Inteligencia Artificial (Google Gemini), detectando fortalezas, brechas y generando una versión adaptada y optimizada para pasar filtros ATS.

---

## 🏗️ Arquitectura del Proyecto

```text
CV-ai-generator/
├── docker-compose.yml        # Orquestación de backend y frontend con un solo comando
├── docker-compose.prod.yml   # Configuración de despliegue a producción (Nginx SPA)
├── .env.example              # Variables de entorno globales para Docker
├── backend/                  # API RESTful en Laravel 12 (PHP 8.2 + SQLite)
│   ├── Dockerfile            # Imagen optimizada con extensiones PHP y Composer
│   ├── docker-entrypoint.sh  # Auto-migraciones, key:generate y auto-seeding
│   ├── app/
│   │   ├── Http/Controllers/Api/  # ResumeController & JobFitAnalysisController
│   │   ├── Http/Requests/         # AnalyzeJobRequest (validaciones)
│   │   ├── Models/                # Resume, JobVacancy, JobAnalysis, TailoredResume
│   │   └── Services/
│   │       ├── AI/GeminiService.php    # Integración con Google Gemini
│   │       └── FileParserService.php   # Extractor de texto para PDF y TXT
│   ├── database/migrations/            # Esquema relacional SQLite
│   └── routes/api.php                  # Endpoints bajo prefijo /api/v1
│
└── frontend/                 # SPA en React 19 + Vite + Tailwind CSS v4
    ├── Dockerfile            # Multi-stage build (Dev con HMR / Prod con Nginx)
    ├── nginx.conf            # Reverse proxy para producción
    ├── src/
    │   ├── components/       # Navbar, JobDropzone, AnalysisPanel, TailoredCvPreview
    │   ├── services/api.js   # Cliente API conectado a Laravel
    │   ├── App.jsx           # Dashboard principal interactivo
    │   └── index.css         # Tailwind CSS & modo oscuro
```

---

## ⚡ Puesta en Marcha con Docker (Recomendado - 1 solo comando)

### 1. Configurar tu Clave de API de Gemini (Opcional desde `.env` o desde la interfaz web)
Al ejecutar la aplicación por primera vez sin clave configurada, **se abrirá automáticamente el modal de Configuración** para que ingreses, pruebes y guardes tu API Key de Gemini (se almacena cifrada en la base de datos SQLite local). También puedes editarla o eliminarla en cualquier momento desde el ícono de engranaje en la barra superior.

Si prefieres definirla previamente por entorno, copia `.env.example` a `.env` (en la raíz o `backend/.env`) y asigna tu API Key:
```env
GEMINI_API_KEY=tu_clave_de_gemini_aqui
GEMINI_MODEL=gemini-2.5-flash
```
> [!NOTE]
> Puedes obtener una clave de API gratuita en [Google AI Studio](https://aistudio.google.com/app/apikey).

### 2. Iniciar la aplicación
Ejecuta en la terminal de la raíz del proyecto:
```bash
docker compose up --build
```
*(O añade `-d` para ejecutarlo en segundo plano: `docker compose up --build -d`)*

### 3. ¡Listo!
- **Frontend (React + Vite):** [http://localhost:5173](http://localhost:5173)
- **Backend API (Laravel):** [http://localhost:8000/api/v1/resumes](http://localhost:8000/api/v1/resumes)

> [!TIP]
> **El contenedor realiza automáticamente:**
> - Generación de `APP_KEY` si falta.
> - Creación y permisos de base de datos SQLite.
> - Ejecución de migraciones de base de datos.
> - Carga de datos de prueba (`ResumeSeeder` con un CV base de ejemplo).
> - Hot Reloading activo: cualquier cambio en código en `frontend` o `backend` se refleja inmediatamente.

### Comandos útiles de Docker:
```bash
# Ver estado de los contenedores
docker compose ps

# Ver registros en tiempo real
docker compose logs -f

# Detener los contenedores
docker compose down

# Ejecutar comandos de Artisan dentro del backend
docker compose exec backend php artisan tinker
```

---

## 🛠️ Puesta en Marcha Manual (Sin Docker)

<details>
<summary>Haz clic aquí si prefieres ejecutar PHP y Node.js localmente en tu sistema operativo</summary>

### 1. Configurar Backend (Laravel)
1. Si aún no existe `backend/.env`, copia `backend/.env.example` a `backend/.env`. La variable `GEMINI_API_KEY` es **opcional** en este archivo porque también puedes ingresarla desde el modal de Configuración en el navegador al abrir la app por primera vez:
   ```env
   GEMINI_API_KEY=
   GEMINI_MODEL=gemini-2.5-flash
   ```
2. Ejecutar migraciones y datos de prueba:
   ```bash
   cd backend
   php artisan migrate --seed
   ```
3. Iniciar el servidor:
   ```bash
   php artisan serve
   ```
   *El backend correrá en `http://localhost:8000`.*

### 2. Iniciar Frontend (React)
1. En una nueva terminal:
   ```bash
   cd frontend
   npm run dev
   ```
   *El frontend correrá en `http://localhost:5173`.*

</details>

---

## 🌟 Características Implementadas

- **Gestión de Credenciales IA en la UI:** Solicitud automática en la primera ejecución y modal de Configuración para agregar, probar conexión, editar o eliminar la API Key y el modelo de Gemini (almacenamiento cifrado en SQLite).
- **Gestión de CV Base:** Almacenamiento en base de datos SQLite con estructura JSON y carga de CV base de prueba en Seeder.
- **Entrada Flexible de Vacantes:** Zona Drag & Drop interactiva con soporte para arrastrar archivos **PDF** o **TXT**, o pegar directamente el texto de la oferta. Botón para cargar vacante de ejemplo con 1 clic.
- **Análisis de Matching:** Puntuación (Score) de 0 a 100%, fortalezas identificadas, brechas o habilidades ausentes y consejos estratégicos para la entrevista.
- **Generación de CV Adaptado:** Generación de resumen profesional optimizado, habilidades priorizadas y logros adaptados con botones para **Copiar Todo** o ver en formato **Markdown**.
- **Diseño Moderno:** Soporte para modo Claro y modo Oscuro con Tailwind CSS.
