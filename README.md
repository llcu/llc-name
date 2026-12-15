# LLCU - LLC Name

LLC University's LLC name rules for PHP and JavaScript, from one set of rules. It is an API: it returns data and renders nothing, so your page shows the results in its own markup.

- **Errors**: the corporate words (Corporation, Incorporated, Corp, Inc), a missing or doubled designator, a designator alone, length (2–120 characters).
- **Warnings**: words that need a state agency's approval (bank, banking, government, police, insurance). They never block.
- **Comparison key**: what is left of a name once the designator, plurals, possessives, "a/an/the", "and/or/&", punctuation and numerals vs number words are set aside.

Source: [How to name your LLC](https://www.llcuniversity.com/llc-name/). The rules live in [`rules.json`](rules.json); PHP reads it and the browser build inlines it.

The package checks the rules above. It can't tell whether a name is available, deceptively similar to another, trademarked, or restricted by a particular state; show that as copy on your page.

## JavaScript

```bash
npm install @llcu/llc-name
```

```js
import { validate, split, comparisonKey } from '@llcu/llc-name';

const result = validate('Acme Bank Inc', { designator: 'dropdown' });
result.valid;    // false
result.errors;   // [{ code: 'prohibited_word', word: 'Inc', message: ... }]
result.warnings; // [{ code: 'restricted_word', word: 'Bank', message: ... }]

split('ABC Company, LLC');              // { base: 'ABC Company,', designator: 'LLC' }
comparisonKey('The Acme Widgets, LLC'); // 'acme widget'
```

Without a bundler, pick by how the page is opened:

- **From disk** (`file://`): browsers refuse ES modules there, so load the classic script. It defines `window.LlcName`.

  ```html
  <script src="node_modules/@llcu/llc-name/dist/llc-name.global.js"></script>
  ```

- **Served** (a dev server, `npx serve`): import the module by path.

  ```js
  import { validate } from './node_modules/@llcu/llc-name/dist/llc-name.js';
  ```

Both files hold the same API. [`examples/index.html`](examples/index.html) opens straight from disk.

## PHP 8.4+

```bash
composer require llcu/llc-name
```

```php
use LLCU\LlcName\ComparisonKey;
use LLCU\LlcName\Context;
use LLCU\LlcName\Designator;
use LLCU\LlcName\LlcName;
use LLCU\LlcName\Validator;

$result = Validator::check( 'Acme Bank Inc', Context::Dropdown );
$result->isValid();   // false
$result->errors;      // [Issue( code: 'prohibited_word', values: [ 'word' => 'Inc' ], message: ... )]
$result->warnings;    // [Issue( code: 'restricted_word', values: [ 'word' => 'Bank' ], ... )]
json_encode( $result ); // same shape as the browser's validate()

LlcName::fullName( 'Acme Widgets', 'LLC' );    // 'Acme Widgets LLC'
LlcName::split( 'ABC Company, LLC' );          // [ 'base' => 'ABC Company,', 'designator' => Designator::LLC ]
Designator::values();                          // the six designators, in dropdown order
ComparisonKey::of( 'The Acme Widgets, LLC' );  // 'acme widget'
```

`ComparisonKey::of()` folds full-width and other compatibility characters only when the `intl` extension is installed; the browser build always does.

A PHP project that also validates in the browser can load the browser build from Composer's copy, `vendor/llcu/llc-name/dist/llc-name.global.js`, so one `composer.lock` pins the rules for both.

In WordPress, each plugin ships its own `vendor/`, and WordPress loads whichever copy autoloads first. Within 1.x, releases only add: no renamed class, method, code or option.

## The context

The context says where the designator comes from, and decides the designator rules:

| JavaScript | PHP | Use when | Rule |
|---|---|---|---|
| `'dropdown'` | `Context::Dropdown` | A select beside the name field | The name must not end in a designator |
| `'typed'` | `Context::Typed` | One field for the whole name | The name must end in one |
| `'none'` (default) | `Context::None` (default) | A name search | Either is fine |

## Errors and warnings

Errors block a name; warnings never do. Each one has a `code`, a `message`, and the values its message names (`word`, `designator`, `min`, `max`). Show `message`, or your own copy keyed by `code`: pass it as `messages` in JavaScript or as the third argument of `Validator::check()` in PHP. Placeholders: `{word}`, `{designator}`, `{min}`, `{max}`.

| Code | Kind | When |
|---|---|---|
| `required` | error | Empty name |
| `too_short` / `too_long` | error | Under 2 or over 120 characters |
| `designator_only` | error | The name is only "LLC" or similar |
| `designator_in_name` | error | Dropdown context: the name ends in a designator |
| `designator_missing` | error | Typed context: the name ends in none |
| `prohibited_word` | error | Corporation, Incorporated, Corp, Inc |
| `restricted_word` | warning | bank, banking, government, police, insurance |

## The same API in both languages

| PHP | JavaScript | Returns |
|---|---|---|
| `Validator::check( $name, $context, $messages )` | `validate(name, { designator, messages })` | The result: valid, errors, warnings |
| `LlcName::split( $name )` | `split(name)` | The name and the designator at its end, or `null` when there is none. PHP gives a `Designator`, JavaScript a string |
| `LlcName::fullName( $name, $designator )` | `fullName(name, designator)` | "Acme LLC"; just the name when either is empty |
| `LlcName::onlyDesignator( $name )` | `isDesignator(name)` | Whether the name is only a designator. PHP gives the `?Designator` |
| `ComparisonKey::of( $name )` | `comparisonKey(name)` | The comparison key: names with equal keys are not distinguishable to a state |
| `Designator::values()` | `DESIGNATORS` | The six designators, in dropdown order |
| | `rules` | The raw rules, read-only |

## A name field

Validate when the field loses focus, then on every keystroke once a message is showing, so nobody is scolded mid-word. Render `errors` and `warnings` in an `aria-live="polite"` element named in the input's `aria-describedby`, and set `aria-invalid` from `result.valid`.

With a designator dropdown beside the field, fill it from `DESIGNATORS`, and on focusout move a designator typed into the name ("Acme, LLC") into the dropdown before validating:

```js
const found = LlcName.split(input.value);

if (found) {
  input.value = found.base;    // "Acme," keeps its comma, so the full name reads "Acme, LLC"
  select.value = found.designator;
}

const result = LlcName.validate(input.value, { designator: 'dropdown' });
```

## Coding agents

To keep a coding agent from writing name rules of its own, point it at this README from your project's `AGENTS.md` or `CLAUDE.md`:

```markdown
LLC name fields: read `node_modules/@llcu/llc-name/README.md` (or `vendor/llcu/llc-name/README.md`) and use the package; it owns every name rule.
```

## Development

```bash
composer install
npm run build    # js/llc-name.js + rules.json → dist/
npm test         # tests/cases.json against both dist files, and dist is current
composer test    # the same cases against PHP
mago lint && mago analyze
```

`dist/` is committed, since Composer installs from the git tag and runs no build. A rule change: edit `rules.json`, add its cases to `tests/cases.json`, build, run both suites.

## License

[MIT](LICENSE)
