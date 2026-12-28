/** Round-281 agent-2 sweep: a field with no published acreage is flagged so pickers do not print 0 ac. */
import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import { fieldChoices } from '../src/game/entity-choices.ts';

describe('field choice acreage publication', () => {
  test('flags a field with no published acres instead of pretending it is 0', () => {
    const context = {
      fields: [{ id: 'F-1' }, { id: 'F-2', acres: 40 }],
    } as unknown as TurnContext;
    const choices = fieldChoices(context);
    expect(choices[0]?.acresKnown).toBe(false);
    expect(choices[0]?.acres).toBe(0);
    expect(choices[1]?.acresKnown).toBeUndefined();
    expect(choices[1]?.acres).toBe(40);
  });
});
