/** Round-356c agent-2 sweep: field pickers say "acres not published" instead of 0 ac. */
import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import { fieldAcreLabel, fieldChoices } from '../src/game/entity-choices.ts';

describe('field acreage label', () => {
  test('never prints 0 ac when the field publishes no acreage', () => {
    expect(fieldAcreLabel({ acres: 0, acresKnown: false })).toBe(
      'acres not published',
    );
    expect(fieldAcreLabel({ acres: 40 })).toBe('40 ac');
  });

  test('field choices flag an unknown acreage', () => {
    const context = {
      fields: [{ fieldId: 'F-1', cropId: 'corn' }],
    } as unknown as TurnContext;
    const choices = fieldChoices(context);
    expect(choices[0]?.acresKnown).toBe(false);
    expect(fieldAcreLabel(choices[0]!)).toBe('acres not published');
  });
});
