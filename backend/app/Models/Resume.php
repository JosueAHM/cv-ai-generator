<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

class Resume extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'is_base',
        'content',
        'raw_text',
        'photo_path',
        'photo_square_path',
    ];

    protected $hidden = [
        'photo_path',
        'photo_square_path',
    ];

    protected $appends = [
        'has_photo',
    ];

    protected function casts(): array
    {
        return [
            'is_base' => 'boolean',
            'content' => 'array',
        ];
    }

    public function getHasPhotoAttribute(): bool
    {
        return !empty($this->photo_path) && Storage::disk('local')->exists($this->photo_path);
    }

    public function getPhotoDataUri(string $shape = 'carnet'): ?string
    {
        $path = ($shape === 'circle' && !empty($this->photo_square_path) && Storage::disk('local')->exists($this->photo_square_path))
            ? $this->photo_square_path
            : $this->photo_path;

        if (empty($path) || !Storage::disk('local')->exists($path)) {
            return null;
        }

        $bytes = Storage::disk('local')->get($path);
        $extension = strtolower(pathinfo($path, PATHINFO_EXTENSION));
        $mime = match ($extension) {
            'jpg', 'jpeg' => 'image/jpeg',
            'png' => 'image/png',
            'webp' => 'image/webp',
            default => 'image/jpeg',
        };

        return 'data:' . $mime . ';base64,' . base64_encode($bytes);
    }

    public function deleteStoredPhotos(): void
    {
        foreach ([$this->photo_path, $this->photo_square_path] as $path) {
            if (!empty($path) && Storage::disk('local')->exists($path)) {
                Storage::disk('local')->delete($path);
            }
        }
    }

    public function jobAnalyses(): HasMany
    {
        return $this->hasMany(JobAnalysis::class);
    }
}
