// Built from js/llc-name.js and rules.json by scripts/build.mjs. Do not edit.
(() => {
/**
 * LLC name rules for the browser: validation, the designator split, the full name and the
 * comparison key. The rules themselves live in `rules.json`; `scripts/build.mjs` inlines
 * them into `dist/`, which is what pages load.
 *
 * The PHP twin is `src/`. Both run `tests/cases.json`.
 */

const rawRules = {
  "designators": [
    "LLC",
    "L.L.C.",
    "Limited Liability Company",
    "Ltd Liability Co.",
    "Limited Liability Co.",
    "Ltd Liability Company"
  ],
  "designatorSpellings": {
    "L.L.C": "L.L.C.",
    "Ltd. Liability Co.": "Ltd Liability Co.",
    "Ltd. Liability Co": "Ltd Liability Co.",
    "Ltd. Liability Company": "Ltd Liability Company",
    "Ltd Liability Co": "Ltd Liability Co.",
    "Limited Liability Co": "Limited Liability Co."
  },
  "prohibitedWords": [
    "Corporation",
    "Incorporated",
    "Corp",
    "Inc"
  ],
  "restrictedWords": [
    "bank",
    "banking",
    "government",
    "police",
    "insurance"
  ],
  "length": {
    "min": 2,
    "max": 120
  },
  "normalization": {
    "ignoredWords": [
      "a",
      "an",
      "the",
      "and",
      "or"
    ]
  },
  "messages": {
    "required": "Enter your LLC's name.",
    "too_short": "An LLC name needs at least {min} characters.",
    "too_long": "An LLC name can be at most {max} characters.",
    "designator_only": "\u201c{designator}\u201d alone isn't a name. Add your company's name before it.",
    "designator_missing": "End the name with \u201cLLC\u201d, \u201cL.L.C.\u201d or \u201cLimited Liability Company\u201d.",
    "designator_in_name": "Pick \u201c{designator}\u201d from the list instead of typing it in the name.",
    "prohibited_word": "\u201c{word}\u201d can't be in an LLC name. It's only for corporations.",
    "restricted_word": "\u201c{word}\u201d may need approval from a state agency before you can use it."
  }
};

/** The rules, frozen so no page can change them for the others. */
const rules = deepFreeze(rawRules);

/** The designators a dropdown offers, in display order. */
const DESIGNATORS = rules.designators;

/** Contexts: where the designator comes from. */
const CONTEXTS = Object.freeze(['dropdown', 'typed', 'none']);

/** Not preceded by a letter or digit, so "Inc" never matches inside "Zinc". */
const WORD_START = '(?<![\\p{L}\\p{N}])';

/** Not followed by a letter or digit, so "Inc" never matches inside "Incredible". */
const WORD_END = '(?![\\p{L}\\p{N}])';

/** Whitespace, plus the byte order mark, which `\s` covers in JavaScript but not in PHP. */
const SPACE = /[\s\ufeff]+/gu;

/** Every accepted spelling, lowercased, mapped to the designator it means. */
const SPELLINGS = new Map([
  ...rules.designators.map((designator) => [designator.toLowerCase(), designator]),
  ...Object.entries(rules.designatorSpellings).map(([spelling, designator]) => [spelling.toLowerCase(), designator]),
]);

/** A designator at the very end of a name, longest spelling first so "Limited Liability Co." beats "LLC". */
const DESIGNATOR_AT_END = new RegExp(`${WORD_START}(?:${buildAlternation([...SPELLINGS.keys()])})\\.?$`, 'iu');

/** Corporate words, as whole words with an optional period. */
const PROHIBITED = new RegExp(`${WORD_START}(?:${buildAlternation(rules.prohibitedWords)})\\.?${WORD_END}`, 'giu');

/** Words that need a state agency's approval, singular or plural. */
const RESTRICTED = new RegExp(`${WORD_START}(?:${buildAlternation(rules.restrictedWords)})s?${WORD_END}`, 'giu');

const ONES = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
];

const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

const SCALES = [
  [1_000_000_000, 'billion'],
  [1_000_000, 'million'],
  [1_000, 'thousand'],
];

/** How many message elements `attach()` has named, so each id is unique. */
let messageElementCount = 0;

/**
 * Freeze an object and everything in it.
 *
 * @param {object} value The object.
 * @return {object} The same object, frozen.
 */
function deepFreeze(value) {
  for (const child of Object.values(value)) {
    if ('object' === typeof child && null !== child) {
      deepFreeze(child);
    }
  }

  return Object.freeze(value);
}

/**
 * A regex alternation of literal words, longest first so the longest spelling wins.
 *
 * @param {readonly string[]} words The words.
 * @return {string} The alternation, without the surrounding group.
 */
function buildAlternation(words) {
  return words
    .toSorted((a, b) => b.length - a.length)
    .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');
}

/**
 * Throw when a designator context is not one of `CONTEXTS`: a typo in the calling page.
 *
 * @param {string} context The context.
 * @return {void}
 */
function assertContext(context) {
  if (!CONTEXTS.includes(context)) {
    throw new TypeError(`designator must be one of: ${CONTEXTS.join(', ')}.`);
  }
}

/**
 * A name as it will be compared and stored: trimmed, with every run of whitespace one space.
 *
 * @param {unknown} name The name as typed.
 * @return {string} The cleaned name.
 */
function clean(name) {
  return String(name ?? '')
    .replace(SPACE, ' ')
    .trim();
}

/**
 * A cleaned name without the spaces and commas at its end. A loop rather than a regex,
 * which would backtrack quadratically on a long run of commas.
 *
 * @param {string} name The cleaned name.
 * @return {string} The name.
 */
function trimTrailingCommas(name) {
  let end = name.length;

  while (end > 0 && (' ' === name[end - 1] || ',' === name[end - 1])) {
    end--;
  }

  return name.slice(0, end);
}

/**
 * Split a name into what precedes its designator and the designator, or null when it ends
 * in none. What precedes it keeps its punctuation, so "ABC Company, LLC" joins back the
 * same. A name that is only a designator returns null: there is no company left to name.
 *
 * @param {string} name The name.
 * @return {{base: string, designator: string}|null} The two halves, or null.
 */
function split(name) {
  const trimmed = trimTrailingCommas(clean(name));
  const match = DESIGNATOR_AT_END.exec(trimmed);

  if (!match) {
    return null;
  }

  const base = trimmed.slice(0, match.index).trimEnd();

  if ('' === base) {
    return null;
  }

  return { base, designator: findDesignator(match[0]) };
}

/**
 * The designator a matched spelling means, trying it with and without a final period.
 *
 * @param {string} spelling The spelling as typed.
 * @return {string} The designator.
 */
function findDesignator(spelling) {
  const lower = spelling.toLowerCase();

  return SPELLINGS.get(lower) ?? SPELLINGS.get(lower.replace(/\.$/u, ''));
}

/**
 * Whether a name is nothing but a designator ("LLC", "l.l.c").
 *
 * @param {string} name The name.
 * @return {boolean} True when the whole name is a designator.
 */
function isDesignator(name) {
  const match = DESIGNATOR_AT_END.exec(clean(name));

  return null !== match && 0 === match.index;
}

/**
 * An LLC's full name: the name plus the designator picked beside it. Empty when no name has
 * been typed, since a designator on its own is never a name.
 *
 * @param {string} name The name as typed.
 * @param {string} designator The designator picked, or empty.
 * @return {string} The full name.
 */
function fullName(name, designator) {
  const base = clean(name);
  const suffix = clean(designator);

  if ('' === base || '' === suffix) {
    return base;
  }

  return `${base} ${suffix}`;
}

/**
 * Check a name against the LLC name rules.
 *
 * @param {string} name The name as typed.
 * @param {object} [options]
 * @param {'dropdown'|'typed'|'none'} [options.designator='none'] Where the designator comes from:
 *   a dropdown beside the field, typed into the name, or not asked for (a name search).
 * @param {Object<string, string>} [options.messages] Copy to use instead of the defaults, by code.
 * @return {{valid: boolean, errors: object[], warnings: object[]}} Errors block; warnings never do.
 */
function validate(name, { designator = 'none', messages = {} } = {}) {
  assertContext(designator);

  const say = (code, values = {}) => createIssue(code, values, messages);
  const cleaned = clean(name);

  if ('' === cleaned) {
    return { valid: false, errors: [say('required')], warnings: [] };
  }

  const errors = [...checkDesignator(cleaned, designator, say), ...checkLength(cleaned, say)];

  for (const word of findWords(cleaned, PROHIBITED)) {
    errors.push(say('prohibited_word', { word }));
  }

  const warnings = findWords(cleaned, RESTRICTED).map((word) => say('restricted_word', { word }));

  return { valid: 0 === errors.length, errors, warnings };
}

/**
 * The designator errors for a context.
 *
 * @param {string} name The cleaned name.
 * @param {string} context The designator context.
 * @param {Function} say Creates an issue.
 * @return {object[]} The errors.
 */
function checkDesignator(name, context, say) {
  if (isDesignator(name)) {
    return [say('designator_only', { designator: findDesignator(name) })];
  }

  const found = split(name);

  if ('dropdown' === context && found) {
    return [say('designator_in_name', { designator: found.designator })];
  }

  if ('typed' === context && !found) {
    return [say('designator_missing')];
  }

  return [];
}

/**
 * The length errors, counted in characters of the cleaned name.
 *
 * @param {string} name The cleaned name.
 * @param {Function} say Creates an issue.
 * @return {object[]} The errors.
 */
function checkLength(name, say) {
  const { min, max } = rules.length;
  const length = [...name].length;

  if (length < min) {
    return [say('too_short', { min })];
  }

  if (length > max) {
    return [say('too_long', { max })];
  }

  return [];
}

/**
 * Each distinct word a pattern finds, as typed, compared case-insensitively.
 *
 * @param {string} name The cleaned name.
 * @param {RegExp} pattern A global pattern.
 * @return {string[]} The words.
 */
function findWords(name, pattern) {
  const seen = new Map();

  for (const [word] of name.matchAll(pattern)) {
    const key = word.toLowerCase().replace(/\.$/u, '');

    if (!seen.has(key)) {
      seen.set(key, word);
    }
  }

  return [...seen.values()];
}

/**
 * One error or warning: a stable code, the values it names and its message. An override
 * that is not a string is ignored, so bad stored copy falls back to the default.
 *
 * @param {string} code The code.
 * @param {Object<string, string|number>} values The values, e.g. `{ word: 'Inc' }`.
 * @param {Object<string, string>} messages Copy that overrides the defaults.
 * @return {object} The issue.
 */
function createIssue(code, values, messages) {
  const override = messages[code];
  const template = 'string' === typeof override ? override : rules.messages[code];
  const message = template.replace(/\{(\w+)\}/g, (placeholder, key) => String(values[key] ?? placeholder));

  return { code, ...values, message };
}

/**
 * A name reduced to what makes it distinguishable from another, for comparing two names.
 * Two names with the same key are not distinguishable: the designator, singular/plural,
 * possessives, "a", "an", "the", "and", "or", "&", punctuation and numerals vs number words
 * do not count. The plural rule is a heuristic ("Widgets" \u2192 "widget", "Boxes" \u2192 "box").
 *
 * @param {string} name The name.
 * @return {string} The key, lowercase words separated by one space.
 */
function comparisonKey(name) {
  let rest = clean(name).normalize('NFKC').toLowerCase();

  for (let found = split(rest); found; found = split(rest)) {
    rest = found.base;
  }

  const words = rest
    .replace(/[\u2019\u2018`]/gu, "'")
    .replace(/'s(?![\p{L}\p{N}])/gu, '')
    .replace(/&/gu, ' and ')
    .replace(/[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+/gu, (digits) => spellDigits(digits.replaceAll(',', '')))
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .split(' ')
    .filter((word) => '' !== word && !rules.normalization.ignoredWords.includes(word))
    .map(toSingular);

  return words.join(' ');
}

/**
 * A word's singular, by suffix rules only.
 *
 * @param {string} word The lowercase word.
 * @return {string} The singular.
 */
function toSingular(word) {
  if ([...word].length <= 3 || !word.endsWith('s') || /(?:ss|us|is)$/u.test(word)) {
    return word;
  }

  if (word.endsWith('ies')) {
    return `${word.slice(0, -3)}y`;
  }

  if (/(?:ches|shes|sses|xes|zes)$/u.test(word)) {
    return word.slice(0, -2);
  }

  return word.slice(0, -1);
}

/**
 * A number in words, as states read numerals: "21" \u2192 "twenty one". Digit runs too long to
 * be a quantity (over twelve digits) are left as digits.
 *
 * @param {string} digits The digits.
 * @return {string} The words or the digits, padded with spaces.
 */
function spellDigits(digits) {
  if (digits.length > 12) {
    return ` ${digits} `;
  }

  return ` ${spellNumber(Number(digits))} `;
}

/**
 * Spell out a whole number below one trillion.
 *
 * @param {number} number The number.
 * @return {string} The words.
 */
function spellNumber(number) {
  if (number < 20) {
    return ONES[number];
  }

  if (number < 100) {
    return joinWords(TENS[Math.floor(number / 10)], number % 10);
  }

  if (number < 1000) {
    return joinWords(`${ONES[Math.floor(number / 100)]} hundred`, number % 100);
  }

  const [scale, word] = SCALES.find(([size]) => number >= size);

  return joinWords(`${spellNumber(Math.floor(number / scale))} ${word}`, number % scale);
}

/**
 * A spelled-out head followed by the rest of the number, when there is a rest.
 *
 * @param {string} head The words so far.
 * @param {number} rest What is left of the number.
 * @return {string} The words.
 */
function joinWords(head, rest) {
  return 0 === rest ? head : `${head} ${spellNumber(rest)}`;
}

/**
 * Validate an input as the visitor types, for mockups. Messages go in an element after the
 * input, or in `options.container`, made a live region linked with `aria-describedby`.
 * Validation runs when the field loses focus, then on every keystroke once a message is
 * showing.
 *
 * With `designator: 'dropdown'` and a `select`, a designator typed into the name is moved
 * into the select on focusout, as the generators do.
 *
 * @param {HTMLInputElement} input The name field.
 * @param {object} [options]
 * @param {'dropdown'|'typed'|'none'} [options.designator='none'] Where the designator comes from.
 * @param {HTMLSelectElement} [options.select] The designator dropdown.
 * @param {HTMLElement} [options.container] Where messages go; created after the input when absent.
 * @param {Object<string, string>} [options.messages] Copy to use instead of the defaults, by code.
 * @param {Function} [options.onResult] Called with each result.
 * @return {{validate: Function, destroy: Function}} Run validation now; undo everything attach did.
 */
function attach(input, { designator = 'none', select, container, messages, onResult } = {}) {
  assertContext(designator);

  const messagesElement = container ?? createMessagesElement(input);
  const describedBy = input.getAttribute('aria-describedby');
  let isShowing = false;

  linkMessagesElement(input, messagesElement);

  const run = () => {
    if ('dropdown' === designator && select) {
      moveDesignatorToSelect(input, select);
    }

    const result = validate(input.value, { designator, messages });

    isShowing = showResult(input, messagesElement, result);
    onResult?.(result);

    return result;
  };

  const onInput = () => {
    if (isShowing) {
      run();
    }
  };

  input.addEventListener('focusout', run);
  input.addEventListener('input', onInput);

  return {
    validate: run,
    destroy() {
      input.removeEventListener('focusout', run);
      input.removeEventListener('input', onInput);
      input.removeAttribute('aria-invalid');
      messagesElement.replaceChildren();
      restoreAttribute(input, 'aria-describedby', describedBy);

      if (!container) {
        messagesElement.remove();
      }
    },
  };
}

/**
 * Put an attribute back to what it was, removing it when it was absent.
 *
 * @param {HTMLElement} element The element.
 * @param {string} name The attribute.
 * @param {string|null} value Its earlier value, null when it was absent.
 * @return {void}
 */
function restoreAttribute(element, name, value) {
  if (null === value) {
    element.removeAttribute(name);

    return;
  }

  element.setAttribute(name, value);
}

/**
 * Move a designator typed at the end of the name into the select, when it offers it. The
 * name keeps what preceded it, comma included, so "ABC Company, LLC" joins back the same.
 *
 * @param {HTMLInputElement} input The name field.
 * @param {HTMLSelectElement} select The designator dropdown.
 * @return {void}
 */
function moveDesignatorToSelect(input, select) {
  const found = split(input.value);

  if (!found) {
    return;
  }

  const wanted = found.designator.toLowerCase();

  const option = [...select.options].find(({ value, text }) =>
    [value, text].some((label) => label.trim().toLowerCase() === wanted),
  );

  if (!option) {
    return;
  }

  input.value = found.base;
  select.value = option.value;
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

/**
 * An element for the messages, placed right after the input.
 *
 * @param {HTMLInputElement} input The name field.
 * @return {HTMLElement} The element.
 */
function createMessagesElement(input) {
  const messagesElement = document.createElement('div');

  messagesElement.className = 'llc-name-messages';
  input.after(messagesElement);

  return messagesElement;
}

/**
 * Make the messages element a polite live region and name it in the input's
 * `aria-describedby`, so screen readers read the messages with the field.
 *
 * @param {HTMLInputElement} input The name field.
 * @param {HTMLElement} messagesElement The messages element.
 * @return {void}
 */
function linkMessagesElement(input, messagesElement) {
  messagesElement.id ||= `${input.id || `llc-name-${++messageElementCount}`}-messages`;
  messagesElement.setAttribute('aria-live', 'polite');

  const ids = (input.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean);

  if (ids.includes(messagesElement.id)) {
    return;
  }

  input.setAttribute('aria-describedby', [...ids, messagesElement.id].join(' '));
}

/**
 * Show a result's messages, errors first.
 *
 * @param {HTMLInputElement} input The name field.
 * @param {HTMLElement} messagesElement The messages element.
 * @param {{valid: boolean, errors: object[], warnings: object[]}} result The result.
 * @return {boolean} Whether any message is showing.
 */
function showResult(input, messagesElement, result) {
  const lines = [
    ...result.errors.map(({ message }) => createLine(message, 'llc-name-error')),
    ...result.warnings.map(({ message }) => createLine(message, 'llc-name-warning')),
  ];

  messagesElement.replaceChildren(...lines);
  input.setAttribute('aria-invalid', String(!result.valid));

  return lines.length > 0;
}

/**
 * One message line.
 *
 * @param {string} message The text.
 * @param {string} className Its class.
 * @return {HTMLParagraphElement} The line.
 */
function createLine(message, className) {
  const paragraph = document.createElement('p');

  paragraph.className = className;
  paragraph.textContent = message;

  return paragraph;
}

globalThis.LlcName = Object.freeze({ attach, comparisonKey, DESIGNATORS, fullName, isDesignator, rules, split, validate });
})();
