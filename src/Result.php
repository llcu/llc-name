<?php

declare(strict_types=1);

namespace LLCU\LlcName;

use JsonSerializable;

/**
 * What a name check found. Errors block the name; warnings never do.
 */
final readonly class Result implements JsonSerializable
{
    /**
     * @param list<Issue> $errors The errors.
     * @param list<Issue> $warnings The warnings.
     */
    public function __construct(
        public array $errors,
        public array $warnings,
    ) {}

    /**
     * Whether the name can be used.
     *
     * @return bool True when there are no errors.
     */
    public function isValid(): bool
    {
        return [] === $this->errors;
    }

    /**
     * The result in the same shape as the browser build returns it.
     *
     * @return array{valid: bool, errors: list<Issue>, warnings: list<Issue>} The result.
     */
    public function jsonSerialize(): array
    {
        return ['valid' => $this->isValid(), 'errors' => $this->errors, 'warnings' => $this->warnings];
    }
}
