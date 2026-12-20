import React, { useState, useCallback } from 'react';
import { UploadCloud, FileText, CheckCircle2, X, Zap, Sparkles } from 'lucide-react';

const SAMPLE_JOB = `Senior Full Stack Developer (Laravel & React)

Acerca del empleo:
Buscamos un Ingeniero de Software Full Stack apasionado con sólida experiencia en arquitecturas modernas con PHP/Laravel y React. Serás responsable de diseñar APIs RESTful escalables, optimizar consultas de base de datos relacionales (MySQL/PostgreSQL) y construir interfaces de usuario fluidas, reactivas y accesibles con React y Tailwind CSS.

Requisitos Clave:
- 3+ años de experiencia sólida en Laravel (Eloquent, Queues, Service Layer, Testing).
- Dominio avanzado de React moderno (Hooks, State Management) y Tailwind CSS.
- Experiencia probada en diseño y consumo de APIs RESTful seguras.
- Conocimiento de Docker, Git y despliegue CI/CD.
- Valoramos fuertemente experiencia integrando modelos de Inteligencia Artificial (OpenAI, Gemini o Claude).
- Mentalidad ágil, proactividad y enfoque en calidad de código (Clean Code).`;

export default function JobDropzone({ onAnalyze, isLoading }) {
  const [mode, setMode] = useState('text'); // 'text' | 'file'
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      setFile(droppedFile);
      setMode('file');
    }
  }, []);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const fillSample = () => {
    setMode('text');
    setText(SAMPLE_JOB);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mode === 'text' && !text.trim()) return;
    if (mode === 'file' && !file) return;

    onAnalyze({ mode, text, file });
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl shadow-slate-200/50 dark:shadow-none border border-slate-200/80 dark:border-slate-800 p-6 md:p-8 transition-all">
      {/* Header con tabs y botón de demo */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Zap className="w-5 h-5 text-indigo-500" />
            Oferta de Trabajo / Vacante
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Ingresa la descripción de la vacante para calcular tu afinidad y adaptar tu CV.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fillSample}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 px-3 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800/80 transition flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Probar con ejemplo
          </button>

          <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setMode('text')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                mode === 'text'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              Pegar Texto
            </button>
            <button
              type="button"
              onClick={() => setMode('file')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                mode === 'file'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              Subir Archivo
            </button>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'text' ? (
          <div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Pega aquí la descripción completa de la vacante (roles, responsabilidades, tecnologías requeridas)..."
              rows={8}
              className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4 text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition leading-relaxed resize-none"
            />
            <div className="flex justify-between items-center text-xs text-slate-400 mt-2">
              <span>Mínimo 30 caracteres</span>
              <span>{text.length} caracteres</span>
            </div>
          </div>
        ) : (
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`relative border-2 border-dashed rounded-2xl p-10 text-center transition-all cursor-pointer ${
              isDragging
                ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/30 scale-[0.99]'
                : file
                ? 'border-emerald-400/80 bg-emerald-50/30 dark:bg-emerald-950/20'
                : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400 bg-slate-50/50 dark:bg-slate-950/30'
            }`}
          >
            <input
              type="file"
              id="file-upload"
              accept=".pdf,.txt,.png,.jpg,.jpeg,.webp"
              className="hidden"
              onChange={handleFileChange}
            />
            <label htmlFor="file-upload" className="cursor-pointer block">
              {file ? (
                <div className="flex flex-col items-center">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
                    {file.name}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setFile(null);
                    }}
                    className="mt-3 inline-flex items-center gap-1 text-xs text-rose-500 hover:text-rose-600 font-medium"
                  >
                    <X className="w-3.5 h-3.5" /> Quitar archivo
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-500 flex items-center justify-center mb-3">
                    <UploadCloud className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Arrastra tu archivo o captura aquí o <span className="text-indigo-600 dark:text-indigo-400 font-semibold underline">explora</span>
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Formatos admitidos: PDF, TXT o Imágenes (PNG, JPG, WEBP)
                  </p>
                </div>
              )}
            </label>
          </div>
        )}

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={isLoading || (mode === 'text' ? text.trim().length < 30 : !file)}
            className="flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] shadow-lg shadow-indigo-500/25 disabled:opacity-50 disabled:pointer-events-none transition"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                </svg>
                <span>Analizando con IA...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Analizar y Adaptar CV</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
