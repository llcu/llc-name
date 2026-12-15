# llc-name

LLC University's LLC name rules: prohibited words, restricted words, designators, length, and the comparison key. Use this package whenever a page takes or shows an LLC name, and write no name rules of your own: they live in `rules.json` and the copy here is the one PHP and every other page use.

The package is an API: it returns data and renders nothing. The page owns its markup, styles and wording.

## Load it

Pick by how the page is opened:

- **Opened from disk** (`file://`, the usual mockup): browsers refuse ES modules there, so load the classic script. It defines `window.LlcName`.

  ```html
  <script src="node_modules/@llcu/llc-name/dist/llc-name.global.js"></script>
  ```

- **Served** (a dev server, `npx serve`): import the module by path. In a bundled app (React, Vue, Vite), import the package: `import { validate } from '@llcu/llc-name';`.

  ```js
  import { validate, split } from './node_modules/@llcu/llc-name/dist/llc-name.js';
  ```

Both files hold the same API. Never edit or copy them; `npm update @llcu/llc-name` (or `composer update llcu/llc-name`) updates them.

## Wire a name field

The pattern the generators use: validate when the field loses focus, then on every keystroke once a message is showing, so nobody is scolded mid-word. Render `errors` and `warnings` in the page's own markup, in an `aria-live="polite"` element named in the input's `aria-describedby`, and set `aria-invalid` from `result.valid`.

With a designator dropdown beside the field, fill it from `DESIGNATORS` (the six options, in the live site's order), and on focusout move a designator typed into the name ("Acme, LLC") into the dropdown before validating:

```js
const found = LlcName.split(input.value);

if (found) {
  input.value = found.base;    // "Acme," keeps its comma, so the full name reads "Acme, LLC"
  select.value = found.designator;
}

const result = LlcName.validate(input.value, { designator: 'dropdown' });
```

## The context

`designator` says where the designator comes from, and decides the designator rules:

| Context | Use when | Rule |
|---|---|---|
| `'dropdown'` | A select beside the name field | The name must not end in a designator |
| `'typed'` | One field for the whole name | The name must end in one |
| `'none'` (default) | A name search | Either is fine |

## API

| Export | Returns |
|---|---|
| `validate(name, { designator, messages })` | `{ valid, errors, warnings }`. Errors block; warnings never do |
| `split(name)` | `{ base, designator }` for "Acme, LLC" → `{ base: 'Acme,', designator: 'LLC' }`, or `null` |
| `fullName(name, designator)` | "Acme LLC"; just the name when either is empty |
| `comparisonKey(name)` | Comparison key: two names with equal keys are not distinguishable to a state ("The Acme Widgets, LLC" and "Acme Widget" → `acme widget`) |
| `isDesignator(name)` | Whether the name is only a designator |
| `DESIGNATORS` | The six designators, in dropdown order |
| `rules` | The raw rules, read-only |

Each error or warning is `{ code, message, word?, designator?, min?, max? }`. Show `message`, or your own copy keyed by `code` through `messages` (placeholders: `{word}`, `{designator}`, `{min}`, `{max}`):

| Code | Kind | When |
|---|---|---|
| `required` | error | Empty name |
| `too_short` / `too_long` | error | Under 2 or over 120 characters |
| `designator_only` | error | The name is only "LLC" or similar |
| `designator_in_name` | error | `'dropdown'`: name ends in a designator |
| `designator_missing` | error | `'typed'`: name ends in none |
| `prohibited_word` | error | Corporation, Incorporated, Corp, Inc |
| `restricted_word` | warning | bank, banking, government, police, insurance |

What the package cannot check (show it as copy, not as a rule): whether the name is available, deceptively similar, trademarked, or restricted by a particular state.

## Changing a rule

Edit `rules.json`, add a case to `tests/cases.json`, then `npm run build && npm test && composer test`. A rule change goes in this repo, never in a page.
