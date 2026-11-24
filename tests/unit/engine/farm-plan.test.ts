/** Whole-farm plans: budgets, variance and the unfiled-plan alert. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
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
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(recordFarmPlan).not.toBeAny();
expectTypeOf(farmPlanVariance).not.toBeAny();
expectTypeOf(farmPlanBudget).not.toBeAny();
