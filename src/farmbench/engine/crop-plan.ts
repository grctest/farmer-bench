/**
 * Agent-authored per-field crop plans and enterprise budgets.
 *
 * Plans are records, not rules: the engine never enforces them and never uses
 * them to reveal hidden truth. All budget figures come from the agent's own
 * assumptions, so an external planner can do the arithmetic itself; the tool
 * only provides a bookkeeping view of what a real farmer could compute.
 */
import type { SimClock } from './clock.ts';
import type { FarmState } from './state/types.ts';

/** One agent-authored crop plan for a field and season. */
export interface CropPlan {
  readonly id: string;
  readonly fieldId: string;
  readonly cropId: string;
  readonly yearIndex: number;
  readonly plannedAcres: number;
  readonly targetYieldBuPerAcre: number;
  readonly seedCostCentsPerAcre: number;
  readonly fertilizerCostCentsPerAcre: number;
  readonly chemicalCostCentsPerAcre: number;
  readonly expectedPriceCentsPerBu: number;
  readonly notes?: string;
}

/** Bounded plan collection on extended state. */
export interface CropPlanState {
  readonly plans: readonly CropPlan[];
}

/** Upper bound on retained crop plans. */
export const MAX_CROP_PLANS = 50;

/** Extended-systems augmentation (additive, optional). */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly cropPlans?: CropPlanState;
  }
}

/** A computed enterprise budget from an agent's own assumptions. */
export interface CropPlanBudget {
  readonly costCentsPerAcre: number;
  readonly totalCostCents: number;
  readonly expectedRevenueCents: number;
  readonly expectedMarginCents: number;
  readonly breakEvenCentsPerBu: number;
}

/** Computes a transparent break-even budget; no hidden state is consulted. */
export function cropPlanBudget(plan: CropPlan): CropPlanBudget {
  const costCentsPerAcre = Math.max(
    0,
    Math.round(
      plan.seedCostCentsPerAcre +
        plan.fertilizerCostCentsPerAcre +
        plan.chemicalCostCentsPerAcre,
    ),
  );
  const totalCostCents = Math.max(
    0,
    Math.round(costCentsPerAcre * plan.plannedAcres),
  );
  const expectedRevenueCents = Math.max(
    0,
    Math.round(
      plan.expectedPriceCentsPerBu *
        plan.targetYieldBuPerAcre *
        plan.plannedAcres,
    ),
  );
  return {
    costCentsPerAcre,
    totalCostCents,
    expectedRevenueCents,
    expectedMarginCents: expectedRevenueCents - totalCostCents,
    breakEvenCentsPerBu:
      plan.targetYieldBuPerAcre > 0
        ? Math.round(costCentsPerAcre / plan.targetYieldBuPerAcre)
        : 0,
  };
}

/** Validates and records one crop plan against a real field. */
export function recordCropPlan(
  state: FarmState,
  plan: Omit<CropPlan, 'id' | 'yearIndex'>,
  clock: SimClock,
):
  | { readonly ok: true; readonly state: FarmState; readonly plan: CropPlan }
  | {
      readonly ok: false;
      readonly code: string;
    } {
  if (!state.fields.some((field) => field.id === plan.fieldId)) {
    return { ok: false, code: 'UNKNOWN_FIELD' };
  }
  if (plan.fieldId.length === 0 || plan.cropId.length === 0) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const numbers = [
    plan.plannedAcres,
    plan.targetYieldBuPerAcre,
    plan.seedCostCentsPerAcre,
    plan.fertilizerCostCentsPerAcre,
    plan.chemicalCostCentsPerAcre,
    plan.expectedPriceCentsPerBu,
  ];
  if (numbers.some((value) => !Number.isFinite(value) || value < 0)) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const plans = state.extendedSystems?.cropPlans?.plans ?? [];
  if (plans.length >= MAX_CROP_PLANS) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const recorded: CropPlan = {
    ...plan,
    id: `CROPPLAN-${clock.yearIndex}-${plans.length + 1}`,
    yearIndex: clock.yearIndex,
    ...(plan.notes === undefined ? {} : { notes: plan.notes.slice(0, 500) }),
  };
  return {
    ok: true,
    plan: recorded,
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        cropPlans: { plans: [...plans, recorded] },
      },
    },
  };
}

/** Returns the most recent plan for a field, if one exists. */
export function latestCropPlan(
  state: FarmState,
  fieldId: string,
): CropPlan | undefined {
  const plans = (state.extendedSystems?.cropPlans?.plans ?? []).filter(
    (plan) => plan.fieldId === fieldId,
  );
  return plans[plans.length - 1];
}
