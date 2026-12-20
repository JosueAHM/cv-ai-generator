import React, { useState, useRef } from 'react';
import { UploadCloud, FileText, Sparkles, Loader2, FileUp, AlertCircle, ArrowLeft } from 'lucide-react';
import { parseResumeCv } from '../services/api';

export default function ProfileUploadView({ onParsed, onCancel, canCancel = false }) {
  const [file, setFile] = useState(null);
  const [rawText, setRawText] = useState('');
  const [activeTab, setActiveTab] = useState('file'); // 'file' or 'text'
  const [isParsing, setIsParsing] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const isValidFile = (f) => {
    const validExtensions = ['.pdf', '.txt', '.png', '.jpg', '.jpeg', '.webp'];
    const name = f.name.toLowerCase();
    return validExtensions.some((ext) => name.endsWith(ext)) || f.type.startsWith('image/') || f.type === 'application/pdf' || f.type === 'text/plain';
  };

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (selected) {
      if (isValidFile(selected)) {
        setFile(selected);
        setError(null);
      } else {
        setError('Por favor selecciona un archivo PDF, TXT o Imagen (PNG, JPG, WEBP).');
      }
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      if (isValidFile(dropped)) {
        setFile(dropped);
        setError(null);
      } else {
        setError('Por favor arrastra un archivo PDF, TXT o Imagen (PNG, JPG, WEBP).');
      }
    }
  };

  const handleProcess = async () => {
    if (activeTab === 'file' && !file) {
      setError('Por favor selecciona un archivo PDF, TXT o Imagen de tu currículum.');
      return;
    }
    if (activeTab === 'text' && !rawText.trim()) {
      setError('Por favor pega el texto de tu currículum.');
      return;
    }

    setIsParsing(true);
    setError(null);

    try {
      const data = await parseResumeCv({
        file: activeTab === 'file' ? file : null,
        rawText: activeTab === 'text' ? rawText : null,
      });

      onParsed(data);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Error al procesar el currículum con Inteligencia Artificial.');
    } finally {
      setIsParsing(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {canCancel && (
        <button
          onClick={onCancel}
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a mis perfiles
        </button>
      )}

      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-none space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 mb-2">
            <Sparkles className="w-8 h-8" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Sube tu Hoja de Vida (CV)
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-lg mx-auto">
            La Inteligencia Artificial extraerá automáticamente tu información de contacto, experiencia, habilidades y educación para que puedas revisarla en un formulario editable.
          </p>
        </div>

        {/* Selector de modo: Archivo vs Texto */}
        <div className="flex justify-center">
          <div className="inline-flex p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setActiveTab('file')}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all ${
                activeTab === 'file'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Subir Archivo (PDF / TXT)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('text')}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all ${
                activeTab === 'text'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Pegar Texto
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-sm flex items-start gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-medium">{error}</p>
            </div>
          </div>
        )}

        {/* Vista por archivo */}
        {activeTab === 'file' ? (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
              file
                ? 'border-indigo-500 bg-indigo-50/30 dark:bg-indigo-950/20'
                : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-800/40'
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".pdf,.txt,.png,.jpg,.jpeg,.webp"
              className="hidden"
            />
            {file ? (
              <div className="space-y-3">
                <div className="w-12 h-12 mx-auto rounded-xl bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-base font-semibold text-slate-800 dark:text-slate-200">{file.name}</p>
                  <p className="text-xs text-slate-500">{(file.size / 1024).toFixed(1)} KB • Haz clic para cambiar archivo</p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="w-12 h-12 mx-auto rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400">
                  <UploadCloud className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-base font-semibold text-slate-800 dark:text-slate-200">
                    Arrastra tu currículum o captura aquí o haz clic para explorar
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Formatos soportados: PDF, TXT o Imágenes (PNG, JPG, WEBP)
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div>
            <textarea
              rows={8}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Pega aquí todo el texto de tu currículum..."
              className="w-full p-4 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm leading-relaxed"
            />
          </div>
        )}

        {/* Botón de acción */}
        <div className="pt-2">
          <button
            type="button"
            disabled={isParsing || (activeTab === 'file' && !file) || (activeTab === 'text' && !rawText.trim())}
            onClick={handleProcess}
            className="w-full py-3.5 px-6 rounded-2xl font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            {isParsing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Extrayendo información con IA...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                <span>Analizar y Extraer Datos de mi CV</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
