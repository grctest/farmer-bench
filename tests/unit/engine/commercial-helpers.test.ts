/** Extended-systems helpers. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  binSpoilage,
  canResumePausedOrder,
  contractorRate,
  dryerCostCents,
  gradePrice,
  resaleHaircutCents,
  transactionRoundTripLossCents,
  upkeepReserveCents,
} from '../../../src/farmbench/engine/commercial-helpers.ts';
import { resumeConditionsMet } from '../../../src/farmbench/engine/scheduler/carry-over.ts';
import { transactionRoundTripLossCents as frictionRoundTripLossCents } from '../../../src/farmbench/engine/transaction-friction.ts';
import { upkeepReserve } from '../../../src/farmbench/engine/upkeep.ts';

// @lat: [[unit-engine#Engine unit tests#extended-systems helpers]]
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

  test('transactionRoundTripLossCents is the canonical friction math', () => {
    for (const [buy, sell, fees] of [
      [0, 0, 0],
      [1000, 900, 50],
      [500, 800, 0],
    ] as const) {
      expect(transactionRoundTripLossCents(buy, sell, fees)).toBe(
        frictionRoundTripLossCents(buy, sell, fees),
      );
    }
    // The alias inherits the canonical validation (the unvalidated
    // operational-rule-helpers duplicate does not throw here).
    expect(() => transactionRoundTripLossCents(-1, 0, 0)).toThrow();
    expect(() => transactionRoundTripLossCents(0, 0, -5)).toThrow();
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
          pausedYearIndex: null,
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

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(binSpoilage).not.toBeAny();
expectTypeOf(canResumePausedOrder).not.toBeAny();
expectTypeOf(contractorRate).not.toBeAny();
expectTypeOf(dryerCostCents).not.toBeAny();
expectTypeOf(frictionRoundTripLossCents).not.toBeAny();
expectTypeOf(gradePrice).not.toBeAny();
expectTypeOf(resaleHaircutCents).not.toBeAny();
expectTypeOf(resumeConditionsMet).not.toBeAny();
expectTypeOf(transactionRoundTripLossCents).not.toBeAny();
expectTypeOf(upkeepReserve).not.toBeAny();
expectTypeOf(upkeepReserveCents).not.toBeAny();
