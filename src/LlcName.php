<?php

declare(strict_types=1);

namespace LLCU\LlcName;

/**
 * An LLC's name and its designator: cleaning, joining and splitting them.
 */
final class LlcName
{
    /**
     * A name as it will be compared and stored: trimmed, every run of whitespace one space.
     * The byte order mark counts as whitespace, as it does in JavaScript.
     *
     * @param string $name The name as typed.
     * @return string The cleaned name.
     */
    public static function clean(string $name): string
    {
        return trim((string) preg_replace('/[\s\x{FEFF}]+/u', ' ', $name));
    }

    /**
     * An LLC's full name: the name plus the designator picked beside it. Empty when no
     * name has been typed, since a designator on its own is never a name.
     *
     * @param string $name The name as typed.
     * @param string $designator The designator picked, or empty.
     * @return string The full name.
     */
    public static function fullName(string $name, string $designator): string
    {
        $base = self::clean($name);
        $suffix = self::clean($designator);

        if ('' === $base || '' === $suffix) {
            return $base;
        }

        return $base . ' ' . $suffix;
    }

    /**
     * Split a name into what precedes its designator and the designator, or null when it
     * ends in none. What precedes it keeps its punctuation, so "ABC Company, LLC" joins back
     * the same. A name that is only a designator returns null: there is no company left.
     *
     * @param string $name The name.
     * @return array{base: string, designator: Designator}|null The two halves, or null.
     */
    public static function split(string $name): ?array
    {
        $trimmed = rtrim(self::clean($name), ' ,');

        if (1 !== preg_match(Designator::atEndPattern(), $trimmed, $match, PREG_OFFSET_CAPTURE)) {
            return null;
        }

        $base = rtrim(substr($trimmed, 0, (int) $match[0][1]));
        $designator = Designator::fromSpelling($match[0][0]);

        if ('' === $base || null === $designator) {
            return null;
        }

        return ['base' => $base, 'designator' => $designator];
    }

    /**
     * The designator a name consists of ("LLC", "l.l.c"), or null when it is more than that.
     *
     * @param string $name The name.
     * @return Designator|null The designator.
     */
    public static function onlyDesignator(string $name): ?Designator
    {
        $cleaned = self::clean($name);

        if (1 !== preg_match(Designator::atEndPattern(), $cleaned, $match, PREG_OFFSET_CAPTURE)) {
            return null;
        }

        return 0 === (int) $match[0][1] ? Designator::fromSpelling($match[0][0]) : null;
    }
}
