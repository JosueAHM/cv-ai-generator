import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import JobDropzone from './components/JobDropzone';
import AnalysisPanel from './components/AnalysisPanel';
import TailoredCvPreview from './components/TailoredCvPreview';
import ProfileUploadView from './components/ProfileUploadView';
import ProfileEditForm from './components/ProfileEditForm';
import ProfileSelector from './components/ProfileSelector';
import SettingsModal from './components/SettingsModal';
import {
  getResumes,
  analyzeJob,
  createResume,
  updateResume,
  deleteResume,
  getAiSettings,
  uploadResumePhoto,
  deleteResumePhoto,
} from './services/api';
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from 'lucide-react';

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [result, setResult] = useState(null);

  // Vistas disponibles: 'dashboard', 'upload', 'edit'
  const [currentView, setCurrentView] = useState('dashboard');
  const [editingProfile, setEditingProfile] = useState(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Configuración de credenciales IA
  const [aiSettings, setAiSettings] = useState(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isFirstRunSetup, setIsFirstRunSetup] = useState(false);

  // Sync dark mode class with root html
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Fetch initial base resumes & AI settings
  useEffect(() => {
    let isCancelled = false;

    const initializeApp = async () => {
      setIsInitializing(true);
      try {
        const [resumesResult, settingsResult] = await Promise.allSettled([
          getResumes(),
          getAiSettings(),
        ]);

        if (isCancelled) return;

        if (resumesResult.status === 'fulfilled') {
          const data = resumesResult.value;
          setResumes(data || []);

          if (data && data.length > 0) {
            setSelectedResumeId(data[0].id);
            setCurrentView('dashboard');
          } else {
            // Si no existen perfiles, dirigir directamente a subir CV
            setCurrentView('upload');
          }
        } else {
          console.error(resumesResult.reason);
          setError('No se pudo conectar con el backend de Laravel. Asegúrate de que el servidor esté activo.');
        }

        if (settingsResult.status === 'fulfilled') {
          const settings = settingsResult.value;
          setAiSettings(settings);
          if (settings && settings.configured === false) {
            setIsFirstRunSetup(true);
            setIsSettingsOpen(true);
          }
        }
      } finally {
        if (!isCancelled) {
          setIsInitializing(false);
        }
      }
    };

    initializeApp();

    return () => {
      isCancelled = true;
    };
  }, []);

  const handleSettingsUpdated = (updatedStatus, message, shouldCloseModal = false) => {
    setAiSettings(updatedStatus);
    if (updatedStatus?.configured) {
      setIsFirstRunSetup(false);
    }
    if (message) {
      setSuccessMessage(message);
    }
    if (shouldCloseModal) {
      setIsSettingsOpen(false);
    }
  };

  // Manejador cuando la IA termina de extraer el CV
  const handleParsedCv = (parsedData) => {
    setEditingProfile(parsedData);
    setCurrentView('edit');
    setSuccessMessage('¡Información extraída con éxito! Revisa y ajusta los campos antes de guardar.');
  };

  // Guardar perfil (nuevo o edición)
  const handleSaveProfile = async (profileData, photoAction = {}) => {
    setIsSavingProfile(true);
    setError(null);

    try {
      let savedResume;
      const isEditing = Boolean(editingProfile?.id);

      if (isEditing) {
        // Actualizar perfil existente
        savedResume = await updateResume(editingProfile.id, profileData);
      } else {
        // Crear nuevo perfil
        savedResume = await createResume(profileData);
      }

      if (photoAction?.pendingPhoto) {
        savedResume = await uploadResumePhoto(savedResume.id, photoAction.pendingPhoto);
      } else if (photoAction?.removeExistingPhoto && savedResume.has_photo) {
        savedResume = await deleteResumePhoto(savedResume.id);
      }

      if (isEditing) {
        setResumes((prev) => prev.map((r) => (r.id === savedResume.id ? savedResume : r)));
        setSuccessMessage('Perfil actualizado correctamente.');
      } else {
        setResumes((prev) => [savedResume, ...prev]);
        setSelectedResumeId(savedResume.id);
        setSuccessMessage('¡Perfil guardado con éxito! Ahora puedes analizar ofertas laborales.');
      }

      setEditingProfile(null);
      setCurrentView('dashboard');
    } catch (err) {
      console.error(err);
      setError(err.message || 'Error al guardar el perfil.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Abrir formulario para editar el perfil activo
  const handleEditCurrentProfile = (profile) => {
    setEditingProfile(profile);
    setCurrentView('edit');
  };

  // Eliminar perfil
  const handleDeleteProfile = async (id) => {
    if (!window.confirm('¿Estás seguro de que deseas eliminar este perfil?')) {
      return;
    }

    try {
      await deleteResume(id);
      const remaining = resumes.filter((r) => r.id !== id);
      setResumes(remaining);

      if (remaining.length > 0) {
        setSelectedResumeId(remaining[0].id);
      } else {
        setSelectedResumeId(null);
        setCurrentView('upload');
      }

      setSuccessMessage('Perfil eliminado.');
    } catch (err) {
      console.error(err);
      setError(err.message || 'Error al eliminar el perfil.');
    }
  };

  // Análisis de la vacante contra el CV activo
  const handleAnalyze = async ({ text, file }) => {
    if (!selectedResumeId) {
      setError('Por favor selecciona o sube una hoja de vida base primero.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const data = await analyzeJob({
        resumeId: selectedResumeId,
        text,
        file,
      });
      setResult(data);
      setSuccessMessage('¡Análisis completado con éxito!');
    } catch (err) {
      console.error(err);
      setError(err.message || 'Error al procesar la vacante.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors">
      <Navbar
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        resumes={resumes}
        selectedResumeId={selectedResumeId}
        setSelectedResumeId={setSelectedResumeId}
        onAddNewProfile={() => {
          setEditingProfile(null);
          setCurrentView('upload');
        }}
        aiSettings={aiSettings}
        onOpenSettings={() => {
          setIsFirstRunSetup(false);
          setIsSettingsOpen(true);
        }}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 space-y-8">
        {/* Banner de Bienvenida */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-slate-900 via-indigo-900 to-indigo-600 dark:from-white dark:via-slate-100 dark:to-indigo-400 bg-clip-text text-transparent">
            Optimiza tu CV para cualquier oferta laboral
          </h1>
          <p className="text-sm md:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            {resumes.length === 0
              ? 'Para comenzar, sube tu currículum (PDF o TXT). Nuestra IA extraerá tus datos y los organizará en un perfil profesional.'
              : 'Selecciona tu perfil de CV, pega la vacante y obtén un análisis ATS detallado junto a tu CV adaptado.'}
          </p>
        </div>

        {/* Aviso si falta configurar API Key */}
        {!isInitializing && aiSettings && !aiSettings.configured && (
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-200 text-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <KeyRound className="w-5 h-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <div>
                <p className="font-semibold">Configura tu API Key de IA para comenzar</p>
                <p className="text-xs opacity-90">
                  Las funciones de extracción de CV y análisis de vacantes requieren una clave de Gemini, Codex (OpenAI) o Claude.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-amber-600 hover:bg-amber-700 text-white transition cursor-pointer"
            >
              Configurar API Key
            </button>
          </div>
        )}

        {/* Notificaciones */}
        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-sm flex items-start gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold">Atención:</p>
              <p>{error}</p>
            </div>
            <button onClick={() => setError(null)} className="text-xs font-semibold hover:underline">
              Cerrar
            </button>
          </div>
        )}

        {successMessage && (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-sm flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-medium">{successMessage}</p>
            </div>
            <button onClick={() => setSuccessMessage(null)} className="text-xs font-semibold hover:underline">
              Cerrar
            </button>
          </div>
        )}

        {/* Indicador de carga inicial */}
        {isInitializing ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
            <p className="text-sm text-slate-500">Cargando aplicación...</p>
          </div>
        ) : (
          <>
            {/* VISTA 1: SUBIR CV (Onboarding inicial o añadir nuevo perfil) */}
            {currentView === 'upload' && (
              <ProfileUploadView
                onParsed={handleParsedCv}
                onCancel={() => setCurrentView('dashboard')}
                canCancel={resumes.length > 0}
              />
            )}

            {/* VISTA 2: FORMULARIO EDITABLE DE PERFIL */}
            {currentView === 'edit' && (
              <ProfileEditForm
                initialData={editingProfile}
                onSave={handleSaveProfile}
                onCancel={() => {
                  setEditingProfile(null);
                  setCurrentView(resumes.length > 0 ? 'dashboard' : 'upload');
                }}
                isSaving={isSavingProfile}
              />
            )}

            {/* VISTA 3: DASHBOARD PRINCIPAL (Selector de Perfiles + Match Vacante) */}
            {currentView === 'dashboard' && resumes.length > 0 && (
              <div className="space-y-8">
                {/* Selector de Perfiles de Usuario */}
                <ProfileSelector
                  resumes={resumes}
                  selectedResumeId={selectedResumeId}
                  onSelectResume={(id) => setSelectedResumeId(id)}
                  onAddNew={() => {
                    setEditingProfile(null);
                    setCurrentView('upload');
                  }}
                  onEditCurrent={handleEditCurrentProfile}
                  onDeleteCurrent={handleDeleteProfile}
                />

                {/* Zona de Drop & Entrada de Oferta Laboral */}
                <JobDropzone onAnalyze={handleAnalyze} isLoading={isLoading} />

                {/* Panel de Análisis en Tiempo Real */}
                {result?.analysis && <AnalysisPanel analysis={result.analysis} />}

                {/* Módulo de Previsualización y Adaptación */}
                {result?.tailored_resume && (
                  <TailoredCvPreview
                    tailoredResume={result.tailored_resume}
                    activeResume={resumes.find((r) => r.id === selectedResumeId)}
                  />
                )}
              </div>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 py-6 text-center text-xs text-slate-400">
        JobFit AI • Creado con Laravel & React
      </footer>

      {isSettingsOpen && (
        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          aiSettings={aiSettings}
          isFirstRun={isFirstRunSetup}
          onSettingsUpdated={handleSettingsUpdated}
        />
      )}
    </div>
  );
}
