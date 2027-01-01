/** Whole-farm plans: budgets, variance and the unfiled-plan alert. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  farmPlanAlerts,
  farmPlanBudget,
  farmPlanVariance,
  latestFarmPlan,
  recordFarmPlan,
} from '../../../src/farmbench/engine/farm-plan.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const PLAN = {
  plannedRevenueCents: 500_000,
  plannedExpenseCents: 300_000,
  capitalIntentCents: 50_000,
  acreageByEnterprise: { corn: 100, soybean: 50 },
};

function base(): FarmState {
  return buildStartingState(catalog);
}

// @lat: [[unit-engine#Whole-farm planning and budgeting]]
describe('whole-farm planning and budgeting', () => {
  test('an unfiled year is reported in both the plan and domain alerts', () => {
    const state = base();
    const alert = farmPlanAlerts(state)[0];
    expect(alert?.id).toBe('farmplan:unfiled');
    const observed = buildObservation(state).alerts.filter(
      (a) => a.id === 'farmplan:unfiled',
    );
    expect(observed).toHaveLength(1);
    expect(observed[0]?.message).toBe(alert?.message);
  });

  test('filing computes a caller-supplied budget and clears the alert', () => {
    const state = base();
    const filed = recordFarmPlan(state, PLAN, state.clock);
    expect(filed.ok).toBe(true);
    if (!filed.ok) throw new TypeError('filing failed');
    expect(filed.data.budget.plannedMarginCents).toBe(200_000);
    expect(filed.data.budget.totalCashNeedCents).toBe(350_000);
    expect(filed.data.budget.plannedAcreage).toBe(150);
    expect(latestFarmPlan(filed.state)?.id).toBe(filed.data.plan.id);
    expect(farmPlanAlerts(filed.state)).toHaveLength(0);
    expect(() => assertStateInvariants(filed.state)).not.toThrow();
  });

  test('a second plan for the same year is refused and budget has no hidden data', () => {
    const state = base();
    const first = recordFarmPlan(state, PLAN, state.clock);
    expect(first.ok).toBe(true);
    if (!first.ok) throw new TypeError('filing failed');
    expect(recordFarmPlan(first.state, PLAN, first.state.clock)).toEqual({
      ok: false,
      code: 'PRECONDITION_FAILED',
    });
    expect(farmPlanBudget(first.data.plan).plannedMarginCents).toBe(200_000);
  });

  test('variance compares the plan against realised ledger figures', () => {
    const state = base();
    const filed = recordFarmPlan(state, PLAN, state.clock);
    expect(filed.ok).toBe(true);
    if (!filed.ok) throw new TypeError('filing failed');
    const variance = farmPlanVariance(filed.state, filed.data.plan.id);
    expect(variance).not.toBeNull();
    expect(variance?.planId).toBe(filed.data.plan.id);
    expect(Number.isFinite(variance?.actualRevenueCents ?? NaN)).toBe(true);
    expect(Number.isFinite(variance?.marginVarianceCents ?? NaN)).toBe(true);
    expect(farmPlanVariance(state, 'FARMPLAN-NOPE')).toBeNull();
  });

  test('invalid assumptions and malformed plans are rejected', () => {
    const state = base();
    expect(
      recordFarmPlan(state, { ...PLAN, plannedExpenseCents: -1 }, state.clock),
    ).toEqual({ ok: false, code: 'VALIDATION_ERROR' });
    const filed = recordFarmPlan(state, PLAN, state.clock);
    expect(filed.ok).toBe(true);
    if (!filed.ok) throw new TypeError('filing failed');
    const invalid = {
      ...filed.state,
      extendedSystems: {
        ...filed.state.extendedSystems,
        farmPlan: {
          plans: [{ ...filed.data.plan, plannedRevenueCents: -1 }],
        },
      },
    } as unknown as FarmState;
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('planning tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'farm-plan-tools' });
    const session = createSession(run);
    const empty = await invokeTool(session, 'get_farm_plan_status', {});
    expect(empty.code).toBe('OK');
    const filed = await invokeTool(session, 'record_farm_plan', {
      plannedRevenueCents: 100_000,
      plannedExpenseCents: 60_000,
      capitalIntentCents: 0,
      acreageByEnterprise: { corn: 40 },
    });
    expect(filed.code).toBe('OK');
    const variance = await invokeTool(session, 'get_farm_plan_variance', {});
    expect(variance.code).toBe('OK');
    const bad = await invokeTool(session, 'record_farm_plan', {
      plannedRevenueCents: -1,
      plannedExpenseCents: 0,
      capitalIntentCents: 0,
    });
    expect(bad.code).toBe('VALIDATION_ERROR');
  });

  test('a fieldless filing is rejected at the dispatcher boundary', async () => {
    const run = await createRun({ seed: 'farm-plan-tools' });
    const session = createSession(run);
    const fieldless = await invokeTool(session, 'record_farm_plan', {});
    expect(fieldless.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.extendedSystems?.farmPlan).toBeUndefined();
    const partial = await invokeTool(session, 'record_farm_plan', {
      plannedRevenueCents: 100_000,
    });
    expect(partial.code).toBe('VALIDATION_ERROR');
  });

  test('superseded amendments are pruned at the archive cap so new years can file', () => {
    const baseState = {
      ...base(),
      clock: clockAtTick(0),
    };
    let state = baseState;
    for (let year = 0; year < 6; year++) {
      state = { ...state, clock: clockAtTick(year * 365 * 4) };
      const initial = recordFarmPlan(state, PLAN, state.clock);
      expect(initial.ok).toBe(true);
      if (!initial.ok) throw new TypeError('filing failed');
      state = initial.state;
      const amended = recordFarmPlan(
        state,
        { ...PLAN, amend: true },
        state.clock,
      );
      expect(amended.ok).toBe(true);
      if (!amended.ok) throw new TypeError('amendment failed');
      state = amended.state;
    }
    expect(state.extendedSystems?.farmPlan?.plans).toHaveLength(12);
    state = { ...state, clock: clockAtTick(6 * 365 * 4) };
    const nextYear = recordFarmPlan(state, PLAN, state.clock);
    expect(nextYear.ok).toBe(true);
    if (!nextYear.ok) throw new TypeError('new year filing failed');
    const retained = nextYear.state.extendedSystems?.farmPlan?.plans ?? [];
    expect(retained).toHaveLength(7);
    expect(retained.map((plan) => plan.yearIndex)).toEqual([
      0, 1, 2, 3, 4, 5, 6,
    ]);
    expect(retained.every((plan) => plan.supersedes === undefined)).toBe(true);
    expect(() => assertStateInvariants(nextYear.state)).not.toThrow();
    const amendNextYear = recordFarmPlan(
      nextYear.state,
      { ...PLAN, amend: true },
      nextYear.state.clock,
    );
    expect(amendNextYear.ok).toBe(true);
    if (!amendNextYear.ok) throw new TypeError('amendment failed');
    expect(amendNextYear.data.plan.revision).toBe(1);
    expect(amendNextYear.data.plan.supersedes).toBe(nextYear.data.plan.id);
    expect(() => assertStateInvariants(amendNextYear.state)).not.toThrow();
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(recordFarmPlan).not.toBeAny();
expectTypeOf(farmPlanVariance).not.toBeAny();
expectTypeOf(farmPlanBudget).not.toBeAny();
