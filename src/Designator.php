<?php

declare(strict_types=1);

namespace LLCU\LlcName;

/**
 * The designators an LLC's name may end in. Each value is the exact string printed after
 * the name, and the declaration order is the order a dropdown offers them. A test keeps
 * this list equal to `designators` in `rules.json`.
 */
enum Designator: string
{
    case LLC = 'LLC';
    case LLC_DOTTED = 'L.L.C.';
    case LIMITED_LIABILITY_COMPANY = 'Limited Liability Company';
    case LTD_LIABILITY_CO = 'Ltd Liability Co.';
    case LIMITED_LIABILITY_CO = 'Limited Liability Co.';
    case LTD_LIABILITY_COMPANY = 'Ltd Liability Company';

    /**
     * Every designator, in dropdown order.
     *
     * @return list<string> The values.
     */
    public static function values(): array
    {
        return array_map(static fn(self $designator): string => $designator->value, self::cases());
    }

    /**
     * The designator a spelling means ("l.l.c", "LLC.", "Ltd. Liability Co"), or null when
     * it is not one.
     *
     * @param string $spelling The spelling as typed.
     * @return self|null The designator.
     */
    public static function fromSpelling(string $spelling): ?self
    {
        $spellings = self::spellings();
        $lower = mb_strtolower($spelling);

        return self::tryFrom($spellings[$lower] ?? $spellings[rtrim($lower, '.')] ?? '');
    }

    /**
     * A pattern for a designator at the very end of a name, not preceded by a letter or
     * digit, with an optional final period.
     *
     * @return string The pattern.
     */
    public static function atEndPattern(): string
    {
        static $pattern = null;

        return $pattern ??=
            '/'
            . WordPattern::START
            . '(?:'
            . WordPattern::buildAlternation(array_keys(self::spellings()))
            . ')\.?$/iu';
    }

    /**
     * Every accepted spelling, lowercased, mapped to the designator it means.
     *
     * @return array<string, string> The spellings.
     */
    private static function spellings(): array
    {
        /** @var array<string, string>|null $cached */
        static $cached = null;

        if (null !== $cached) {
            return $cached;
        }

        $spellings = [];

        foreach (self::values() as $designator) {
            $spellings[mb_strtolower($designator)] = $designator;
        }

        foreach (Rules::designatorSpellings() as $spelling => $designator) {
            $spellings[mb_strtolower($spelling)] = $designator;
        }

        return $cached = $spellings;
    }
}
