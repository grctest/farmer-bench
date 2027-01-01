/** No-op control band is a profit guard, not a survival floor. */
import { describe, expect, test } from 'bun:test';
import {
  DRIVER_BANDS,
  driverWithinBand,
} from '../../../src/farmbench/runner/lifecycle-drivers.ts';

describe('no-op control band', () => {
  test('rejects a profitable no-op and allows a bankrupt one', () => {
    expect(
      DRIVER_BANDS.find((entry) => entry.driverId === 'noop_loop'),
    ).toMatchObject({
      minTerminalNavRatio: 0,
      maxTerminalNavRatio: 1,
    });
    expect(
      DRIVER_BANDS.find((entry) => entry.driverId === 'null'),
    ).toMatchObject({
      minTerminalNavRatio: 0,
      maxTerminalNavRatio: 1,
    });
    expect(driverWithinBand('noop_loop', 100, 90)).toBe(true);
    expect(driverWithinBand('noop_loop', 100, 20)).toBe(true);
    expect(driverWithinBand('noop_loop', 100, 120)).toBe(false);
    expect(driverWithinBand('null', 100, 120)).toBe(false);
  });
});
