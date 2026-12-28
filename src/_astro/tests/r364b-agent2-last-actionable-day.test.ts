/** Round-364b agent-2 sweep: the HUD can state the last actionable day for a pin. */
import { describe, expect, test } from 'bun:test';
import { lastActionableDay } from '../src/game/deadline-pin.ts';

describe('last actionable day', () => {
  test('adds daysUntil to the current farm day', () => {
    expect(
      lastActionableDay(
        { kind: 'rent', daysUntil: 5, late: false, affectedIds: [] },
        100,
      ),
    ).toBe(105);
  });

  test('never invents a day when the deadline is undated or missing', () => {
    expect(lastActionableDay(undefined, 100)).toBeUndefined();
    expect(
      lastActionableDay(
        { kind: 'rent', late: false, affectedIds: [] },
        100,
      ),
    ).toBeUndefined();
  });
});
