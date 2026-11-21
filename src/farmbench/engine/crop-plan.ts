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
  readonly tillageSystem?: string;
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
  readonly assumptionOnly: true;
  readonly basis: 'agent assumptions';
  readonly priceVsReferencePct?: number | null;
  readonly yieldVsReferencePct?: number | null;
}

export interface CropPlanReference {
  readonly priceCentsPerBu?: number;
  readonly yieldBuPerAcre?: number;
}

function variancePct(
  value: number,
  reference: number | undefined,
): number | null {
  if (
    reference === undefined ||
    !Number.isFinite(reference) ||
    reference <= 0
  ) {
    return null;
  }
  return Math.round(((value - reference) / reference) * 10_000) / 100;
}

/** Computes a transparent break-even budget; no hidden state is consulted. */
export function cropPlanBudget(
  plan: CropPlan,
  reference?: CropPlanReference,
): CropPlanBudget {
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
    assumptionOnly: true,
    basis: 'agent assumptions',
    ...(reference === undefined
      ? {}
      : {
          priceVsReferencePct: variancePct(
            plan.expectedPriceCentsPerBu,
            reference.priceCentsPerBu,
          ),
          yieldVsReferencePct: variancePct(
            plan.targetYieldBuPerAcre,
            reference.yieldBuPerAcre,
          ),
        }),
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
  const field = state.fields.find((candidate) => candidate.id === plan.fieldId);
  if (field === undefined) {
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
  const retained = plans.filter(
    (prior) =>
      prior.fieldId !== plan.fieldId || prior.yearIndex !== clock.yearIndex,
  );
  if (retained.length >= MAX_CROP_PLANS) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const recorded: CropPlan = {
    ...plan,
    id: `CROPPLAN-${clock.yearIndex}-${plans.length + 1}`,
    yearIndex: clock.yearIndex,
    tillageSystem: field.tillageSystem ?? 'conventional',
    ...(plan.notes === undefined ? {} : { notes: plan.notes.slice(0, 500) }),
  };
  return {
    ok: true,
    plan: recorded,
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        cropPlans: { plans: [...retained, recorded] },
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
