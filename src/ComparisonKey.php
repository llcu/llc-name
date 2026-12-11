<?php

declare(strict_types=1);

namespace LLCU\LlcName;

/**
 * Reduces a name to what makes it distinguishable from another. Two names with the same key
 * are not distinguishable: the designator, singular/plural, possessives, "a", "an", "the",
 * "and", "or", "&", punctuation and numerals vs number words do not count. The plural rule
 * is a heuristic ("Widgets" → "widget", "Boxes" → "box").
 */
final class ComparisonKey
{
    private const array ONES = [
        'zero',
        'one',
        'two',
        'three',
        'four',
        'five',
        'six',
        'seven',
        'eight',
        'nine',
        'ten',
        'eleven',
        'twelve',
        'thirteen',
        'fourteen',
        'fifteen',
        'sixteen',
        'seventeen',
        'eighteen',
        'nineteen',
    ];

    private const array TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

    private const array SCALES = [1_000_000_000 => 'billion', 1_000_000 => 'million', 1_000 => 'thousand'];

    /**
     * The comparison key of a name.
     *
     * @param string $name The name.
     * @return string Lowercase words separated by one space.
     */
    public static function of(string $name): string
    {
        $rest = mb_strtolower(self::foldCompatible(LlcName::clean($name)));

        for ($found = LlcName::split($rest); null !== $found; $found = LlcName::split($rest)) {
            $rest = $found['base'];
        }

        $rest = str_replace(['’', '‘', '`'], "'", $rest);
        $rest = (string) preg_replace("/'s(?![\p{L}\p{N}])/u", '', $rest);
        $rest = str_replace('&', ' and ', $rest);

        $rest = (string) preg_replace_callback(
            '/[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+/u',
            static fn(array $digits): string => self::spellDigits(str_replace(',', '', $digits[0])),
            $rest,
        );

        $rest = (string) preg_replace('/[^\p{L}\p{N}]+/u', ' ', $rest);
        $ignored = Rules::ignoredWords();

        $words = array_filter(
            explode(' ', $rest),
            static fn(string $word): bool => '' !== $word && !in_array($word, $ignored, true),
        );

        return implode(' ', array_map(self::toSingular(...), $words));
    }

    /**
     * The name in Unicode compatibility form (full-width "ＡＣＭＥ" → "ACME"), when the
     * intl extension is there to do it.
     *
     * @param string $name The name.
     * @return string The name, normalized when possible.
     */
    private static function foldCompatible(string $name): string
    {
        if (!class_exists(\Normalizer::class)) {
            return $name;
        }

        return (string) \Normalizer::normalize($name, \Normalizer::FORM_KC);
    }

    /**
     * A word's singular, by suffix rules only.
     *
     * @param string $word The lowercase word.
     * @return string The singular.
     */
    private static function toSingular(string $word): string
    {
        if (mb_strlen($word) <= 3 || !str_ends_with($word, 's') || 1 === preg_match('/(?:ss|us|is)$/u', $word)) {
            return $word;
        }

        if (str_ends_with($word, 'ies')) {
            return substr($word, 0, -3) . 'y';
        }

        if (1 === preg_match('/(?:ches|shes|sses|xes|zes)$/u', $word)) {
            return substr($word, 0, -2);
        }

        return substr($word, 0, -1);
    }

    /**
     * A number in words, as states read numerals: "21" → "twenty one". Digit runs too long
     * to be a quantity (over twelve digits) are left as digits.
     *
     * @param string $digits The digits.
     * @return string The words or the digits, padded with spaces.
     */
    private static function spellDigits(string $digits): string
    {
        if (strlen($digits) > 12) {
            return ' ' . $digits . ' ';
        }

        return ' ' . self::spellNumber((int) $digits) . ' ';
    }

    /**
     * Spell out a whole number below one trillion.
     *
     * @param int $number The number.
     * @return string The words.
     */
    private static function spellNumber(int $number): string
    {
        if ($number < 20) {
            return self::ONES[$number];
        }

        if ($number < 100) {
            return self::joinWords(self::TENS[intdiv($number, 10)], $number % 10);
        }

        if ($number < 1000) {
            return self::joinWords(self::ONES[intdiv($number, 100)] . ' hundred', $number % 100);
        }

        $scale = array_find_key(self::SCALES, static fn(string $word, int $size): bool => $number >= $size) ?? 1_000;

        return self::joinWords(
            self::spellNumber(intdiv($number, $scale)) . ' ' . self::SCALES[$scale],
            $number % $scale,
        );
    }

    /**
     * A spelled-out head followed by the rest of the number, when there is a rest.
     *
     * @param string $head The words so far.
     * @param int $rest What is left of the number.
     * @return string The words.
     */
    private static function joinWords(string $head, int $rest): string
    {
        return 0 === $rest ? $head : $head . ' ' . self::spellNumber($rest);
    }
}
