<?php

namespace Database\Seeders;

use App\Models\Resume;
use Illuminate\Database\Seeder;

class ResumeSeeder extends Seeder
{
    public function run(): void
    {
        Resume::create([
            'title' => 'Full Stack Developer (Laravel & React) - Base',
            'is_base' => true,
            'content' => [
                'personal_info' => [
                    'name' => 'Josué H.',
                    'title' => 'Full Stack Software Engineer',
                    'email' => 'josue@example.com',
                    'location' => 'Remoto / Híbrido',
                ],
                'summary' => 'Ingeniero de Software Full Stack con más de 4 años de experiencia diseñando y construyendo aplicaciones web escalables con Laravel, React, TypeScript y Tailwind CSS. Apasionado por la arquitectura limpia, integración de APIs de IA y optimización de rendimiento.',
                'skills' => [
                    'PHP', 'Laravel', 'React', 'TypeScript', 'Tailwind CSS',
                    'MySQL', 'PostgreSQL', 'RESTful APIs', 'Docker', 'Git',
                    'Redis', 'Testing (PHPUnit, Jest)', 'CI/CD'
                ],
                'experience' => [
                    [
                        'company' => 'Tech Solutions Corp',
                        'role' => 'Senior Full Stack Developer',
                        'period' => '2022 - Presente',
                        'highlights' => [
                            'Diseñé e implementé APIs RESTful en Laravel consumidas por clientes SPA en React con Tailwind CSS.',
                            'Reduje el tiempo de respuesta del backend en un 35% mediante optimización de consultas Eloquent y cacheo con Redis.',
                            'Lideré la integración de microservicios y consumo de LLMs (OpenAI y Gemini) para automatización de flujos de trabajo.'
                        ]
                    ],
                    [
                        'company' => 'Digital Innovations Lab',
                        'role' => 'Web Developer',
                        'period' => '2020 - 2022',
                        'highlights' => [
                            'Desarrollo de módulos frontend reactivos con React y Tailwind CSS para paneles de administración.',
                            'Mantenimiento y migración de bases de datos relacionales en MySQL y PostgreSQL.'
                        ]
                    ]
                ],
                'education' => [
                    [
                        'institution' => 'Universidad Nacional de Ingeniería',
                        'degree' => 'Ingeniería de Sistemas / Computación',
                        'period' => '2016 - 2021'
                    ]
                ]
            ],
            'raw_text' => 'Full Stack Developer con experiencia en Laravel, React y Tailwind CSS...'
        ]);
    }
}
