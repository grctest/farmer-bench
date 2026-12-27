/** Round-94 agent-2 sweep: pending soil-test chip on the field risk strip. */
import { describe, expect, test } from 'bun:test';
import { fieldRisk } from '../src/game/crop-plan.ts';

describe('pending soil-test chip', () => {
  test('names the wait and zone of a pending soil test', () => {
    const chips = fieldRisk({
      pendingSoilTest: {
        testId: 'SOIL-1',
        availableDay: 20,
        daysUntilAvailable: 10,
        zoneId: 'Z-1',
      },
    });
    expect(chips.find((chip) => chip.id === 'soil-test-pending')).toEqual({
      id: 'soil-test-pending',
      label: 'Soil test',
      value: 'results in 10d',
      tone: 'info',
      authority: 'persisted',
      detail: 'available day 20 · zone Z-1',
    });
  });

  test('is absent when no test is pending', () => {
    const chips = fieldRisk({});
    expect(chips.some((chip) => chip.id === 'soil-test-pending')).toBe(false);
  });
});
