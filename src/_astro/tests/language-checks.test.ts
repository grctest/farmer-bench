import { describe, expect, test } from 'bun:test';
import { explainCheck } from '../src/game/language.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#language-checks]]
describe('explainCheck', () => {
  test('names the field and translates the schema message', () => {
    expect(
      explainCheck({ path: '/rate_l_ac', message: 'must be <= 2.5' }),
    ).toBe('rate_l_ac: must be at most 2.5.');
    expect(explainCheck({ path: '/', message: 'must be string' })).toBe(
      'This call: must be text.',
    );
    expect(
      explainCheck({ path: '/a/b', message: 'must be integer' }),
    ).toBe('a.b: must be a whole number.');
  });

  test('keeps an unknown message in the engine wording', () => {
    expect(
      explainCheck({ path: '/field_id', message: 'something new' }),
    ).toBe('field_id: something new.');
  });
});
