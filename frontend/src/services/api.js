function normalizeApiBaseUrl(rawUrl) {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return '';
  }
  return trimmed.endsWith('/api/v1') ? trimmed : `${trimmed}/api/v1`;
}

function resolveApiBaseUrl() {
  const backendEnv = (import.meta.env.VITE_BACKEND_ENV || '').trim();
  const normalizedEnv = backendEnv.toLowerCase();

  if (normalizedEnv === 'ngrok') {
    const ngrokBaseUrl = normalizeApiBaseUrl(import.meta.env.VITE_BACKEND_NGROK_URL || '');
    if (ngrokBaseUrl) {
      return ngrokBaseUrl;
    }
    console.warn('VITE_BACKEND_ENV="ngrok" requiere configurar VITE_BACKEND_NGROK_URL. Se usará el respaldo configurado.');
  } else if (normalizedEnv === 'local') {
    return normalizeApiBaseUrl(import.meta.env.VITE_BACKEND_LOCAL_URL || 'http://localhost:8000');
  } else if (/^https?:\/\//i.test(backendEnv)) {
    return normalizeApiBaseUrl(backendEnv);
  }

  const explicitBaseUrl = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL || '');
  if (explicitBaseUrl) {
    return explicitBaseUrl;
  }

  return 'http://localhost:8000/api/v1';
}

export const API_BASE_URL = resolveApiBaseUrl();
const IS_NGROK_BACKEND = /ngrok/i.test(API_BASE_URL);

function buildHeaders(headers = {}) {
  return IS_NGROK_BACKEND
    ? { 'ngrok-skip-browser-warning': 'true', ...headers }
    : { ...headers };
}

export async function getResumes() {
  const response = await fetch(`${API_BASE_URL}/resumes`, {
    headers: buildHeaders({ 'Accept': 'application/json' }),
  });
  if (!response.ok) {
    throw new Error('Error al cargar las hojas de vida base.');
  }
  const data = await response.json();
  return data.data;
}

export async function parseResumeCv({ file, rawText }) {
  const formData = new FormData();
  if (file) {
    formData.append('file', file);
  } else if (rawText) {
    formData.append('raw_text', rawText);
  }

  const response = await fetch(`${API_BASE_URL}/resumes/parse`, {
    method: 'POST',
    headers: buildHeaders({
      'Accept': 'application/json',
    }),
    body: formData,
  });

  const data = await response.json();
  if (!response.ok) {
    if (data.errors) {
      const firstError = Object.values(data.errors)[0]?.[0];
      if (firstError) throw new Error(firstError);
    }
    throw new Error(data.message || 'Error al analizar el currículum con IA.');
  }

  return data.data;
}

export async function createResume(resumeData) {
  const response = await fetch(`${API_BASE_URL}/resumes`, {
    method: 'POST',
    headers: buildHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    }),
    body: JSON.stringify(resumeData),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Error al guardar el perfil.');
  }

  return data.data;
}

export async function updateResume(id, resumeData) {
  const response = await fetch(`${API_BASE_URL}/resumes/${id}`, {
    method: 'PUT',
    headers: buildHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    }),
    body: JSON.stringify(resumeData),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Error al actualizar el perfil.');
  }

  return data.data;
}

export function getResumePhotoUrl(resume, shape = 'carnet') {
  if (!resume?.id || !resume?.has_photo) {
    return null;
  }
  const version = encodeURIComponent(resume.updated_at || '');
  return `${API_BASE_URL}/resumes/${resume.id}/photo?shape=${shape}&v=${version}`;
}

export async function uploadResumePhoto(resumeId, { carnetFile, squareFile }) {
  const formData = new FormData();
  formData.append('photo', carnetFile);
  if (squareFile) {
    formData.append('photo_square', squareFile);
  }

  const response = await fetch(`${API_BASE_URL}/resumes/${resumeId}/photo`, {
    method: 'POST',
    headers: buildHeaders({
      'Accept': 'application/json',
    }),
    body: formData,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(extractApiError(data, 'Error al guardar la foto del perfil.'));
  }

  return data.data;
}

export async function deleteResumePhoto(resumeId) {
  const response = await fetch(`${API_BASE_URL}/resumes/${resumeId}/photo`, {
    method: 'DELETE',
    headers: buildHeaders({
      'Accept': 'application/json',
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(extractApiError(data, 'Error al eliminar la foto del perfil.'));
  }

  return data.data;
}

export async function deleteResume(id) {
  const response = await fetch(`${API_BASE_URL}/resumes/${id}`, {
    method: 'DELETE',
    headers: buildHeaders({
      'Accept': 'application/json',
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Error al eliminar el perfil.');
  }

  return data;
}

export async function analyzeJob({ resumeId, text, file }) {
  const formData = new FormData();
  formData.append('resume_id', resumeId);

  if (file) {
    formData.append('file', file);
  } else if (text) {
    formData.append('job_description', text);
  }

  const response = await fetch(`${API_BASE_URL}/analyze-job`, {
    method: 'POST',
    headers: buildHeaders({
      'Accept': 'application/json',
    }),
    body: formData,
  });

  const data = await response.json();

  if (!response.ok) {
    if (data.errors) {
      const firstError = Object.values(data.errors)[0]?.[0];
      if (firstError) throw new Error(firstError);
    }
    throw new Error(data.message || 'Error en el análisis de la vacante.');
  }

  return data.data;
}

export async function downloadTailoredResumePdf(tailoredResumeId, filename = 'cv-harvard-adaptado.pdf', options = {}) {
  const queryParams = new URLSearchParams();
  if (options.singlePage) queryParams.set('single_page', '1');
  if (options.fontSize) queryParams.set('font_size', options.fontSize);
  if (options.includePhoto) {
    queryParams.set('include_photo', '1');
    if (options.photoShape) queryParams.set('photo_shape', options.photoShape);
    if (options.photoPosition) queryParams.set('photo_position', options.photoPosition);
  }

  const queryStr = queryParams.toString() ? `?${queryParams.toString()}` : '';
  const url = `${API_BASE_URL}/tailored-resumes/${tailoredResumeId}/pdf${queryStr}`;
  const response = await fetch(url, {
    headers: buildHeaders(),
  });
  if (!response.ok) {
    throw new Error('Error al generar el PDF en formato Harvard.');
  }
  const blob = await response.blob();
  const downloadUrl = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = downloadUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(downloadUrl);
}

export function getTailoredResumePdfUrl(tailoredResumeId) {
  return `${API_BASE_URL}/tailored-resumes/${tailoredResumeId}/pdf`;
}

export async function generateCoverEmail(tailoredResumeId, tone = 'professional') {
  const response = await fetch(`${API_BASE_URL}/tailored-resumes/${tailoredResumeId}/email`, {
    method: 'POST',
    headers: buildHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    }),
    body: JSON.stringify({ tone }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Error al generar el texto de correo.');
  }

  return data.data;
}

function extractApiError(data, fallbackMessage) {
  if (data?.errors) {
    const firstError = Object.values(data.errors)[0]?.[0];
    if (firstError) return firstError;
  }
  return data?.message || fallbackMessage;
}

export async function getAiSettings() {
  const response = await fetch(`${API_BASE_URL}/settings/ai`, {
    headers: buildHeaders({ 'Accept': 'application/json' }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(extractApiError(data, 'Error al consultar la configuración de IA.'));
  }
  return data.data;
}

export async function saveAiSettings({ provider, apiKey, model }) {
  const payload = {};
  if (provider && provider.trim()) {
    payload.provider = provider.trim();
  }
  if (apiKey && apiKey.trim()) {
    payload.api_key = apiKey.trim();
  }
  if (model && model.trim()) {
    payload.model = model.trim();
  }

  const response = await fetch(`${API_BASE_URL}/settings/ai`, {
    method: 'PUT',
    headers: buildHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    }),
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(extractApiError(data, 'Error al guardar la configuración de IA.'));
  }
  return data;
}

export async function deleteAiSettings(provider = null) {
  const query = provider ? `?provider=${encodeURIComponent(provider)}` : '';
  const response = await fetch(`${API_BASE_URL}/settings/ai${query}`, {
    method: 'DELETE',
    headers: buildHeaders({ 'Accept': 'application/json' }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(extractApiError(data, 'Error al eliminar las credenciales de IA.'));
  }
  return data;
}

export async function testAiSettings({ provider, apiKey, model }) {
  const payload = {};
  if (provider && provider.trim()) {
    payload.provider = provider.trim();
  }
  if (apiKey && apiKey.trim()) {
    payload.api_key = apiKey.trim();
  }
  if (model && model.trim()) {
    payload.model = model.trim();
  }

  const response = await fetch(`${API_BASE_URL}/settings/ai/test`, {
    method: 'POST',
    headers: buildHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    }),
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(extractApiError(data, 'No se pudo validar la conexión con el proveedor de IA.'));
  }
  return data;
}

export async function fetchAiModels({ provider, apiKey }) {
  const payload = {};
  if (provider && provider.trim()) {
    payload.provider = provider.trim();
  }
  if (apiKey && apiKey.trim()) {
    payload.api_key = apiKey.trim();
  }

  const response = await fetch(`${API_BASE_URL}/settings/ai/models`, {
    method: 'POST',
    headers: buildHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    }),
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(extractApiError(data, 'No se pudieron consultar los modelos disponibles.'));
  }
  return data.data;
}
