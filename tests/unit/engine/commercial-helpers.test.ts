/** Extended-systems helpers. */
import { describe, expect, test } from 'bun:test';
import {
  binSpoilage,
  canResumePausedOrder,
  contractorRate,
  dryerCostCents,
  gradePrice,
  resaleHaircutCents,
  upkeepReserveCents,
} from '../../../src/farmbench/engine/commercial-helpers.ts';

describe('extended-systems helpers', () => {
  test('contractor rate ceiling and unavailability', () => {
    expect(contractorRate(100, 100)).toBe(100);
    expect(contractorRate(100, 10)).toBeLessThanOrEqual(250);
    expect(() => contractorRate(100, 0)).toThrow();
  });

  test('grade, dryer, spoilage, haircut, upkeep, resume', () => {
    expect(gradePrice(500, 50)).toBe(450);
    expect(dryerCostCents(10, 8)).toBe(80);
    expect(binSpoilage(100, 2, 0.01)).toBeGreaterThan(0);
    expect(resaleHaircutCents(1000, 0.1)).toBe(900);
    expect(upkeepReserveCents(1000, 0.05)).toBe(50);
    expect(canResumePausedOrder(true)).toBe(true);
    expect(canResumePausedOrder(false)).toBe(false);
  });
});
