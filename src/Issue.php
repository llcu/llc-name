<?php

declare(strict_types=1);

namespace LLCU\LlcName;

use JsonSerializable;

/**
 * One error or warning: a stable code to show your own copy by, the word or designator it
 * names, and a default English message.
 */
final readonly class Issue implements JsonSerializable
{
    /**
     * @param string $code The code, e.g. `prohibited_word`.
     * @param string $message The message.
     * @param array<string, string|int> $values What the message names, e.g. `['word' => 'Inc']`.
     */
    public function __construct(
        public string $code,
        public string $message,
        public array $values = [],
    ) {}

    /**
     * Build an issue, filling the message's `{placeholders}` from its values.
     *
     * @param string $code The code.
     * @param array<string, string|int> $values What the message names.
     * @param array<string, string> $messages Copy that overrides the defaults, by code.
     * @return self The issue.
     */
    public static function make(string $code, array $values, array $messages): self
    {
        $template = $messages[$code] ?? Rules::messages()[$code];

        $message = (string) preg_replace_callback(
            '/\{(\w+)\}/',
            static fn(array $placeholder): string => (string) ($values[$placeholder[1]] ?? $placeholder[0]),
            $template,
        );

        return new self($code, $message, $values);
    }

    /**
     * The issue in the same shape as the browser build returns it.
     *
     * @return array<string, string|int> The code, its values and the message.
     */
    public function jsonSerialize(): array
    {
        return ['code' => $this->code, ...$this->values, 'message' => $this->message];
    }
}
