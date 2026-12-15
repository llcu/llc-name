# LLCU - LLC Name

LLC University's LLC name rules in one place, for PHP plugins and for JavaScript (plain-HTML mockups, React and Vue apps). It is an API: it returns data and renders nothing, so each project shows the results in its own UI.

- **Errors**: the corporate words (Corporation, Incorporated, Corp, Inc), a missing or doubled designator, a designator alone, length (2–120 characters).
- **Warnings**: words that need a state agency's approval (bank, banking, government, police, insurance). They never block.
- **Comparison key**: what is left of a name once the designator, plurals, possessives, "a/an/the", "and/or/&", punctuation and numerals vs number words are set aside.

Source: [How to name your LLC](https://www.llcuniversity.com/llc-name/). The rules live in [`rules.json`](rules.json); PHP reads it and the browser build inlines it.

## In a mockup or a React or Vue app (JavaScript)

```bash
npm install @llcu/llc-name
```

Add this line to the mockup's `CLAUDE.md`, so Claude Code uses the package instead of writing the rules again:

```markdown
LLC name fields: read `node_modules/@llcu/llc-name/AGENTS.md` and use the package; it owns every name rule.
```

[`AGENTS.md`](AGENTS.md) has the API. [`examples/index.html`](examples/index.html) opens straight from disk.

## In a plugin (PHP 8.4+)

```bash
composer require llcu/llc-name
```

A WordPress page that also needs the browser build can load `vendor/llcu/llc-name/dist/llc-name.global.js`, so one `composer.lock` pins the rules for PHP and JavaScript.

```php
use LLCU\LlcName\ComparisonKey;
use LLCU\LlcName\Context;
use LLCU\LlcName\Designator;
use LLCU\LlcName\LlcName;
use LLCU\LlcName\Validator;

$result = Validator::check( 'Acme Bank Inc', Context::Dropdown, $copy_from_settings );
$result->isValid();   // false
$result->errors;      // [Issue( code: 'prohibited_word', values: [ 'word' => 'Inc' ], message: ... )]
$result->warnings;    // [Issue( code: 'restricted_word', values: [ 'word' => 'Bank' ], ... )]
wp_json_encode( $result ); // same shape as the browser's validate()

LlcName::fullName( 'Acme Widgets', 'LLC' ); // 'Acme Widgets LLC'
LlcName::split( 'ABC Company, LLC' );     // [ 'base' => 'ABC Company,', 'designator' => Designator::LLC ]
Designator::values();                     // the six designators, in dropdown order
ComparisonKey::of( 'The Acme Widgets, LLC' ); // 'acme widget'
```

Each plugin ships its own `vendor/`, and WordPress loads whichever copy autoloads first. Within 1.x, releases only add: no renamed class, method, code or option.

`ComparisonKey::of()` folds full-width and other compatibility characters only when the `intl` extension is installed; the browser build always does.

The same API in both languages:

| PHP | JavaScript |
|---|---|
| `Validator::check( $name, Context::Dropdown, $copy )` | `validate(name, { designator: 'dropdown', messages })` |
| `LlcName::split( $name )` (designator is a `Designator`) | `split(name)` (designator is a string) |
| `LlcName::fullName( $name, $designator )` | `fullName(name, designator)` |
| `LlcName::onlyDesignator( $name )` (`?Designator`) | `isDesignator(name)` (boolean) |
| `ComparisonKey::of( $name )` | `comparisonKey(name)` |
| `Designator::values()` | `DESIGNATORS` |

## Working on it

```bash
composer install
npm run build    # js/llc-name.js + rules.json → dist/
npm test         # tests/cases.json against both dist files, and dist is current
composer test    # the same cases against PHP
mago lint && mago analyze
```

`dist/` is committed, since Composer installs from the git tag and runs no build. A rule change: edit `rules.json`, add its cases to `tests/cases.json`, build, run both suites.

A release: bump `version` in `package.json`, commit, then tag `X.Y.Z` (no `v`, as in us-states) and push the tag. Packagist reads the tag through its webhook; [`release.yml`](.github/workflows/release.yml) runs both suites and stages the version on npm. Approve it with 2FA under **Staged Packages** on npmjs.com (or `npm stage approve <id>`); until then Packagist has the new version and npm doesn't. The tag sets the Composer version, so `composer.json` has none.
