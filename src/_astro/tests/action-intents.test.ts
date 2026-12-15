import { describe, expect, test } from 'bun:test';
import type { GameActionGroup } from '../src/game/action-catalog.ts';
import {
  capActions,
  consequenceLine,
  costLine,
  groupActionsByIntent,
  intentOfVerb,
  verbTag,
} from '../src/game/action-intents.ts';
import type { GameActionView } from '../src/game/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#action-intents]]
function action(overrides: Partial<GameActionView>): GameActionView {
  return {
    id: 'act',
    verb: 'crops',
    label: 'Do a chore',
    description: 'Do the chore.',
    toolName: 'do_chore',
    propertyKeys: [],
    suggestedValues: {},
    available: true,
    targets: [],
    inputs: [],
    ...overrides,
  };
}

describe('intent mapping', () => {
  test('maps engine verbs to player intents', () => {
    expect(intentOfVerb('crops')).toBe('field');
    expect(intentOfVerb('forage')).toBe('field');
    expect(intentOfVerb('animals')).toBe('herd');
    expect(intentOfVerb('market')).toBe('business');
    expect(intentOfVerb('people')).toBe('people');
    expect(intentOfVerb('advance')).toBe('time');
  });

  test('unknown verbs fall back to the business intent', () => {
    expect(intentOfVerb('mystery')).toBe('business');
  });

  test('regroups verb groups under intents and keeps actions', () => {
    const groups: GameActionGroup[] = [
      { verb: 'market', actions: [action({ id: 'sell' })] },
      { verb: 'crops', actions: [action({ id: 'plant' })] },
      { verb: 'animals', actions: [action({ id: 'feed', verb: 'animals' })] },
    ];
    const intents = groupActionsByIntent(groups);
    expect(intents.map((entry) => entry.intent.id)).toEqual([
      'field',
      'herd',
      'business',
    ]);
    expect(intents[0]?.actions.map((entry) => entry.id)).toEqual(['plant']);
    expect(intents[2]?.actions.map((entry) => entry.id)).toEqual(['sell']);
  });

  test('drops intents with no actions', () => {
    const intents = groupActionsByIntent([
      { verb: 'crops', actions: [action({})] },
    ]);
    expect(intents).toHaveLength(1);
    expect(intents[0]?.intent.id).toBe('field');
  });
});

describe('chip text', () => {
  test('keeps only the first sentence of a description', () => {
    expect(consequenceLine('Plant a crop. Then it grows.')).toBe(
      'Plant a crop.',
    );
    expect(consequenceLine('No trailing stop')).toBe('No trailing stop');
    expect(consequenceLine('   ')).toBe('');
  });

  test('bounds a long first sentence', () => {
    const line = consequenceLine(`${'x'.repeat(200)}.`);
    expect(line.length).toBeLessThanOrEqual(110);
    expect(line.endsWith('...')).toBe(true);
  });

  test('names the round cost and flags priced inputs', () => {
    expect(costLine(action({}))).toBe('1 round');
    expect(
      costLine(
        action({
          inputs: [
            {
              key: 'amount_cents',
              label: 'Amount',
              kind: 'number',
            },
          ],
        }),
      ),
    ).toBe('1 round · priced in preview');
  });

  test('tags a verb for the chip sub-label', () => {
    expect(verbTag('crops')).toBe('Crops');
    expect(verbTag('market')).toBe('Market');
  });
});

describe('action cap', () => {
  const items = Array.from({ length: 12 }, (_, index) => `a${index}`);

  test('stages the first eight by default', () => {
    const staged = capActions(items, false);
    expect(staged.shown).toHaveLength(8);
    expect(staged.hidden).toBe(4);
  });

  test('shows everything once expanded', () => {
    const staged = capActions(items, true);
    expect(staged.shown).toHaveLength(12);
    expect(staged.hidden).toBe(0);
  });

  test('leaves a short list untouched and honours a custom cap', () => {
    expect(capActions(['a', 'b'], false)).toEqual({
      shown: ['a', 'b'],
      hidden: 0,
    });
    expect(capActions(items, false, 3).hidden).toBe(9);
  });
});
