<?php

namespace App\Services\AI;

use App\Services\AI\Contracts\AiProviderInterface;
use App\Services\AI\Providers\ClaudeProvider;
use App\Services\AI\Providers\GeminiProvider;
use App\Services\AI\Providers\OpenAiProvider;
use App\Services\AiSettingsService;
use Exception;

class AiService
{
    protected AiSettingsService $settingsService;
    protected GeminiProvider $geminiProvider;
    protected OpenAiProvider $openAiProvider;
    protected ClaudeProvider $claudeProvider;

    public function __construct(
        ?AiSettingsService $settingsService = null,
        ?GeminiProvider $geminiProvider = null,
        ?OpenAiProvider $openAiProvider = null,
        ?ClaudeProvider $claudeProvider = null
    ) {
        $this->settingsService = $settingsService ?? app(AiSettingsService::class);
        $this->geminiProvider = $geminiProvider ?? app(GeminiProvider::class);
        $this->openAiProvider = $openAiProvider ?? app(OpenAiProvider::class);
        $this->claudeProvider = $claudeProvider ?? app(ClaudeProvider::class);
    }

    public function analyzeAndAdapt(array $resumeData, string $jobDescription): array
    {
        $prompt = <<<PROMPT
Eres un Senior Tech Recruiter y Especialista en ATS (Applicant Tracking Systems) enfocado en la industria de software y captación de talento.
Tu trabajo es realizar un análisis exhaustivo y profesional entre el CV Base de un candidato y una Oferta Laboral, adaptando además el CV para maximizar el ajuste, y redactando un correo formal y persuasivo de postulación.

### OFERTA LABORAL:
{$jobDescription}

### CV BASE (DATOS EN JSON):
{$this->stringifyJson($resumeData)}

### INSTRUCCIONES:
1. "match_score": Porcentaje de compatibilidad del 0 al 100 evaluando habilidades requeridas vs experiencia demostrada.
2. "strengths": Array de 3 a 5 fortalezas clave directas y persuasivas que el candidato tiene para este rol.
3. "gaps": Array de 2 a 4 brechas, requisitos faltantes o tecnologías no evidenciadas.
4. "recommendations": Array de 2 a 3 consejos prácticos para preparar la postulación o entrevista.
5. "tailored_cv": Versión optimizada del CV con:
   - "summary": Resumen profesional de 3-4 líneas redactado con gancho, usando keywords de la oferta.
   - "skills": Lista de habilidades técnicas y blandas priorizadas para esta vacante.
   - "highlighted_experiences": Array con roles y viñetas de logros reescritos enfocados en el impacto y relevancia para esta vacante, ORDENADOS CRONOLÓGICAMENTE DE FORMA DESCENDENTE (la experiencia más reciente o actual de primero).
6. "cover_email": Texto de correo electrónico de presentación listo para enviar al reclutador/empresa al enviar la postulación adjuntando el CV adaptado:
   - "subject": Asunto profesional y claro para el correo (ej. "Postulación: [Nombre del Cargo o Rol] - [Nombre del Candidato]").
   - "recipient_hint": Destinatario sugerido (ej. "Equipo de Talento y Selección / [Empresa]").
   - "body": Cuerpo del correo redactado de forma profesional y persuasiva, con saludo formal, 2 o 3 párrafos destacando las fortalezas y experiencia más alineadas a la vacante, mención expresa de que se adjunta la Hoja de Vida en formato Harvard, disponibilidad para entrevista y despedida cordial con la firma de contacto del candidato.

IMPORTANTE: Responde EXCLUSIVAMENTE con un JSON válido respetando estrictamente esta estructura sin texto adicional ni bloques markdown:
{
  "match_score": 85,
  "strengths": ["string"],
  "gaps": ["string"],
  "recommendations": ["string"],
  "tailored_cv": {
    "summary": "string",
    "skills": ["string"],
    "highlighted_experiences": [
      {
        "role": "string",
        "company": "string",
        "period": "string",
        "achievements": ["string"]
      }
    ]
  },
  "cover_email": {
    "subject": "string",
    "recipient_hint": "string",
    "body": "string"
  }
}
PROMPT;

        $parsed = $this->sendPrompt($prompt, 0.2);

        if (!isset($parsed['match_score'])) {
            throw new Exception('La respuesta de la IA no devolvió el formato de análisis esperado.');
        }

        return $parsed;
    }

    /**
     * Genera o regenera un texto de correo para postulación según el tono seleccionado.
     */
    public function generateCoverEmail(array $resumeData, string $jobDescription, string $tone = 'professional'): array
    {
        $toneInstructions = match ($tone) {
            'direct' => 'Tono directo, conciso y dinámico (máximo 2 párrafos ágiles que vayan directo al grano sobre el valor que aporta el candidato).',
            'achievement' => 'Tono orientado a resultados y métricas de impacto (destacando logros cuantificables y solución de retos técnicos).',
            default => 'Tono profesional, formal y elegante (respetuoso, cordial y persuasivo).',
        };

        $prompt = <<<PROMPT
Eres un redactor experto en postulaciones laborales y cartas de presentación por correo electrónico.
Tu tarea es redactar un texto de correo electrónico altamente efectivo y profesional para que el candidato lo envíe a la empresa o reclutador adjuntando su CV adaptado.

### OFERTA LABORAL:
{$jobDescription}

### DATOS DEL CANDIDATO (JSON):
{$this->stringifyJson($resumeData)}

### ESTILO REQUERIDO:
{$toneInstructions}

### INSTRUCCIONES:
Devuelve un JSON con:
1. "subject": Asunto recomendado de alto impacto (ej. "Postulación: [Cargo] - [Nombre del Candidato]").
2. "recipient_hint": A quién dirigir el correo (ej. "Equipo de Selección / Recursos Humanos").
3. "body": Texto completo del cuerpo del correo, listo para copiar y pegar, incluyendo saludo formal, cuerpo persuasivo resaltando competencias clave para este trabajo específico, mención de que se adjunta el CV en formato Harvard A4, disposición inmediata para entrevista, y firma con datos de contacto del candidato.

Responde ÚNICAMENTE con este JSON:
{
  "subject": "string",
  "recipient_hint": "string",
  "body": "string"
}
PROMPT;

        $parsed = $this->sendPrompt($prompt, 0.25);

        if (!isset($parsed['body'])) {
            throw new Exception('No se pudo generar el texto del correo de postulación.');
        }

        return $parsed;
    }

    public function parseResume(string $resumeText): array
    {
        $prompt = <<<PROMPT
Eres un asistente experto en análisis y extracción estructurada de datos de Hojas de Vida / Currículums (CVs).
Tu objetivo es leer el texto del CV proporcionado y estructurar su información en formato JSON limpio y estandarizado.

### TEXTO DEL CV:
{$resumeText}

### INSTRUCCIONES:
Extrae la información respetando estrictamente esta estructura JSON. Si un dato no está presente en el texto, usa una cadena vacía "" o un array vacío [] según corresponda:
{
  "title": "Título sugerido para el perfil (ej. Desarrollador Full Stack Senior)",
  "content": {
    "personal_info": {
      "name": "Nombre completo del candidato",
      "title": "Titular o profesión",
      "email": "correo@ejemplo.com",
      "phone": "número de contacto",
      "location": "Ciudad, País o Modalidad (Remoto)",
      "linkedin": "url de LinkedIn o usuario",
      "website": "portfolio o sitio web"
    },
    "summary": "Resumen profesional o biografía profesional del candidato",
    "skills": [
      "Habilidad 1",
      "Habilidad 2"
    ],
    "experience": [
      {
        "role": "Cargo / Posición",
        "company": "Empresa",
        "period": "Periodo (ej. 2022 - Presente)",
        "highlights": [
          "Logro o responsabilidad relevante 1",
          "Logro o responsabilidad relevante 2"
        ]
      }
    ], // IMPORTANTE: Lista las experiencias ordenadas cronológicamente de forma descendente (la más reciente o actual primero)
    "education": [
      {
        "institution": "Institución o Universidad",
        "degree": "Carrera, Título o Grado",
        "period": "Periodo o año de graduación"
      }
    ]
  }
}

IMPORTANTE: Responde EXCLUSIVAMENTE con el JSON válido sin texto adicional, sin explicaciones ni bloques de código markdown.
PROMPT;

        $parsed = $this->sendPrompt($prompt, 0.1);

        if (!isset($parsed['content'])) {
            throw new Exception('La respuesta de la IA no devolvió la estructura de perfil esperada.');
        }

        return $parsed;
    }

    /**
     * Extrae texto de imágenes (PNG, JPG, WEBP) usando el proveedor de IA activo.
     */
    public function extractTextFromImage(string $imagePath, string $mimeType): string
    {
        $provider = $this->settingsService->getActiveProvider();
        $apiKey = $this->resolveApiKey($provider);

        if (empty($apiKey)) {
            $label = $this->settingsService->getProviderLabel($provider);
            throw new Exception("La clave de API de {$label} no está configurada. Abre Configuración para agregar tu API Key.");
        }

        $model = $this->resolveModel($provider);
        $base64Image = base64_encode((string) file_get_contents($imagePath));
        $prompt = 'Eres un transcriptor OCR de alta precisión. Extrae y transcribe todo el texto visible en esta imagen (oferta laboral o currículum) con total exactitud en formato de texto plano y ordenado.';

        return $this->getProviderInstance($provider)->extractTextFromImage(
            $apiKey,
            $model,
            $base64Image,
            $mimeType,
            $prompt
        );
    }

    /**
     * Prueba la conectividad contra el proveedor indicado usando la clave proporcionada o la activa.
     */
    public function testConnection(?string $provider = null, ?string $overrideApiKey = null, ?string $overrideModel = null): array
    {
        $resolvedProvider = $this->settingsService->normalizeProvider($provider);
        $apiKey = $this->resolveApiKey($resolvedProvider, $overrideApiKey);
        $targetModel = $this->resolveModel($resolvedProvider, $overrideModel);

        if (empty($apiKey)) {
            $label = $this->settingsService->getProviderLabel($resolvedProvider);
            return [
                'ok' => false,
                'status' => 422,
                'provider' => $resolvedProvider,
                'model' => $targetModel,
                'message' => "No hay una clave de API de {$label} configurada para probar.",
            ];
        }

        return $this->getProviderInstance($resolvedProvider)->testConnection($apiKey, $targetModel);
    }

    /**
     * Lista los modelos disponibles en la API del proveedor indicado para la API Key proporcionada o guardada.
     */
    public function listModels(?string $provider = null, ?string $overrideApiKey = null): array
    {
        $resolvedProvider = $this->settingsService->normalizeProvider($provider);
        $apiKey = $this->resolveApiKey($resolvedProvider, $overrideApiKey);

        if (empty($apiKey)) {
            $label = $this->settingsService->getProviderLabel($resolvedProvider);
            return [
                'ok' => false,
                'status' => 422,
                'provider' => $resolvedProvider,
                'models' => [],
                'count' => 0,
                'message' => "Ingresa o guarda una clave de API de {$label} para consultar los modelos disponibles.",
            ];
        }

        return $this->getProviderInstance($resolvedProvider)->listModels($apiKey);
    }

    protected function sendPrompt(string $prompt, float $temperature = 0.2): array
    {
        $provider = $this->settingsService->getActiveProvider();
        $apiKey = $this->resolveApiKey($provider);

        if (empty($apiKey)) {
            $label = $this->settingsService->getProviderLabel($provider);
            throw new Exception("La clave de API de {$label} no está configurada. Abre Configuración para agregar tu API Key.");
        }

        $model = $this->resolveModel($provider);

        return $this->getProviderInstance($provider)->generateJson($apiKey, $model, $prompt, $temperature);
    }

    protected function getProviderInstance(string $provider): AiProviderInterface
    {
        return match ($provider) {
            AiSettingsService::PROVIDER_CODEX => $this->openAiProvider,
            AiSettingsService::PROVIDER_CLAUDE => $this->claudeProvider,
            default => $this->geminiProvider,
        };
    }

    protected function resolveApiKey(string $provider, ?string $override = null): ?string
    {
        if ($override !== null && trim($override) !== '') {
            $trimmed = trim($override);
            return $this->settingsService->isValidKey($trimmed) ? $trimmed : null;
        }

        return $this->settingsService->getEffectiveApiKey($provider);
    }

    protected function resolveModel(string $provider, ?string $override = null): string
    {
        if ($override !== null && trim($override) !== '') {
            return trim($override);
        }

        return $this->settingsService->getEffectiveModel($provider);
    }

    private function stringifyJson(array $data): string
    {
        return (string) json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    }
}
