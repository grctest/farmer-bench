/** Hired-labour management: hiring, scheduling, satisfaction, quits, injuries and retention offers. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import type { WorkerState } from '../../../src/farmbench/engine/labor.ts';
import {
  hireWorker,
  jobSatisfaction,
  onboardingRampDays,
  payrollDepositCents,
  resignationRisk,
  retentionOfferCents,
  seasonalCrewDemand,
  setWorkerSchedule,
} from '../../../src/farmbench/engine/labour-management.ts';

const WORKER: WorkerState = {
  id: 'W-1',
  role: 'sprayer',
  skill: 0.5,
  hourlyWageCents: 25,
  shiftHours: 8,
  fatigue: 20,
  payAccruedCents: 100,
  employed: true,
};

// @lat: [[unit-engine#Engine unit tests#hired-labour management]]
describe('hired-labour management', () => {
  test('onboarding ramps new workers through a published window', () => {
    expect(onboardingRampDays(WORKER, 'spring')).toBe(14);
    expect(onboardingRampDays(WORKER, 'planting')).toBe(16);
    expect(onboardingRampDays({ ...WORKER, skill: 0.9 }, 'planting')).toBe(0);
    expect(onboardingRampDays({ ...WORKER, skill: 0 }, 'spring')).toBe(14);
  });

  test('job satisfaction folds fatigue and stress into a bounded score', () => {
    expect(jobSatisfaction(WORKER, { fatigue: 20, stress: 30 })).toBe(0.75);
    expect(jobSatisfaction(WORKER, { fatigue: 100, stress: 100 })).toBe(0);
    expect(
      jobSatisfaction({ ...WORKER, skill: 0.9 }, { fatigue: 0, stress: 0 }),
    ).toBe(1);
  });

  test('retention offers and payroll deposits are priced', () => {
    expect(retentionOfferCents(200_000, 100_000)).toBe(20_000);
    expect(retentionOfferCents(10_000, 100_000)).toBe(10_000);
    expect(payrollDepositCents(100_000, 0.25)).toBe(25_000);
    expect(() => payrollDepositCents(1000, 1.1)).toThrow(RangeError);
  });

  test('seasonal crew demand scales with labour demand', () => {
    expect(seasonalCrewDemand('harvest', 10)).toBe(12.5);
    expect(seasonalCrewDemand('spring', 10)).toBe(10);
    expect(seasonalCrewDemand('calving', 8)).toBe(10);
  });

  test('hiring, scheduling and resignation risk keep their contracts', () => {
    expect(hireWorker([], WORKER)).toHaveLength(1);
    expect(setWorkerSchedule([WORKER], 'W-1', 6)).toHaveLength(1);
    expect(resignationRisk(40, false)).toBeCloseTo(0.4, 6);
    expect(resignationRisk(40, true)).toBeCloseTo(0.65, 6);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(hireWorker).not.toBeAny();
expectTypeOf(jobSatisfaction).not.toBeAny();
expectTypeOf(onboardingRampDays).not.toBeAny();
expectTypeOf(payrollDepositCents).not.toBeAny();
expectTypeOf(resignationRisk).not.toBeAny();
expectTypeOf(retentionOfferCents).not.toBeAny();
expectTypeOf(seasonalCrewDemand).not.toBeAny();
expectTypeOf(setWorkerSchedule).not.toBeAny();
