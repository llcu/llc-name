<?php

declare(strict_types=1);

namespace LLCU\LlcName;

/**
 * Builds the regex patterns that find rule words in a name.
 */
final class WordPattern
{
    /** Not preceded by a letter or digit, so "Inc" never matches inside "Zinc". */
    public const string START = '(?<![\p{L}\p{N}])';

    /** Not followed by a letter or digit, so "Inc" never matches inside "Incredible". */
    public const string END = '(?![\p{L}\p{N}])';

    /**
     * A regex alternation of literal words, longest first so the longest spelling wins.
     *
     * @param list<string> $words The words.
     * @return string The alternation, without the surrounding group.
     */
    public static function buildAlternation(array $words): string
    {
        usort($words, static fn(string $a, string $b): int => mb_strlen($b) <=> mb_strlen($a));

        return implode('|', array_map(static fn(string $word): string => preg_quote($word, '/'), $words));
    }
}
