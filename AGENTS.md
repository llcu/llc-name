# llc-name

LLC name rules for PHP (`src/`) and JavaScript (`js/llc-name.js`), from one `rules.json`. The usage docs live in `README.md`, which ships in both packages.

## Rules

- `rules.json` is the single source of truth for every name rule. A rule change edits it and adds its cases to `tests/cases.json`; the PHP and the JS code read the rules and hold none of their own.
- PHP and JS stay in parity: the same API, the same codes, the same results for every case in `tests/cases.json`. A change to one language is made in the other in the same commit, and the README's "The same API in both languages" table follows it.
- `dist/` is built from `js/llc-name.js` and `rules.json`, and committed: Composer installs from the git tag and runs no build, and PHP projects load the browser build from Composer's copy. Rebuild it with every change to either file; `npm test` fails while it is out of date.
- Within 1.x, changes only add: no renamed or removed class, method, export, code or option. WordPress loads whichever plugin's copy of the package autoloads first, so an older copy must keep working beside newer callers.

## Done

A change is done when `npm run build && npm test && composer test && mago lint && mago analyze` passes.

## Versions

Releases are git tags `X.Y.Z`, with no `v`. The tag sets the Composer version, so `composer.json` has no `version`; `package.json` carries it, and the release workflow checks the two match.
