<?php

declare(strict_types=1);

namespace LLCU\LlcName;

/**
 * Checks a name against the LLC name rules.
 */
final class Validator
{
    /**
     * Check a name.
     *
     * @param string $name The name as typed.
     * @param Context $context Where the designator comes from.
     * @param array<string, mixed> $messages Copy to use instead of the defaults, by code. Entries
     *     that are not strings are ignored, so a stored option can be passed as it is.
     * @return Result Errors block the name; warnings never do.
     */
    public static function check(string $name, Context $context = Context::None, array $messages = []): Result
    {
        /** @var array<string, string> $copy */
        $copy = array_filter($messages, is_string(...));

        return new self($copy)->run(LlcName::clean($name), $context);
    }

    /**
     * @param array<string, string> $messages Copy to use instead of the defaults, by code.
     */
    private function __construct(
        private readonly array $messages,
    ) {}

    /**
     * Check a cleaned name.
     *
     * @param string $name The cleaned name.
     * @param Context $context Where the designator comes from.
     * @return Result The result.
     */
    private function run(string $name, Context $context): Result
    {
        if ('' === $name) {
            return new Result([$this->createIssue('required')], []);
        }

        $errors = [...$this->checkDesignator($name, $context), ...$this->checkLength($name)];

        foreach (self::findWords($name, self::prohibitedPattern()) as $word) {
            $errors[] = $this->createIssue('prohibited_word', ['word' => $word]);
        }

        $warnings = array_map(
            fn(string $word): Issue => $this->createIssue('restricted_word', ['word' => $word]),
            self::findWords($name, self::restrictedPattern()),
        );

        return new Result($errors, $warnings);
    }

    /**
     * An issue, with this check's copy.
     *
     * @param string $code The code.
     * @param array<string, string|int> $values What the message names.
     * @return Issue The issue.
     */
    private function createIssue(string $code, array $values = []): Issue
    {
        return Issue::make($code, $values, $this->messages);
    }

    /**
     * The designator errors for a context.
     *
     * @param string $name The cleaned name.
     * @param Context $context Where the designator comes from.
     * @return list<Issue> The errors.
     */
    private function checkDesignator(string $name, Context $context): array
    {
        $only = LlcName::onlyDesignator($name);

        if (null !== $only) {
            return [$this->createIssue('designator_only', ['designator' => $only->value])];
        }

        $found = LlcName::split($name);

        return match (true) {
            Context::Dropdown === $context && null !== $found => [
                $this->createIssue('designator_in_name', ['designator' => $found['designator']->value]),
            ],
            Context::Typed === $context && null === $found => [$this->createIssue('designator_missing')],
            default => [],
        };
    }

    /**
     * The length errors, counted in characters of the cleaned name.
     *
     * @param string $name The cleaned name.
     * @return list<Issue> The errors.
     */
    private function checkLength(string $name): array
    {
        ['min' => $min, 'max' => $max] = Rules::length();
        $length = mb_strlen($name);

        return match (true) {
            $length < $min => [$this->createIssue('too_short', ['min' => $min])],
            $length > $max => [$this->createIssue('too_long', ['max' => $max])],
            default => [],
        };
    }

    /**
     * Each distinct word a pattern finds, as typed, compared case-insensitively.
     *
     * @param string $name The cleaned name.
     * @param string $pattern The pattern.
     * @return list<string> The words.
     */
    private static function findWords(string $name, string $pattern): array
    {
        preg_match_all($pattern, $name, $found);

        $seen = [];

        foreach ($found[0] as $word) {
            $seen[rtrim(mb_strtolower($word), '.')] ??= $word;
        }

        return array_values($seen);
    }

    /**
     * Corporate words, as whole words with an optional period.
     *
     * @return string The pattern.
     */
    private static function prohibitedPattern(): string
    {
        static $pattern = null;

        return $pattern ??=
            '/'
            . WordPattern::START
            . '(?:'
            . WordPattern::buildAlternation(Rules::prohibitedWords())
            . ')\.?'
            . WordPattern::END
            . '/iu';
    }

    /**
     * Words that need a state agency's approval, singular or plural.
     *
     * @return string The pattern.
     */
    private static function restrictedPattern(): string
    {
        static $pattern = null;

        return $pattern ??=
            '/'
            . WordPattern::START
            . '(?:'
            . WordPattern::buildAlternation(Rules::restrictedWords())
            . ')s?'
            . WordPattern::END
            . '/iu';
    }
}
