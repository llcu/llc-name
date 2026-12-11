<?php

declare(strict_types=1);

namespace LLCU\LlcName;

/**
 * The rules in `rules.json`, read once per request. The same file is inlined into the
 * browser build, so PHP and JavaScript share one list of words and messages.
 */
final class Rules
{
    /**
     * The decoded rules, once read.
     *
     * @var array{
     *     designators: list<string>,
     *     designatorSpellings: array<string, string>,
     *     prohibitedWords: list<string>,
     *     restrictedWords: list<string>,
     *     length: array{min: int, max: int},
     *     normalization: array{ignoredWords: list<string>},
     *     messages: array<string, string>,
     * }|null
     */
    private static ?array $rules = null;

    /**
     * The designators, in dropdown order.
     *
     * @return list<string> The designators.
     */
    public static function designators(): array
    {
        return self::all()['designators'];
    }

    /**
     * Other accepted spellings, mapped to the designator they mean.
     *
     * @return array<string, string> The spellings.
     */
    public static function designatorSpellings(): array
    {
        return self::all()['designatorSpellings'];
    }

    /**
     * Words only corporations may use.
     *
     * @return list<string> The words.
     */
    public static function prohibitedWords(): array
    {
        return self::all()['prohibitedWords'];
    }

    /**
     * Words that need a state agency's approval.
     *
     * @return list<string> The words.
     */
    public static function restrictedWords(): array
    {
        return self::all()['restrictedWords'];
    }

    /**
     * The shortest and longest name allowed, in characters.
     *
     * @return array{min: int, max: int} The limits.
     */
    public static function length(): array
    {
        return self::all()['length'];
    }

    /**
     * Words that do not make one name distinguishable from another.
     *
     * @return list<string> The words.
     */
    public static function ignoredWords(): array
    {
        return self::all()['normalization']['ignoredWords'];
    }

    /**
     * The default message of each code.
     *
     * @return array<string, string> The messages.
     */
    public static function messages(): array
    {
        return self::all()['messages'];
    }

    /**
     * Every rule.
     *
     * @return array{
     *     designators: list<string>,
     *     designatorSpellings: array<string, string>,
     *     prohibitedWords: list<string>,
     *     restrictedWords: list<string>,
     *     length: array{min: int, max: int},
     *     normalization: array{ignoredWords: list<string>},
     *     messages: array<string, string>,
     * } The rules.
     */
    private static function all(): array
    {
        if (null === self::$rules) {
            /** @var array{designators: list<string>, designatorSpellings: array<string, string>, prohibitedWords: list<string>, restrictedWords: list<string>, length: array{min: int, max: int}, normalization: array{ignoredWords: list<string>}, messages: array<string, string>} $rules */
            $rules = json_decode(
                (string) file_get_contents(__DIR__ . '/../rules.json'),
                true,
                512,
                JSON_THROW_ON_ERROR,
            );

            self::$rules = $rules;
        }

        return self::$rules;
    }
}
