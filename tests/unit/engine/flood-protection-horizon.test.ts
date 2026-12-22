/** A flood-protection stamp protects only inside its published horizon. */
import { describe, expect, test } from 'bun:test';
import { floodProtectionActive } from '../../../src/farmbench/engine/infrastructure-assets.ts';

// @lat: [[unit-engine#Engine unit tests#supply-chain and infrastructure shocks]]
describe('flood protection horizon', () => {
  test('a live stamp protects and a stale one expires', () => {
    expect(
      floodProtectionActive({
        protectedFlag: true,
        throughDay: 100,
        stampedYearIndex: 0,
        yearIndex: 0,
        day: 100,
      }),
    ).toBe(true);
    expect(
      floodProtectionActive({
        protectedFlag: true,
        throughDay: 100,
        stampedYearIndex: 0,
        yearIndex: 0,
        day: 101,
      }),
    ).toBe(false);
    // The horizon crosses the year boundary on the absolute coordinate.
    expect(
      floodProtectionActive({
        protectedFlag: true,
        throughDay: 10,
        stampedYearIndex: 1,
        yearIndex: 1,
        day: 5,
      }),
    ).toBe(true);
    expect(
      floodProtectionActive({
        protectedFlag: false,
        throughDay: 100,
        stampedYearIndex: 0,
        yearIndex: 0,
        day: 1,
      }),
    ).toBe(false);
    expect(
      floodProtectionActive({ protectedFlag: true, yearIndex: 0, day: 1 }),
    ).toBe(false);
  });
});
