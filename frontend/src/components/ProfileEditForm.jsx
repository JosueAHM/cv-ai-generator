import React, { useRef, useState } from 'react';
import { 
  User, Users, Briefcase, GraduationCap, Wrench, Plus, Trash2, 
  Save, ArrowLeft, Loader2, CheckCircle2, Sparkles, ArrowDownUp, Camera, UploadCloud, ShieldCheck, AlertCircle
} from 'lucide-react';
import { sortExperiencesDescending, sortEducationDescending } from '../utils/dateSorter';
import { processPassportPhoto } from '../utils/imageCropper';
import { getResumePhotoUrl } from '../services/api';

export default function ProfileEditForm({ initialData, onSave, onCancel, isSaving = false }) {
  const [title, setTitle] = useState(initialData?.title || 'Mi Perfil Profesional');
  const [personalInfo, setPersonalInfo] = useState({
    name: initialData?.content?.personal_info?.name || '',
    title: initialData?.content?.personal_info?.title || '',
    email: initialData?.content?.personal_info?.email || '',
    phone: initialData?.content?.personal_info?.phone || '',
    location: initialData?.content?.personal_info?.location || '',
    linkedin: initialData?.content?.personal_info?.linkedin || '',
    website: initialData?.content?.personal_info?.website || '',
  });

  const [summary, setSummary] = useState(initialData?.content?.summary || '');
  const [skills, setSkills] = useState(initialData?.content?.skills || []);
  const [newSkill, setNewSkill] = useState('');

  const [experience, setExperience] = useState(
    initialData?.content?.experience && initialData.content.experience.length > 0
      ? initialData.content.experience
      : [{ role: '', company: '', period: '', highlights: [''] }]
  );

  const [education, setEducation] = useState(
    initialData?.content?.education && initialData.content.education.length > 0
      ? initialData.content.education
      : [{ institution: '', degree: '', period: '' }]
  );

  const [references, setReferences] = useState(
    initialData?.content?.references && initialData.content.references.length > 0
      ? initialData.content.references
      : []
  );

  // Foto carnet opcional
  const photoInputRef = useRef(null);
  const [pendingPhoto, setPendingPhoto] = useState(null);
  const [removeExistingPhoto, setRemoveExistingPhoto] = useState(false);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState(null);

  const savedPhotoUrl = !removeExistingPhoto ? getResumePhotoUrl(initialData, 'carnet') : null;
  const activePhotoPreviewUrl = pendingPhoto?.previewUrl || savedPhotoUrl;

  const handlePhotoFile = async (file) => {
    if (!file) return;
    setPhotoError(null);
    setIsProcessingPhoto(true);
    try {
      const processed = await processPassportPhoto(file);
      setPendingPhoto(processed);
      setRemoveExistingPhoto(false);
    } catch (err) {
      setPhotoError(err.message || 'No se pudo procesar la fotografía.');
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const handlePhotoDrop = (e) => {
    e.preventDefault();
    setIsDraggingPhoto(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      handlePhotoFile(dropped);
    }
  };

  const handleRemovePhoto = () => {
    setPendingPhoto(null);
    setPhotoError(null);
    if (initialData?.has_photo) {
      setRemoveExistingPhoto(true);
    }
    if (photoInputRef.current) {
      photoInputRef.current.value = '';
    }
  };

  // Skill management
  const handleAddSkill = (e) => {
    e?.preventDefault();
    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
      setSkills([...skills, newSkill.trim()]);
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setSkills(skills.filter((s) => s !== skillToRemove));
  };

  // Experience management: Al añadir experiencia pasa a ser la primera para agregar
  const handleAddExperience = () => {
    setExperience([{ role: '', company: '', period: '', highlights: [''] }, ...experience]);
  };

  const handleSortExperiences = () => {
    setExperience(sortExperiencesDescending(experience));
  };

  const handleRemoveExperience = (index) => {
    setExperience(experience.filter((_, i) => i !== index));
  };

  const handleExperienceChange = (index, field, value) => {
    const updated = [...experience];
    updated[index][field] = value;
    setExperience(updated);
  };

  const handleAddHighlight = (expIndex) => {
    const updated = [...experience];
    updated[expIndex].highlights.push('');
    setExperience(updated);
  };

  const handleHighlightChange = (expIndex, hIndex, value) => {
    const updated = [...experience];
    updated[expIndex].highlights[hIndex] = value;
    setExperience(updated);
  };

  const handleRemoveHighlight = (expIndex, hIndex) => {
    const updated = [...experience];
    updated[expIndex].highlights = updated[expIndex].highlights.filter((_, i) => i !== hIndex);
    setExperience(updated);
  };

  // Education management
  const handleAddEducation = () => {
    setEducation([{ institution: '', degree: '', period: '' }, ...education]);
  };

  const handleRemoveEducation = (index) => {
    setEducation(education.filter((_, i) => i !== index));
  };

  const handleEducationChange = (index, field, value) => {
    const updated = [...education];
    updated[index][field] = value;
    setEducation(updated);
  };

  // References management
  const handleAddReference = () => {
    setReferences([{ name: '', role: '', company: '', phone: '', email: '', relation: '' }, ...references]);
  };

  const handleRemoveReference = (index) => {
    setReferences(references.filter((_, i) => i !== index));
  };

  const handleReferenceChange = (index, field, value) => {
    const updated = [...references];
    updated[index][field] = value;
    setReferences(updated);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanContent = {
      personal_info: personalInfo,
      summary,
      skills,
      experience: sortExperiencesDescending(experience.filter((e) => e.role || e.company)),
      education: sortEducationDescending(education.filter((e) => e.institution || e.degree)),
      references: references.filter((r) => r.name || r.phone || r.email),
    };

    onSave(
      {
        title,
        content: cleanContent,
        raw_text: initialData?.raw_text || '',
        is_base: true,
      },
      {
        pendingPhoto,
        removeExistingPhoto,
      }
    );
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl mx-auto space-y-8">
      {/* Barra superior de acciones */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-500" />
              Revisar y Editar Perfil
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Verifica los datos extraídos por la IA y modifícalos antes de guardar.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-md shadow-indigo-500/25 flex items-center gap-2 transition disabled:opacity-50 cursor-pointer"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Guardando...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Guardar Perfil</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Nombre del Perfil */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
            Nombre identificador de este perfil
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="ej. Full Stack Developer - CV Principal"
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold text-base"
          />
        </div>
      </div>

      {/* Información Personal */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <User className="w-5 h-5 text-indigo-500" />
          Información Personal y Contacto
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Nombre Completo</label>
            <input
              type="text"
              value={personalInfo.name}
              onChange={(e) => setPersonalInfo({ ...personalInfo, name: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Titular Profesional</label>
            <input
              type="text"
              value={personalInfo.title}
              onChange={(e) => setPersonalInfo({ ...personalInfo, title: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Correo Electrónico</label>
            <input
              type="email"
              value={personalInfo.email}
              onChange={(e) => setPersonalInfo({ ...personalInfo, email: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Teléfono</label>
            <input
              type="text"
              value={personalInfo.phone}
              onChange={(e) => setPersonalInfo({ ...personalInfo, phone: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Ubicación / Modalidad</label>
            <input
              type="text"
              value={personalInfo.location}
              onChange={(e) => setPersonalInfo({ ...personalInfo, location: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">LinkedIn o Portfolio</label>
            <input
              type="text"
              value={personalInfo.linkedin || personalInfo.website}
              onChange={(e) => setPersonalInfo({ ...personalInfo, linkedin: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Foto Carnet Opcional (Drag & Drop) */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-indigo-500" />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Foto Carnet (Opcional)
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                Activable al exportar PDF
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              Compatible con ATS (modo activable)
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            {activePhotoPreviewUrl && (
              <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 shrink-0">
                <img
                  src={activePhotoPreviewUrl}
                  alt="Vista previa foto carnet"
                  className="w-16 h-[85px] object-cover rounded-lg border border-slate-300 dark:border-slate-600 shadow-xs"
                />
                <div className="space-y-1.5 pr-1">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {pendingPhoto ? 'Nueva foto lista' : 'Foto guardada'}
                  </p>
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="text-left text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Cambiar foto
                    </button>
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="text-left text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                    >
                      Quitar foto
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingPhoto(true);
              }}
              onDragLeave={() => setIsDraggingPhoto(false)}
              onDrop={handlePhotoDrop}
              onClick={() => photoInputRef.current?.click()}
              className={`flex-1 rounded-2xl border-2 border-dashed p-4 text-center cursor-pointer transition flex flex-col items-center justify-center gap-1.5 ${
                isDraggingPhoto
                  ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
                  : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 bg-slate-50/60 dark:bg-slate-800/30'
              }`}
            >
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handlePhotoFile(e.target.files?.[0])}
                className="hidden"
              />
              {isProcessingPhoto ? (
                <>
                  <Loader2 className="w-5 h-5 text-indigo-500 animate-spin" />
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Recortando y optimizando formato carnet...
                  </span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-5 h-5 text-indigo-500" />
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Arrastra tu foto aquí o haz clic para seleccionarla
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    JPG, PNG o WEBP • Se recorta automáticamente a formato carnet (3:4) y circular (1:1).
                  </p>
                </>
              )}
            </div>
          </div>

          {photoError && (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{photoError}</span>
            </div>
          )}
        </div>
      </div>

      {/* Resumen Profesional */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 space-y-3">
        <h3 className="text-base font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
          Resumen Profesional
        </h3>
        <textarea
          rows={4}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Escribe o ajusta tu resumen profesional..."
          className="w-full p-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {/* Habilidades (Skills) */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <Wrench className="w-5 h-5 text-indigo-500" />
          Habilidades Técnicas y Blandas
        </h3>

        <div className="flex gap-2">
          <input
            type="text"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddSkill(e)}
            placeholder="Añadir habilidad (ej. TypeScript, Docker, Liderazgo)..."
            className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="button"
            onClick={handleAddSkill}
            className="px-4 py-2 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-semibold rounded-xl border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 text-sm transition"
          >
            Añadir
          </button>
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          {skills.map((skill, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
            >
              {skill}
              <button
                type="button"
                onClick={() => handleRemoveSkill(skill)}
                className="hover:text-rose-500 transition text-slate-400"
              >
                ×
              </button>
            </span>
          ))}
          {skills.length === 0 && (
            <p className="text-xs text-slate-400">No hay habilidades registradas. Añade algunas arriba.</p>
          )}
        </div>
      </div>

      {/* Experiencia Laboral */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-indigo-500" />
              Experiencia Laboral
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Organizada cronológicamente con la experiencia más reciente primero.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {experience.length > 1 && (
              <button
                type="button"
                onClick={handleSortExperiences}
                title="Ordenar cronológicamente (más reciente primero)"
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline cursor-pointer"
              >
                <ArrowDownUp className="w-3.5 h-3.5" />
                Ordenar por fecha
              </button>
            )}
            <button
              type="button"
              onClick={handleAddExperience}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Añadir Experiencia
            </button>
          </div>
        </div>

        <div className="space-y-6">
          {experience.map((exp, expIdx) => (
            <div
              key={expIdx}
              className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                  Experiencia #{expIdx + 1}
                </span>
                {experience.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveExperience(expIdx)}
                    className="text-xs text-rose-500 hover:text-rose-600 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Eliminar
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Cargo</label>
                  <input
                    type="text"
                    value={exp.role || ''}
                    onChange={(e) => handleExperienceChange(expIdx, 'role', e.target.value)}
                    placeholder="ej. Senior Software Engineer"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Empresa</label>
                  <input
                    type="text"
                    value={exp.company || ''}
                    onChange={(e) => handleExperienceChange(expIdx, 'company', e.target.value)}
                    placeholder="ej. Globant"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Periodo</label>
                  <input
                    type="text"
                    value={exp.period || ''}
                    onChange={(e) => handleExperienceChange(expIdx, 'period', e.target.value)}
                    placeholder="ej. 2021 - Presente"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Logros / Responsabilidades (Highlights) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Logros y responsabilidades destacadas:
                  </label>
                  <button
                    type="button"
                    onClick={() => handleAddHighlight(expIdx)}
                    className="text-[11px] text-indigo-500 hover:underline"
                  >
                    + Añadir viñeta
                  </button>
                </div>
                {(exp.highlights || []).map((highlight, hIdx) => (
                  <div key={hIdx} className="flex gap-2 items-center">
                    <span className="text-slate-400 text-xs">•</span>
                    <input
                      type="text"
                      value={highlight}
                      onChange={(e) => handleHighlightChange(expIdx, hIdx, e.target.value)}
                      placeholder="Describe un logro clave o impacto cuantificable..."
                      className="flex-1 px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveHighlight(expIdx, hIdx)}
                      className="text-slate-400 hover:text-rose-500 text-xs px-1"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Educación */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-indigo-500" />
            Educación
          </h3>
          <button
            type="button"
            onClick={handleAddEducation}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            <Plus className="w-4 h-4" />
            Añadir Educación
          </button>
        </div>

        <div className="space-y-4">
          {education.map((edu, eduIdx) => (
            <div
              key={eduIdx}
              className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                  Educación #{eduIdx + 1}
                </span>
                {education.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveEducation(eduIdx)}
                    className="text-xs text-rose-500 hover:text-rose-600 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Eliminar
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Institución</label>
                  <input
                    type="text"
                    value={edu.institution || ''}
                    onChange={(e) => handleEducationChange(eduIdx, 'institution', e.target.value)}
                    placeholder="ej. Universidad Nacional"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Título o Carrera</label>
                  <input
                    type="text"
                    value={edu.degree || ''}
                    onChange={(e) => handleEducationChange(eduIdx, 'degree', e.target.value)}
                    placeholder="ej. Ingeniería de Sistemas"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Periodo</label>
                  <input
                    type="text"
                    value={edu.period || ''}
                    onChange={(e) => handleEducationChange(eduIdx, 'period', e.target.value)}
                    placeholder="ej. 2018 - 2023"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Referencias Personales y Laborales */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-500" />
              Referencias Personales y Laborales
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Añade contactos de referencia profesional o personal para tu currículum.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddReference}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Añadir Referencia
          </button>
        </div>

        {references.length === 0 ? (
          <div className="text-center py-6 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No tienes referencias registradas. Haz clic en "Añadir Referencia" si deseas agregarlas.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {references.map((ref, refIdx) => (
              <div
                key={refIdx}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                    Referencia #{refIdx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveReference(refIdx)}
                    className="text-xs text-rose-500 hover:text-rose-600 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Eliminar
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Nombre Completo</label>
                    <input
                      type="text"
                      value={ref.name || ''}
                      onChange={(e) => handleReferenceChange(refIdx, 'name', e.target.value)}
                      placeholder="ej. Dra. María Gómez"
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Cargo y Empresa</label>
                    <input
                      type="text"
                      value={ref.role || ''}
                      onChange={(e) => handleReferenceChange(refIdx, 'role', e.target.value)}
                      placeholder="ej. Tech Lead - Globant"
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Teléfono</label>
                    <input
                      type="text"
                      value={ref.phone || ''}
                      onChange={(e) => handleReferenceChange(refIdx, 'phone', e.target.value)}
                      placeholder="ej. +57 310 123 4567"
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Correo o Relación</label>
                    <input
                      type="text"
                      value={ref.email || ref.relation || ''}
                      onChange={(e) => handleReferenceChange(refIdx, 'email', e.target.value)}
                      placeholder="ej. maria@empresa.com"
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Botones finales */}
      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-6 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSaving}
          className="px-8 py-2.5 rounded-xl text-white font-semibold text-sm bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-md shadow-indigo-500/25 flex items-center gap-2 transition disabled:opacity-50 cursor-pointer"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Guardando Perfil...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>Guardar Perfil y Continuar</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
