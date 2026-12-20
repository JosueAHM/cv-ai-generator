<?php

namespace App\Services\AI\Concerns;

trait ParsesJsonResponse
{
    protected function decodeJsonText(?string $text): ?array
    {
        if (!is_string($text) || trim($text) === '') {
            return null;
        }

        $clean = preg_replace('/^```(?:json)?\s*/i', '', trim($text));
        $clean = preg_replace('/\s*```$/', '', (string) $clean);
        $clean = trim((string) $clean);

        $parsed = json_decode($clean, true);
        if (is_array($parsed)) {
            return $parsed;
        }

        $firstBrace = strpos($clean, '{');
        $lastBrace = strrpos($clean, '}');
        if ($firstBrace !== false && $lastBrace !== false && $lastBrace > $firstBrace) {
            $slice = substr($clean, $firstBrace, $lastBrace - $firstBrace + 1);
            $parsed = json_decode($slice, true);
            if (is_array($parsed)) {
                return $parsed;
            }
        }

        return null;
    }
}
