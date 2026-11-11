/** Upkeep reserve. */
import { describe, expect, test } from 'bun:test';
import { upkeepReserve } from '../../../src/farmbench/engine/upkeep.ts';

describe('upkeep reserve', () => {
  test('calculates reserve and deferred debt', () => {
    expect(upkeepReserve(1_000, 0.05, false)).toEqual({
      reserveCents: 50,
      debtCents: 0,
    });
    expect(upkeepReserve(1_000, 0.05, true)).toEqual({
      reserveCents: 50,
      debtCents: 50,
    });
  });

  test('rejects invalid asset values and reserve rates', () => {
    expect(() => upkeepReserve(-1, 0.05, false)).toThrow(
      'asset value must be a non-negative safe integer',
    );
    expect(() => upkeepReserve(1.5, 0.05, false)).toThrow(
      'asset value must be a non-negative safe integer',
    );
    expect(() => upkeepReserve(1_000, Number.NaN, false)).toThrow(
      'upkeep rate must be between 0 and 1',
    );
    expect(() => upkeepReserve(1_000, 1.01, false)).toThrow(
      'upkeep rate must be between 0 and 1',
    );
  });
});
