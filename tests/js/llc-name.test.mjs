/**
 * Runs tests/cases.json against both dist files, and checks that dist is built from the
 * current source and rules.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import vm from 'node:vm';
import { build } from '../../scripts/build.mjs';
import * as moduleBuild from '../../dist/llc-name.js';

const cases = JSON.parse(readFileSync(new URL('../cases.json', import.meta.url), 'utf8'));
const globalSource = readFileSync(new URL('../../dist/llc-name.global.js', import.meta.url), 'utf8');
const context = vm.createContext({});

vm.runInContext(globalSource, context);

/**
 * An issue as the fixtures write it: the code, then the word or designator it names.
 *
 * @param {object} issue The issue.
 * @return {string} E.g. `prohibited_word:Inc`.
 */
const label = ({ code, word, designator }) => [code, word ?? designator].filter(Boolean).join(':');

/**
 * A value copied into this realm, since the global build's arrays and objects come from the
 * vm context and strict deep equality compares prototypes.
 *
 * @param {unknown} value The value.
 * @return {unknown} The copy.
 */
const plain = (value) => JSON.parse(JSON.stringify(value) ?? 'null');

describe('dist', () => {
  test('is built from the current source and rules', () => {
    const { module, global } = build();

    assert.equal(readFileSync(new URL('../../dist/llc-name.js', import.meta.url), 'utf8'), module);
    assert.equal(globalSource, global);
  });
});

for (const [buildName, api] of [
  ['module', moduleBuild],
  ['global', context.LlcName],
]) {
  describe(`${buildName} build`, () => {
    for (const { name, context: designator, errors, warnings } of cases.validate) {
      test(`validate(${JSON.stringify(name)}, ${designator})`, () => {
        const result = plain(api.validate(name, { designator }));

        assert.deepEqual(result.errors.map(label), errors);
        assert.deepEqual(result.warnings.map(label), warnings);
        assert.equal(result.valid, 0 === errors.length);
      });
    }

    for (const { name, context: designator, code, override, message } of cases.messages) {
      test(`message for ${code} on ${JSON.stringify(name)}`, () => {
        const messages = override ? { [code]: override } : {};
        const issue = api.validate(name, { designator, messages }).errors.find((error) => code === error.code);

        assert.equal(issue.message, message);
      });
    }

    for (const { name, expected } of cases.split) {
      test(`split(${JSON.stringify(name)})`, () => {
        assert.deepEqual(plain(api.split(name)), expected);
      });
    }

    for (const { name, designator, expected } of cases.fullName) {
      test(`fullName(${JSON.stringify(name)}, ${JSON.stringify(designator)})`, () => {
        assert.equal(api.fullName(name, designator), expected);
      });
    }

    for (const { name, expected } of cases.comparisonKey) {
      test(`comparisonKey(${JSON.stringify(name)})`, () => {
        assert.equal(api.comparisonKey(name), expected);
      });
    }

    test('rejects an unknown designator context', () => {
      assert.throws(() => api.validate('Acme', { designator: 'select' }), { name: 'TypeError' });
      assert.throws(() => api.attach({}, { designator: 'select' }), { name: 'TypeError' });
    });

    test('keeps the rules frozen', () => {
      assert.ok(Object.isFrozen(api.rules.messages));
      assert.ok(Object.isFrozen(api.rules.prohibitedWords));
    });

    test('splits a long run of commas in linear time', () => {
      const started = performance.now();

      api.validate(`a${','.repeat(50_000)}x`);
      api.comparisonKey(`a${','.repeat(50_000)}x`);

      assert.ok(performance.now() - started < 200);
    });

    test('lists the six designators in dropdown order', () => {
      assert.deepEqual(plain(api.DESIGNATORS), cases.designators);
    });
  });
}
