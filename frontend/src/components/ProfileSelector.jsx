import React from 'react';
import { User, Plus, Edit3, Trash2, CheckCircle2 } from 'lucide-react';
import { getResumePhotoUrl } from '../services/api';

export default function ProfileSelector({
  resumes,
  selectedResumeId,
  onSelectResume,
  onAddNew,
  onEditCurrent,
  onDeleteCurrent,
}) {
  const currentResume = resumes.find((r) => r.id === selectedResumeId);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <User className="w-4 h-4 text-indigo-500" />
            Perfiles de CV Disponibles ({resumes.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Selecciona el perfil base que deseas contrastar contra vacantes laborales.
          </p>
        </div>

        {/* Botón para subir o crear nuevo perfil */}
        <button
          type="button"
          onClick={onAddNew}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-sm shadow-indigo-500/20 transition cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Subir Nuevo CV</span>
        </button>
      </div>

      {/* Lista de botones / tarjetas de perfiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {resumes.map((resume) => {
          const isSelected = resume.id === selectedResumeId;
          const candidateName = resume.content?.personal_info?.name || 'Candidato';
          const professionalTitle = resume.content?.personal_info?.title || resume.title;
          const avatarUrl = getResumePhotoUrl(resume, 'circle');

          return (
            <div
              key={resume.id}
              onClick={() => onSelectResume(resume.id)}
              className={`p-4 rounded-2xl border text-left cursor-pointer transition-all flex flex-col justify-between gap-3 ${
                isSelected
                  ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/30 ring-2 ring-indigo-500/20 shadow-sm'
                  : 'border-slate-200 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-800/30 hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              <div className="flex items-start gap-3">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={candidateName}
                    className="w-9 h-9 rounded-full object-cover border border-slate-300 dark:border-slate-600 shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-slate-200/80 dark:bg-slate-700/70 text-slate-500 dark:text-slate-300 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                )}

                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {candidateName}
                    </span>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 shrink-0">
                        <CheckCircle2 className="w-3 h-3" />
                        Activo
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium truncate">
                    {professionalTitle}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {resume.title}
                  </p>
                </div>
              </div>

              {/* Botón indicador */}
              <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-[11px]">
                <span className="text-slate-400">
                  {resume.content?.skills?.length || 0} habilidades registradas
                </span>
                <span className={`font-semibold ${isSelected ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500'}`}>
                  {isSelected ? 'Seleccionado' : 'Elegir'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Barra de acciones sobre el perfil activo seleccionado */}
      {currentResume && (
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <span className="font-semibold">Perfil activo:</span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-medium text-slate-800 dark:text-slate-200">
              {currentResume.content?.personal_info?.name || currentResume.title}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEditCurrent(currentResume)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition"
            >
              <Edit3 className="w-3.5 h-3.5 text-indigo-500" />
              Editar datos del perfil
            </button>

            <button
              type="button"
              onClick={() => onDeleteCurrent(currentResume.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Eliminar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
