<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class AnalyzeJobRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'resume_id' => ['required', 'exists:resumes,id'],
            'job_description' => ['required_without:file', 'nullable', 'string', 'min:15'],
            'file' => ['required_without:job_description', 'nullable', 'file', 'mimes:pdf,txt,png,jpg,jpeg,webp', 'max:10240'],
        ];
    }

    public function messages(): array
    {
        return [
            'resume_id.required' => 'Debes seleccionar un perfil de hoja de vida.',
            'resume_id.exists' => 'El perfil seleccionado no existe.',
            'job_description.required_without' => 'Debes ingresar el texto de la vacante o subir un archivo/imagen.',
            'job_description.min' => 'La descripción del empleo debe tener al menos 15 caracteres.',
            'file.mimes' => 'El archivo debe estar en formato PDF, TXT o Imagen (PNG, JPG, WEBP).',
            'file.max' => 'El archivo no debe superar los 10MB.',
        ];
    }
}
