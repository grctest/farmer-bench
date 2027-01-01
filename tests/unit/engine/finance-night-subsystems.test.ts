/** Finance Night subsystems are independently instantiable and preserve order. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import type { SimClock } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { insuranceSettlementNight } from '../../../src/farmbench/engine/finance/insurance-night.ts';
import type { FinanceNightContext } from '../../../src/farmbench/engine/finance/night-context.ts';
import { payrollPenaltyNight } from '../../../src/farmbench/engine/finance/payroll-night.ts';
import { structuresWearNight } from '../../../src/farmbench/engine/finance/structure-wear-night.ts';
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

  test('structures wear keeps a 30-day cadence across the year boundary', async () => {
    const run = await createRun({ seed: 'finance-wear-boundary' });
    const withClock = (
      yearIndex: number,
      day: number,
    ): FinanceNightContext => ({
      clock: {
        ...run.state.clock,
        phase: 'night',
        yearIndex,
        day,
      } as SimClock,
      seed: 'finance-wear-boundary',
      inspectionProbability: 0.1,
    });
    // Year 0 day 360 is the last pre-boundary wear night (ordinal 360).
    expect(structuresWearNight(run.state, withClock(0, 360))).not.toBe(
      run.state,
    );
    expect(structuresWearNight(run.state, withClock(1, 1))).toBe(run.state);
    // The next wear is exactly 30 days later, at year 1 day 25 (ordinal 390),
    // rather than stretching to year 1 day 30.
    expect(structuresWearNight(run.state, withClock(1, 25))).not.toBe(
      run.state,
    );
    expect(structuresWearNight(run.state, withClock(1, 30))).toBe(run.state);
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
expectTypeOf(insuranceSettlementNight).not.toBeAny();
expectTypeOf(payrollPenaltyNight).not.toBeAny();
expectTypeOf(structuresWearNight).not.toBeAny();
