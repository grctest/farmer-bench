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
import { resumeConditionsMet } from '../../../src/farmbench/engine/scheduler/carry-over.ts';
import { upkeepReserve } from '../../../src/farmbench/engine/upkeep.ts';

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

  test('upkeepReserveCents is the canonical upkeepReserve reserve leg', () => {
    for (const [value, rate] of [
      [0, 0.05],
      [1000, 0.05],
      [123456, 0.002],
    ] as const) {
      expect(upkeepReserveCents(value, rate)).toBe(
        upkeepReserve(value, rate, false).reserveCents,
      );
    }
    // The debt leg stays with the canonical helper, never the cents wrapper.
    expect(upkeepReserve(1000, 0.05, true).debtCents).toBe(50);
  });

  test('canResumePausedOrder routes through the published resume gates', () => {
    // A gateless order always passes, so the window is the only gate here.
    expect(
      resumeConditionsMet(
        {
          id: 'probe',
          operation: 'till',
          fieldId: 'probe',
          acres: 1,
          machineId: null,
          operatorId: null,
          priority: 0,
          createdTick: 0,
          dueDay: null,
          status: 'paused_weather',
          progressPct: 0,
          totalDistanceKm: 0,
          remainingDistanceKm: 0,
          areaRateAcH: 1,
          startedTick: null,
          lastProgressTick: null,
          pausedReason: null,
          pausedDay: null,
        },
        {
          soilTempC: 20,
          soilMoistureMm: 10,
          windMps: 1,
          rainNextTicks: 0,
        },
      ),
    ).toBe(true);
    expect(canResumePausedOrder(true)).toBe(true);
    expect(canResumePausedOrder(false)).toBe(false);
  });
});
