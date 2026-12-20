<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Se deja limpio sin datos de prueba por defecto.
        // Si se desean datos de prueba manuales: $this->call(ResumeSeeder::class);
    }
}
