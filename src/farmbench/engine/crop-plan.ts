/**
 * Agent-authored per-field crop plans and enterprise budgets.
 *
 * Plans are records, not rules: the engine never enforces them and never uses
 * them to reveal hidden truth. All budget figures come from the agent's own
 * assumptions, so an external planner can do the arithmetic itself; the tool
 * only provides a bookkeeping view of what a real farmer could compute.
 */
import { ToolInputError } from '../core/errors.ts';
import type { SimClock } from './clock.ts';
import { isFlowerCropId } from './flower-contract.ts';
import type { LedgerPosting } from './ledger.ts';
import { NON_BUSHEL_LOT_CODE } from './market-sale-paths.ts';
import type { FarmState } from './state/types.ts';
import { taxElectionState } from './tax.ts';

declare module './ledger.ts' {
  interface LedgerPosting {
    readonly fieldId?: string;
  }
}

export function postingFieldId(
  posting: Pick<LedgerPosting, 'fieldId'>,
): string | undefined {
  return posting.fieldId;
}

export function withPostingFieldId(
  ledger: FarmState['ledger'],
  beforeCount: number,
  fieldId: string,
): FarmState['ledger'] {
  if (ledger.postings.length === beforeCount) return ledger;
  return {
    ...ledger,
    postings: ledger.postings.map((posting, index) =>
      index >= beforeCount ? { ...posting, fieldId } : posting,
    ),
  };
}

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
  /** Monotonic revision within a field and year; absent on the first filing. */
  readonly revision?: number;
  /** Id of the plan this revision replaces. */
  readonly supersedes?: string;
}

/** Caller-supplied crop plan fields with an optional re-baseline flag. */
export type CropPlanInput = Omit<
  CropPlan,
  'id' | 'yearIndex' | 'revision' | 'supersedes'
> & {
  readonly amend?: boolean;
};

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
    readonly supportedDeductionCeiling?: {
      readonly yearIndex: number;
      readonly cents: number;
    };
  }
}

export function supportedDeductionCeilingCents(state: FarmState): number {
  const cached = state.extendedSystems?.supportedDeductionCeiling;
  if (cached !== undefined && cached.yearIndex === state.clock.yearIndex) {
    return cached.cents;
  }
  const election = taxElectionState(state);
  return (
    election.prepaidInputCapCents +
    election.depreciationCents +
    election.expensingDeductionCents
  );
}

export function recomputeSupportedDeductionCeilingAtNight(
  state: FarmState,
): FarmState {
  if (state.clock.phase !== 'night') return state;
  const years = state.extendedSystems?.supportedDeductionCeiling;
  const cents = (() => {
    const election = taxElectionState(state);
    return (
      election.prepaidInputCapCents +
      election.depreciationCents +
      election.expensingDeductionCents
    );
  })();
  if (years?.yearIndex === state.clock.yearIndex && years.cents === cents) {
    return state;
  }
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      supportedDeductionCeiling: { yearIndex: state.clock.yearIndex, cents },
    },
  };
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
  if (isFlowerCropId(plan.cropId)) {
    throw new ToolInputError(
      `${NON_BUSHEL_LOT_CODE}: ${plan.cropId} is a bunch crop and has no per-bushel enterprise budget`,
    );
  }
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

/** Transparent plan-versus-reference readout for an agent-authored plan. */
export interface CropPlanVarianceReadout {
  readonly planId: string;
  readonly fieldId: string;
  readonly cropId: string;
  readonly revision: number;
  readonly supersedes: string | null;
  readonly costCentsPerAcre: number;
  readonly expectedMarginCents: number;
  readonly priceVsReferencePct: number | null;
  readonly yieldVsReferencePct: number | null;
}

/** Reads a crop plan's budget and reference variances without hidden state. */
export function cropPlanVarianceReadout(
  plan: CropPlan,
  reference?: CropPlanReference,
): CropPlanVarianceReadout {
  const budget = cropPlanBudget(plan, reference);
  return {
    planId: plan.id,
    fieldId: plan.fieldId,
    cropId: plan.cropId,
    revision: plan.revision ?? 0,
    supersedes: plan.supersedes ?? null,
    costCentsPerAcre: budget.costCentsPerAcre,
    expectedMarginCents: budget.expectedMarginCents,
    priceVsReferencePct: budget.priceVsReferencePct ?? null,
    yieldVsReferencePct: budget.yieldVsReferencePct ?? null,
  };
}

/**
 * Settlement-time variance between an advisory plan and what the ledger and
 * harvest lots actually realized. The plan can never change cash or yield;
 * this only makes the divergence observable after the fact.
 */
export function cropPlanLedgerVariance(
  plan: CropPlan,
  state: FarmState,
): {
  readonly plannedCostCents: number;
  readonly realizedCostCents: number;
  readonly realizedLotValueCents: number;
  readonly costVarianceCents: number;
  readonly marginVarianceCents: number;
  readonly basis: 'ledger and inventory';
} {
  const budget = cropPlanBudget(plan);
  const postings = state.ledger.postings;
  const realizedCostCents = postings
    .filter((posting) => postingFieldId(posting) === plan.fieldId)
    .reduce(
      (sum, posting) =>
        sum +
        posting.entries
          .filter((entry) => entry.direction === 'debit')
          .reduce((total, entry) => total + entry.amountCents, 0),
      0,
    );
  const realizedLotValueCents = state.inventory
    .filter((lot) => lot.productId === plan.cropId)
    .reduce((sum, lot) => sum + lot.valueCents, 0);
  return {
    plannedCostCents: budget.totalCostCents,
    realizedCostCents,
    realizedLotValueCents,
    costVarianceCents: realizedCostCents - budget.totalCostCents,
    marginVarianceCents:
      realizedLotValueCents - realizedCostCents - budget.expectedMarginCents,
    basis: 'ledger and inventory',
  };
}

// @lat: [[crops#Tillage strategy and field plans]]
/** Validates and records one crop plan against a real field. */
export function recordCropPlan(
  state: FarmState,
  plan: CropPlanInput,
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
  // Enterprise budgets are per-bushel. Purpose: a flower plan is denominated
  // in bunches and must be refused instead of silently pricing a bunch as a bu.
  // Owner: crop-plan. Sync: uses the shared bushel-only rejection code.
  if (isFlowerCropId(plan.cropId)) {
    return { ok: false, code: NON_BUSHEL_LOT_CODE };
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
  const prior = plans.find(
    (candidate) =>
      candidate.fieldId === plan.fieldId &&
      candidate.yearIndex === clock.yearIndex,
  );
  if (plan.amend === true && prior === undefined) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  const retained = plans.filter((candidate) => candidate !== prior);
  if (retained.length >= MAX_CROP_PLANS) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const recorded: CropPlan = {
    fieldId: plan.fieldId,
    cropId: plan.cropId,
    plannedAcres: plan.plannedAcres,
    targetYieldBuPerAcre: plan.targetYieldBuPerAcre,
    seedCostCentsPerAcre: plan.seedCostCentsPerAcre,
    fertilizerCostCentsPerAcre: plan.fertilizerCostCentsPerAcre,
    chemicalCostCentsPerAcre: plan.chemicalCostCentsPerAcre,
    expectedPriceCentsPerBu: plan.expectedPriceCentsPerBu,
    id: `CROPPLAN-${clock.yearIndex}-${plans.length + 1}`,
    yearIndex: clock.yearIndex,
    tillageSystem: field.tillageSystem ?? 'conventional',
    ...(plan.notes === undefined ? {} : { notes: plan.notes.slice(0, 500) }),
    ...(prior === undefined
      ? {}
      : {
          revision: (prior.revision ?? 0) + 1,
          supersedes: prior.id,
        }),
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
  return plans.reduce<CropPlan | undefined>(
    (latest, plan) =>
      latest === undefined || (plan.revision ?? 0) > (latest.revision ?? 0)
        ? plan
        : latest,
    undefined,
  );
}
