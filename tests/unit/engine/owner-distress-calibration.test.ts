/** Workforce distress calibration: financial and worker event signal weights. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createLaborSystem } from '../../../src/farmbench/engine/labor-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();
const labor = createLaborSystem();

/** Night-phase base state (starting cash is positive: no baseline distress). */
function calmNight(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    clock: { ...base.clock, phase: 'night' as const },
  };
}

/** Reads the distress the tick carried onto the owner seam. */
function tickDistress(state: FarmState): number {
  const next = labor.run(state, {
    completedClock: state.clock,
    seed: 'distress-calibration',
  });
  return next.extendedSystems?.wellbeing?.distress ?? 0;
}

/** Night-phase distress (most signals persist, so night reads them). */
function nightDistress(state: FarmState): number {
  return tickDistress({
    ...state,
    clock: { ...state.clock, phase: 'night' as const },
  });
}

/**
 * Day-phase distress. The Night snapshot settles the wage bill and resets
 * the payroll-aging counters before the owner advance reads them, so an
 * overdue payroll is observable on day ticks (counters intact), never on
 * the settling night itself.
 */
function dayDistress(state: FarmState): number {
  return tickDistress({
    ...state,
    clock: { ...state.clock, phase: 'morning' as const },
  });
}

// @lat: [[unit-engine#Engine unit tests#owner-distress signal set]]
describe('workforce distress signal set', () => {
  test('each finance signal contributes its published weight in isolation', () => {
    expect(nightDistress(calmNight())).toBe(0);
    expect(
      nightDistress({
        ...calmNight(),
        finance: { ...calmNight().finance, cashCents: -100 },
      }),
    ).toBe(50);
    // Deep overdraft only from the persistent-days threshold on.
    expect(
      nightDistress({
        ...calmNight(),
        finance: { ...calmNight().finance, negativeCashDays: 2 },
      }),
    ).toBe(0);
    expect(
      nightDistress({
        ...calmNight(),
        finance: { ...calmNight().finance, negativeCashDays: 3 },
      }),
    ).toBe(10);
    expect(
      nightDistress({
        ...calmNight(),
        finance: {
          ...calmNight().finance,
          mandatoryPaymentFailure: {
            kind: 'lease_rent',
            yearIndex: 0,
            day: 5,
            amountCents: 9000,
            shortfallCents: 9000,
          },
        },
      }),
    ).toBe(20);
    expect(
      nightDistress({
        ...calmNight(),
        finance: { ...calmNight().finance, defaultedLoanId: 'LOAN-1' },
      }),
    ).toBe(20);
    expect(
      nightDistress({
        ...calmNight(),
        finance: { ...calmNight().finance, insolventDays: 1 },
      }),
    ).toBe(10);
  });

  test('payroll overdue and the posted late penalty', () => {
    const base = calmNight();
    // Overdue payroll reads on the day tick: the settling night zeroes the
    // aging counters before the owner advance, so night reads stay 0.
    const overdueDay = dayDistress({
      ...base,
      labour: { workers: [], wagesPayableCents: 1000, payrollOverdueDays: 2 },
    });
    expect(overdueDay).toBe(30);
    expect(
      nightDistress({
        ...base,
        labour: { workers: [], wagesPayableCents: 1000, payrollOverdueDays: 2 },
      }),
    ).toBe(0);
    expect(
      dayDistress({
        ...base,
        labour: {
          workers: [],
          wagesPayableCents: 0,
          payrollPenaltyAssessedCents: 500,
        },
      }),
    ).toBe(10);
  });

  test('same-day injury/quit/comp-claim notices, and only same-day ones', () => {
    const base = calmNight();
    const notice = (code: string, day: number) => ({
      id: `NOTICE-${code}-${day}`,
      day,
      yearIndex: base.clock.yearIndex,
      phase: 'night' as const,
      code,
      message: code,
    });
    const day = base.clock.day;
    expect(
      nightDistress({
        ...base,
        notices: [...base.notices, notice('WORKER_INJURY', day)],
      }),
    ).toBe(20);
    expect(
      nightDistress({
        ...base,
        notices: [...base.notices, notice('WORKER_QUIT', day)],
      }),
    ).toBe(10);
    expect(
      nightDistress({
        ...base,
        notices: [...base.notices, notice('WORKER_COMP_CLAIM', day)],
      }),
    ).toBe(10);
    // Yesterday's events are not today's distress.
    expect(
      nightDistress({
        ...base,
        notices: [...base.notices, notice('WORKER_INJURY', day - 1)],
      }),
    ).toBe(0);
  });

  test('the stack clamps at 100', () => {
    const base = calmNight();
    const day = base.clock.day;
    const everything: FarmState = {
      ...base,
      finance: {
        ...base.finance,
        cashCents: -100,
        negativeCashDays: 9,
        mandatoryPaymentFailure: {
          kind: 'property_tax',
          yearIndex: 0,
          day: 5,
          amountCents: 9000,
          shortfallCents: 9000,
        },
        defaultedLoanId: 'LOAN-1',
        insolventDays: 4,
      },
      labour: {
        workers: [],
        wagesPayableCents: 1000,
        payrollOverdueDays: 2,
        payrollPenaltyAssessedCents: 500,
      },
      notices: [
        ...base.notices,
        {
          id: `NOTICE-WORKER_INJURY-${day}`,
          day,
          yearIndex: base.clock.yearIndex,
          phase: 'night' as const,
          code: 'WORKER_INJURY',
          message: 'hurt',
        },
      ],
    };
    // The financial, payroll, and worker-injury signals exceed the clamp.
    expect(nightDistress(everything)).toBe(100);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createLaborSystem).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
