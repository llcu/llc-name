<?php

declare(strict_types=1);

use LLCU\LlcName\ComparisonKey;
use LLCU\LlcName\Context;
use LLCU\LlcName\Designator;
use LLCU\LlcName\Issue;
use LLCU\LlcName\LlcName;
use LLCU\LlcName\Rules;
use LLCU\LlcName\Validator;

/**
 * One section of tests/cases.json, the fixtures the browser build runs too.
 *
 * @param string $section E.g. `validate`.
 * @return list<array<string, mixed>> The cases.
 */
function cases(string $section): array
{
    $cases = json_decode((string) file_get_contents(__DIR__ . '/../cases.json'), true, 512, JSON_THROW_ON_ERROR);

    return $cases[$section];
}

/**
 * An issue as the fixtures write it: the code, then the word or designator it names.
 *
 * @param Issue $issue The issue.
 * @return string E.g. `prohibited_word:Inc`.
 */
function label(Issue $issue): string
{
    return implode(':', array_filter([$issue->code, $issue->values['word'] ?? $issue->values['designator'] ?? null]));
}

test('validates', function (string $name, string $context, array $errors, array $warnings) {
    $result = Validator::check($name, Context::from($context));

    expect(array_map(label(...), $result->errors))
        ->toBe($errors)
        ->and(array_map(label(...), $result->warnings))
        ->toBe($warnings)
        ->and($result->isValid())
        ->toBe([] === $errors);
})->with(array_map(array_values(...), cases('validate')));

test('writes the message', function (array $case) {
    $messages = isset($case['override']) ? [$case['code'] => $case['override']] : [];
    $result = Validator::check($case['name'], Context::from($case['context']), $messages);
    $issue = array_find($result->errors, static fn(Issue $error): bool => $case['code'] === $error->code);

    expect($issue?->message)->toBe($case['message']);
})->with(array_map(static fn(array $case): array => [$case], cases('messages')));

test('splits off the designator', function (string $name, ?array $expected) {
    $found = LlcName::split($name);
    $actual = null === $found ? null : ['base' => $found['base'], 'designator' => $found['designator']->value];

    expect($actual)->toBe($expected);
})->with(array_map(array_values(...), cases('split')));

test('joins the full name', function (string $name, string $designator, string $expected) {
    expect(LlcName::fullName($name, $designator))->toBe($expected);
})->with(array_map(array_values(...), cases('fullName')));

test('builds the comparison key', function (string $name, string $expected) {
    expect(ComparisonKey::of($name))->toBe($expected);
})->with(array_map(array_values(...), cases('comparisonKey')));

test('lists the designators in rules.json order', function () {
    expect(Designator::values())->toBe(Rules::designators())->and(Designator::values())->toBe(cases('designators'));
});

test('serializes like the browser build', function () {
    $json = json_decode((string) json_encode(Validator::check('Acme Bank Inc', Context::Dropdown)), true);

    expect($json)->toBe([
        'valid' => false,
        'errors' => [
            [
                'code' => 'prohibited_word',
                'word' => 'Inc',
                'message' => '“Inc” can\'t be in an LLC name. It\'s only for corporations.',
            ],
        ],
        'warnings' => [
            [
                'code' => 'restricted_word',
                'word' => 'Bank',
                'message' => '“Bank” may need approval from a state agency before you can use it.',
            ],
        ],
    ]);
});
