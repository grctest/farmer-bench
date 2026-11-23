/** Finance Night subsystems are independently instantiable and preserve order. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import type { SimClock } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  householdDrawNight,
  structuresWearNight,
} from '../../../src/farmbench/engine/finance/household-night.ts';
import { insuranceSettlementNight } from '../../../src/farmbench/engine/finance/insurance-night.ts';
import type { FinanceNightContext } from '../../../src/farmbench/engine/finance/night-context.ts';
import { payrollPenaltyNight } from '../../../src/farmbench/engine/finance/payroll-night.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

/** Night context bound to the given state and day. */
function nightCtx(state: FarmState, day: number): FinanceNightContext {
  return {
    clock: { ...state.clock, phase: 'night', day } as SimClock,
    seed: 'finance-subsystems',
    inspectionProbability: 0.1,
  };
}

// @lat: [[unit-engine#Engine unit tests#finance night subsystems]]
describe('finance night subsystems', () => {
  test('structures wear only on day 30', async () => {
    const run = await createRun({ seed: 'finance-wear' });
    const before = run.state.structures.map((structure) => structure.condition);
    expect(before.length).toBeGreaterThan(0);
    const worn = structuresWearNight(run.state, nightCtx(run.state, 30));
    for (const [index, structure] of worn.structures.entries()) {
      expect(structure.condition).toBeLessThanOrEqual(before[index] ?? 0);
    }
    expect(
      worn.structures.some(
        (structure, index) => structure.condition < (before[index] ?? 0),
      ),
    ).toBe(true);
    const untouched = structuresWearNight(run.state, nightCtx(run.state, 29));
    expect(untouched).toBe(run.state);
  });

  test('household draw deducts the nightly share of the monthly draw', async () => {
    const run = await createRun({ seed: 'finance-household' });
    const state = {
      ...run.state,
      finance: { ...run.state.finance, householdDrawCentsPerMonth: 300_000 },
    };
    const expected = Math.round(state.finance.householdDrawCentsPerMonth / 30);
    expect(expected).toBeGreaterThan(0);
    const after = householdDrawNight(state, nightCtx(state, 12));
    expect(state.finance.cashCents - after.finance.cashCents).toBe(expected);
  });

  test('payroll and off-day settlement are strict no-ops without dues', async () => {
    const run = await createRun({ seed: 'finance-quiet' });
    expect(run.state.labour?.wagesPayableCents ?? 0).toBe(0);
    expect(payrollPenaltyNight(run.state, nightCtx(run.state, 12))).toBe(
      run.state,
    );
    expect(insuranceSettlementNight(run.state, nightCtx(run.state, 12))).toBe(
      run.state,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(householdDrawNight).not.toBeAny();
expectTypeOf(insuranceSettlementNight).not.toBeAny();
expectTypeOf(payrollPenaltyNight).not.toBeAny();
expectTypeOf(structuresWearNight).not.toBeAny();
