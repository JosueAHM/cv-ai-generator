<?php

namespace App\Services;

class CvDateSorter
{
    /**
     * Ordena las experiencias laborales cronológicamente de forma descendente
     * (la experiencia más reciente / actual primero).
     */
    public static function sortExperiencesDescending(array $experiences): array
    {
        if (count($experiences) <= 1) {
            return $experiences;
        }

        $indexed = [];
        foreach ($experiences as $i => $exp) {
            $indexed[] = ['original_index' => $i, 'data' => $exp];
        }

        usort($indexed, function ($a, $b) {
            $periodA = $a['data']['period'] ?? '';
            $periodB = $b['data']['period'] ?? '';

            $scoreA = self::calculatePeriodScore($periodA);
            $scoreB = self::calculatePeriodScore($periodB);

            if ($scoreA !== $scoreB) {
                // Descendente: Mayor puntuación (más reciente) primero
                return $scoreB <=> $scoreA;
            }

            // Si tienen la misma puntuación o no tienen fecha, mantener orden original
            return $a['original_index'] <=> $b['original_index'];
        });

        return array_map(fn($item) => $item['data'], $indexed);
    }

    /**
     * Ordena la formación académica de forma descendente (más reciente primero).
     */
    public static function sortEducationDescending(array $education): array
    {
        if (count($education) <= 1) {
            return $education;
        }

        $indexed = [];
        foreach ($education as $i => $edu) {
            $indexed[] = ['original_index' => $i, 'data' => $edu];
        }

        usort($indexed, function ($a, $b) {
            $periodA = $a['data']['period'] ?? '';
            $periodB = $b['data']['period'] ?? '';

            $scoreA = self::calculatePeriodScore($periodA);
            $scoreB = self::calculatePeriodScore($periodB);

            if ($scoreA !== $scoreB) {
                return $scoreB <=> $scoreA;
            }

            return $a['original_index'] <=> $b['original_index'];
        });

        return array_map(fn($item) => $item['data'], $indexed);
    }

    /**
     * Calcula una puntuación numérica ponderada para un periodo de tiempo.
     * Ejemplo:
     * - "2023 - Presente" => 9999000000 + 2023000 = 10001023000
     * - "2022 - 2024" => 2024000000 + 2022000 = 2026022000
     * - "2020 - 2022" => 2022000000 + 2020000 = 2024020000
     */
    public static function calculatePeriodScore(string $period): int
    {
        if (empty(trim($period))) {
            return 0;
        }

        $lower = mb_strtolower(trim($period));

        // 1. Detectar si el cargo es actual / vigente
        $isCurrent = (bool) preg_match('/(presente|actual|actualidad|present|current|hoy|now|vigente)/i', $lower);

        // 2. Extraer años de 4 dígitos (1900 - 2099)
        preg_match_all('/\b(19\d\d|20\d\d)\b/', $lower, $matches);
        $years = !empty($matches[0]) ? array_map('intval', $matches[0]) : [];

        // 3. Si no hay años de 4 dígitos, buscar años de 2 dígitos (ej. 05/22 - 08/24)
        if (empty($years)) {
            preg_match_all('/\b(?:0[1-9]|1[0-2])[\/\-](\d{2})\b/', $lower, $shortMatches);
            if (!empty($shortMatches[1])) {
                $years = array_map(fn($y) => intval($y) > 50 ? 1900 + intval($y) : 2000 + intval($y), $shortMatches[1]);
            }
        }

        if ($isCurrent) {
            $endYear = 9999;
            $startYear = !empty($years) ? end($years) : 9999;
        } elseif (count($years) >= 2) {
            $startYear = $years[0];
            $endYear = end($years);
        } elseif (count($years) === 1) {
            $startYear = $years[0];
            $endYear = $years[0];
        } else {
            return 0;
        }

        // 4. Extracción de mes para desempatar periodos con el mismo año
        $monthScore = self::extractMonthScore($lower);

        // Ponderación: Año de fin * 1,000,000 + Año de inicio * 1,000 + Mes (1 a 12)
        return ($endYear * 1000000) + ($startYear * 1000) + $monthScore;
    }

    private static function extractMonthScore(string $text): int
    {
        $months = [
            'dic' => 12, 'dec' => 12,
            'nov' => 11,
            'oct' => 10,
            'sep' => 9, 'sept' => 9,
            'ago' => 8, 'aug' => 8,
            'jul' => 7,
            'jun' => 6,
            'may' => 5,
            'abr' => 4, 'apr' => 4,
            'mar' => 3,
            'feb' => 2,
            'ene' => 1, 'jan' => 1,
        ];

        foreach ($months as $needle => $val) {
            if (str_contains($text, $needle)) {
                return $val;
            }
        }

        if (preg_match('/(0[1-9]|1[0-2])\s*[\/\-]\s*(?:19|20)?\d{2}/', $text, $m)) {
            return intval($m[1]);
        }

        return 0;
    }
}
