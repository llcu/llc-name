/**
 * Builds `dist/` from `js/llc-name.js` with `rules.json` inlined, so pages load one file
 * with no fetch and no bundler:
 *
 * - `dist/llc-name.js`: an ES module.
 * - `dist/llc-name.global.js`: a classic script that sets `window.LlcName`, for pages opened
 *   from disk (`file://`), where browsers refuse to load modules.
 *
 * `node scripts/build.mjs` writes them; `build()` returns them, so the tests can check that
 * the committed files are current.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const RULES_IMPORT = "import rawRules from '../rules.json' with { type: 'json' };";
const EXPORTS = /^export \{ (.+) \};$/m;

/**
 * Both dist files' contents.
 *
 * @return {{module: string, global: string}} The ES module and the classic script.
 */
export function build() {
  const source = readFileSync(new URL('js/llc-name.js', root), 'utf8');
  const rules = JSON.stringify(JSON.parse(readFileSync(new URL('rules.json', root), 'utf8')), null, 2);

  if (!source.includes(RULES_IMPORT) || !EXPORTS.test(source)) {
    throw new Error('js/llc-name.js must import rules.json and end with one export list.');
  }

  const banner = '// Built from js/llc-name.js and rules.json by scripts/build.mjs. Do not edit.\n';
  const module = banner + source.replace(RULES_IMPORT, `const rawRules = ${rules};`);
  const names = module.match(EXPORTS)[1];

  const global = `${banner}(() => {\n${module
    .slice(banner.length)
    .replace(EXPORTS, `globalThis.LlcName = Object.freeze({ ${names} });`)}})();\n`;

  return { module: ascii(module), global: ascii(global) };
}

/**
 * The source with every non-ASCII character escaped, so a page that declares no charset
 * still shows “quotes” as quotes.
 *
 * @param {string} source The source.
 * @return {string} The escaped source.
 */
function ascii(source) {
  return source.replace(/[^\x00-\x7f]/g, (character) => `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { module, global } = build();

  writeFileSync(new URL('dist/llc-name.js', root), module);
  writeFileSync(new URL('dist/llc-name.global.js', root), global);
}
