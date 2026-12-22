/** TD-12: controlled drainage retains in a dry period and releases when wet. */
import { describe, expect, test } from 'bun:test';
import { controlledDrainageRetention } from '../../../src/farmbench/engine/water-operations.ts';

// @lat: [[unit-engine#Engine unit tests#controlled drainage retention]]
describe('controlled drainage retention', () => {
  const controlled = { outletControl: 'controlled' as const, outletSetDay: 10 };

  test('a wet period releases while a dry period retains', () => {
    expect(controlledDrainageRetention(controlled, 20)).toBeGreaterThan(0);
    expect(
      controlledDrainageRetention(controlled, 20, {
        waterMm: 60,
        fieldCapacityMm: 50,
      }),
    ).toBe(0);
    expect(
      controlledDrainageRetention(controlled, 20, {
        waterMm: 40,
        fieldCapacityMm: 50,
      }),
    ).toBeGreaterThan(0);
    expect(controlledDrainageRetention({ outletControl: 'free' }, 20)).toBe(0);
  });
});
