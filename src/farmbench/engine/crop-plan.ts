/** Agent-authored per-field crop plans and enterprise budgets. Plans are records,
 * not rules: the engine never enforces them or uses them to reveal hidden truth;
 * budget figures come only from the agent's own assumptions. */
import { ToolInputError } from '../core/errors.ts';
import type { SimClock } from './clock.ts';
import { isFlowerCropId } from './flower-contract.ts';
import type { LedgerPosting } from './ledger.ts';
import { CHART_OF_ACCOUNTS } from './ledger.ts';
import { NON_BUSHEL_LOT_CODE } from './market-sale-paths.ts';
import type { FarmState } from './state/types.ts';
import { taxElectionState } from './tax.ts';

/** Sale unit a crop plan is denominated in: grain bushels or flower bunches. */
export type CropPlanUnit = 'bu' | 'bunch';

// @lat: [[crops#Crops and soil#Tillage strategy and field plans]]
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
  /** Plan denominator: `bu` for grain and `bunch` for flower crops. */
  readonly unit?: CropPlanUnit;
  readonly targetYieldBuPerAcre?: number;
  readonly seedCostCentsPerAcre: number;
  readonly fertilizerCostCentsPerAcre: number;
  readonly chemicalCostCentsPerAcre: number;
  readonly expectedPriceCentsPerBu?: number;
  /** Bunch-denominated flower plan yield, set only for ornamental crops. */
  readonly targetYieldBunchesPerAcre?: number;
  /** Bunch-denominated flower plan price, set only for ornamental crops. */
  readonly expectedPriceCentsPerBunch?: number;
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
  'id' | 'yearIndex' | 'revision' | 'supersedes' | 'unit'
> & {
  readonly unit?: string;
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
  readonly unit: CropPlanUnit;
  readonly breakEvenCentsPerBu?: number;
  readonly breakEvenCentsPerBunch?: number;
  readonly assumptionOnly: true;
  readonly basis: 'agent assumptions';
  readonly priceVsReferencePct?: number | null;
  readonly yieldVsReferencePct?: number | null;
}

export interface CropPlanReference {
  readonly priceCentsPerBu?: number;
  readonly yieldBuPerAcre?: number;
  readonly priceCentsPerBunch?: number;
  readonly yieldBunchesPerAcre?: number;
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
  const unit: CropPlanUnit = isFlowerCropId(plan.cropId)
    ? 'bunch'
    : (plan.unit ?? 'bu');
  const targetYield =
    unit === 'bunch'
      ? (plan.targetYieldBunchesPerAcre ?? 0)
      : (plan.targetYieldBuPerAcre ?? 0);
  const pricePerUnit =
    unit === 'bunch'
      ? (plan.expectedPriceCentsPerBunch ?? 0)
      : (plan.expectedPriceCentsPerBu ?? 0);
  if (unit === 'bunch' && targetYield < 0) {
    throw new ToolInputError('VALIDATION_ERROR: negative bunch target yield');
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
    Math.round(pricePerUnit * targetYield * plan.plannedAcres),
  );
  const breakEven =
    targetYield > 0 ? Math.round(costCentsPerAcre / targetYield) : 0;
  const referencePrice =
    unit === 'bunch'
      ? (reference?.priceCentsPerBunch ?? reference?.priceCentsPerBu)
      : reference?.priceCentsPerBu;
  const referenceYield =
    unit === 'bunch'
      ? (reference?.yieldBunchesPerAcre ?? reference?.yieldBuPerAcre)
      : reference?.yieldBuPerAcre;
  return {
    costCentsPerAcre,
    totalCostCents,
    expectedRevenueCents,
    expectedMarginCents: expectedRevenueCents - totalCostCents,
    unit,
    ...(unit === 'bunch'
      ? { breakEvenCentsPerBunch: breakEven }
      : { breakEvenCentsPerBu: breakEven }),
    assumptionOnly: true,
    basis: 'agent assumptions',
    ...(reference === undefined
      ? {}
      : {
          priceVsReferencePct: variancePct(pricePerUnit, referencePrice),
          yieldVsReferencePct: variancePct(targetYield, referenceYield),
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
  readonly realizedRevenueCents: number;
  readonly untaggedCostsCents: number;
  readonly realizedLotValueCents: number;
  readonly costVarianceCents: number;
  readonly marginVarianceCents: number;
  readonly basis: 'ledger and inventory';
  readonly scope: string;
} {
  const budget = cropPlanBudget(plan);
  const postings = state.ledger.postings;
  const accountType = new Map(
    CHART_OF_ACCOUNTS.map((account) => [account.id, account.type]),
  );
  const expenseDebitSum = (posting: (typeof postings)[number]): number =>
    posting.entries
      .filter(
        (entry) =>
          entry.direction === 'debit' &&
          accountType.get(entry.accountId) === 'expense',
      )
      .reduce((total, entry) => total + entry.amountCents, 0);
  const incomeCreditSum = (posting: (typeof postings)[number]): number =>
    posting.entries
      .filter(
        (entry) =>
          entry.direction === 'credit' &&
          accountType.get(entry.accountId) === 'income',
      )
      .reduce((total, entry) => total + entry.amountCents, 0);
  const fieldPostings = postings.filter(
    (posting) => postingFieldId(posting) === plan.fieldId,
  );
  const realizedCostCents = fieldPostings.reduce(
    (sum, posting) => sum + expenseDebitSum(posting),
    0,
  );
  const realizedRevenueCents = fieldPostings.reduce(
    (sum, posting) => sum + incomeCreditSum(posting),
    0,
  );
  // Field-scoped costs must be tagged at the writer so they can be attributed
  // to a plan; anything still untagged is disclosed rather than silently
  // dropped from the variance (F-LP-05).
  const untaggedCostsCents = postings
    .filter((posting) => postingFieldId(posting) === undefined)
    .reduce((sum, posting) => sum + expenseDebitSum(posting), 0);
  const realizedLotValueCents = state.inventory
    .filter(
      (lot) =>
        lot.productId === plan.cropId &&
        lot.fieldId === plan.fieldId &&
        (lot.harvestReport?.harvestYearIndex === undefined ||
          lot.harvestReport.harvestYearIndex === plan.yearIndex),
    )
    .reduce((sum, lot) => sum + lot.valueCents, 0);
  return {
    plannedCostCents: budget.totalCostCents,
    realizedCostCents,
    realizedRevenueCents,
    untaggedCostsCents,
    realizedLotValueCents,
    costVarianceCents: realizedCostCents - budget.totalCostCents,
    marginVarianceCents:
      realizedLotValueCents - realizedCostCents - budget.expectedMarginCents,
    basis: 'ledger and inventory',
    scope:
      'realizedCostCents sums field-tagged expense-account debits for this field; realizedRevenueCents sums field-tagged income-account credits; untaggedCostsCents is all untagged expense-account debits (not attributable to a field); realizedLotValueCents sums this field and crop-year harvest lots only',
  };
}

/** Next plan sequence at least one above every retained plan id. */
function nextCropPlanSequence(plans: readonly CropPlan[]): number {
  let highest = 0;
  for (const plan of plans) {
    const match = /^CROPPLAN-\d+-(\d+)$/.exec(plan.id);
    if (match === null) continue;
    const sequence = Number(match[1]);
    if (Number.isSafeInteger(sequence) && sequence > highest) {
      highest = sequence;
    }
  }
  return highest + 1;
}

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
  // Enterprise budgets follow the crop's sale unit: ornamental flowers price
  // per bunch and grain crops per bushel. A caller may pass `unit` explicitly,
  // but it must match the crop family rather than silently pricing one unit as
  // the other. Owner: crop-plan. Sync: uses the shared bushel-only code.
  const flower = isFlowerCropId(plan.cropId);
  const planUnit: CropPlanUnit = flower ? 'bunch' : 'bu';
  if (plan.unit !== undefined && plan.unit !== planUnit) {
    return { ok: false, code: 'UNIT_MISMATCH' };
  }
  const grainYield = plan.targetYieldBuPerAcre ?? 0;
  const grainPrice = plan.expectedPriceCentsPerBu ?? 0;
  const bunchYield = plan.targetYieldBunchesPerAcre ?? 0;
  const bunchPrice = plan.expectedPriceCentsPerBunch ?? 0;
  if (flower && (grainYield !== 0 || grainPrice !== 0)) {
    return { ok: false, code: NON_BUSHEL_LOT_CODE };
  }
  if (!flower && (bunchYield !== 0 || bunchPrice !== 0)) {
    return { ok: false, code: 'UNIT_MISMATCH' };
  }
  const numbers = [
    plan.plannedAcres,
    plan.seedCostCentsPerAcre,
    plan.fertilizerCostCentsPerAcre,
    plan.chemicalCostCentsPerAcre,
    ...(flower ? [bunchYield, bunchPrice] : [grainYield, grainPrice]),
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
    unit: planUnit,
    seedCostCentsPerAcre: plan.seedCostCentsPerAcre,
    fertilizerCostCentsPerAcre: plan.fertilizerCostCentsPerAcre,
    chemicalCostCentsPerAcre: plan.chemicalCostCentsPerAcre,
    ...(flower
      ? {
          targetYieldBunchesPerAcre: bunchYield,
          expectedPriceCentsPerBunch: bunchPrice,
        }
      : {
          targetYieldBuPerAcre: grainYield,
          expectedPriceCentsPerBu: grainPrice,
        }),
    id: `CROPPLAN-${clock.yearIndex}-${nextCropPlanSequence(plans)}`,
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

/** Returns the most recent plan for a field in the current crop year. */
export function latestCropPlan(
  state: FarmState,
  fieldId: string,
): CropPlan | undefined {
  const plans = (state.extendedSystems?.cropPlans?.plans ?? []).filter(
    (plan) =>
      plan.fieldId === fieldId && plan.yearIndex === state.clock.yearIndex,
  );
  return plans.reduce<CropPlan | undefined>(
    (latest, plan) =>
      latest === undefined || (plan.revision ?? 0) > (latest.revision ?? 0)
        ? plan
        : latest,
    undefined,
  );
}
