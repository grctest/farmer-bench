/**
 * Whole-farm plans, budgets and plan-versus-actual variance.
 *
 * A plan is an agent-authored record, not a rule: it never reveals hidden
 * truth and never changes scoring. Variance is derived from the same ledger
 * and obligation reports the rest of the game uses.
 */
import type { SimClock } from './clock.ts';
import { upcomingObligationItems } from './finance/obligations-night.ts';
import {
  buildBalanceSheetReport,
  buildFinancialReport,
} from './financial-report.ts';
import { FOUNDATION_BOUNDS } from './state/foundation-seams.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[runner-scripts#Scripted runs and runners#Whole-farm planning and budgeting]]
/** One agent-authored whole-farm plan. */
export interface FarmPlan {
  readonly id: string;
  readonly yearIndex: number;
  readonly filedYearIndex: number;
  readonly filedDay: number;
  readonly plannedRevenueCents: number;
  readonly plannedExpenseCents: number;
  readonly capitalIntentCents: number;
  readonly acreageByEnterprise: Readonly<Record<string, number>>;
  /** Monotonic revision within the crop year; absent on the original filing. */
  readonly revision?: number;
  /** Id of the plan this amendment replaces. */
  readonly supersedes?: string;
  readonly note?: string;
}

/** Optional farm-level plan state. */
export interface FarmPlanState {
  readonly plans: readonly FarmPlan[];
}

/** Upper bound on retained whole-farm plans. */
export const MAX_FARM_PLANS = FOUNDATION_BOUNDS.maxFarmPlans;

/** Augmentation: plans are optional and canonically omitted when absent. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly farmPlan?: FarmPlanState;
  }
}

/** Caller-supplied planning inputs; nothing is inferred from hidden state. */
export interface FarmPlanInput {
  readonly plannedRevenueCents: number;
  readonly plannedExpenseCents: number;
  readonly capitalIntentCents: number;
  readonly acreageByEnterprise?: Readonly<Record<string, number>>;
  /** Re-baseline the current year instead of filing a first plan. */
  readonly amend?: boolean;
  readonly note?: string;
}

/** Transparent budget derived only from caller-supplied assumptions. */
export interface FarmPlanBudget {
  readonly plannedMarginCents: number;
  readonly capitalIntentCents: number;
  readonly totalCashNeedCents: number;
  readonly plannedAcreage: number;
}

/** Result of a plan action. */
export type FarmPlanResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly plan: FarmPlan;
        readonly budget: FarmPlanBudget;
      };
    }
  | { readonly ok: false; readonly code: string };

/** Computes a caller-supplied budget with no hidden yield or price data. */
export function farmPlanBudget(plan: FarmPlan): FarmPlanBudget {
  const values = Object.values(plan.acreageByEnterprise);
  return {
    plannedMarginCents: plan.plannedRevenueCents - plan.plannedExpenseCents,
    capitalIntentCents: plan.capitalIntentCents,
    totalCashNeedCents: plan.plannedExpenseCents + plan.capitalIntentCents,
    plannedAcreage:
      Math.round(values.reduce((sum, value) => sum + value, 0) * 100) / 100,
  };
}

/**
 * Drops every plan superseded by a newer filing for the same year, so old
 * amendments do not permanently consume the lifetime archive cap. The newest
 * plan for each year becomes that year's baseline, so its supersedes/revision
 * chain is cleared to keep the archive invariant-valid.
 */
function pruneSupersededFarmPlans(
  plans: readonly FarmPlan[],
): readonly FarmPlan[] {
  const newestByYear = new Map<number, FarmPlan>();
  for (const plan of plans) {
    newestByYear.set(plan.yearIndex, plan);
  }
  return plans
    .filter((plan) => newestByYear.get(plan.yearIndex) === plan)
    .map((plan) =>
      plan.supersedes === undefined
        ? plan
        : {
            id: plan.id,
            yearIndex: plan.yearIndex,
            filedYearIndex: plan.filedYearIndex,
            filedDay: plan.filedDay,
            plannedRevenueCents: plan.plannedRevenueCents,
            plannedExpenseCents: plan.plannedExpenseCents,
            capitalIntentCents: plan.capitalIntentCents,
            acreageByEnterprise: plan.acreageByEnterprise,
            ...(plan.note === undefined ? {} : { note: plan.note }),
          },
    );
}

/** Validates and files one whole-farm plan for the current year. */
export function recordFarmPlan(
  state: FarmState,
  input: FarmPlanInput,
  clock: SimClock,
): FarmPlanResult {
  if (
    !Number.isSafeInteger(input.plannedRevenueCents) ||
    input.plannedRevenueCents < 0 ||
    !Number.isSafeInteger(input.plannedExpenseCents) ||
    input.plannedExpenseCents < 0 ||
    !Number.isSafeInteger(input.capitalIntentCents) ||
    input.capitalIntentCents < 0
  ) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const storedPlans = state.extendedSystems?.farmPlan?.plans ?? [];
  const plans =
    storedPlans.length >= MAX_FARM_PLANS
      ? pruneSupersededFarmPlans(storedPlans)
      : storedPlans;
  const current = plans.filter((plan) => plan.yearIndex === clock.yearIndex);
  const previous = current.at(-1);
  if (input.amend === true) {
    if (previous === undefined) {
      return { ok: false, code: 'PRECONDITION_FAILED' };
    }
  } else if (previous !== undefined) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  if (plans.length >= MAX_FARM_PLANS) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const acreage: Record<string, number> = {};
  for (const [key, value] of Object.entries(input.acreageByEnterprise ?? {})) {
    if (!Number.isFinite(value) || value < 0 || key.length === 0) {
      return { ok: false, code: 'VALIDATION_ERROR' };
    }
    acreage[key] = value;
  }
  const nextIdSuffix =
    current.reduce((max, plan) => {
      const suffix = Number(plan.id.slice(plan.id.lastIndexOf('-') + 1));
      return Number.isSafeInteger(suffix) && suffix > max ? suffix : max;
    }, 0) + 1;
  const plan: FarmPlan = {
    id: `FARMPLAN-${clock.yearIndex}-${nextIdSuffix}`,
    yearIndex: clock.yearIndex,
    filedYearIndex: clock.yearIndex,
    filedDay: clock.day,
    plannedRevenueCents: input.plannedRevenueCents,
    plannedExpenseCents: input.plannedExpenseCents,
    capitalIntentCents: input.capitalIntentCents,
    acreageByEnterprise: acreage,
    ...(previous === undefined
      ? {}
      : {
          revision: (previous.revision ?? 0) + 1,
          supersedes: previous.id,
        }),
    ...(input.note === undefined ? {} : { note: input.note.slice(0, 500) }),
  };
  return {
    ok: true,
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        farmPlan: { plans: [...plans, plan] },
      },
    },
    data: { plan, budget: farmPlanBudget(plan) },
  };
}

/** Actual ledger figures over a plan's crop year, plus the payable wall. */
export interface FarmPlanVariance {
  readonly planId: string;
  readonly actualRevenueCents: number;
  readonly actualExpenseCents: number;
  readonly revenueVarianceCents: number;
  readonly expenseVarianceCents: number;
  readonly marginVarianceCents: number;
  readonly upcomingObligationCents: number;
  readonly equityCents: number;
}

/** Compares a filed plan with realised ledger results for its year. */
export function farmPlanVariance(
  state: FarmState,
  planId: string,
): FarmPlanVariance | null {
  const plan = state.extendedSystems?.farmPlan?.plans.find(
    (entry) => entry.id === planId,
  );
  if (plan === undefined) return null;
  const absoluteDay = (year: number, day: number): number => year * 365 + day;
  const from = absoluteDay(plan.yearIndex, 1) - 1;
  const to = absoluteDay(plan.yearIndex, 365) - 1;
  const report = buildFinancialReport(state, {
    fromAbsoluteDay: from,
    toAbsoluteDay: to,
  });
  const obligations = upcomingObligationItems(state, 30);
  const balance = buildBalanceSheetReport(state.ledger);
  const revenueVarianceCents = report.revenueCents - plan.plannedRevenueCents;
  const expenseVarianceCents = report.expensesCents - plan.plannedExpenseCents;
  return {
    planId,
    actualRevenueCents: report.revenueCents,
    actualExpenseCents: report.expensesCents,
    revenueVarianceCents,
    expenseVarianceCents,
    marginVarianceCents: revenueVarianceCents - expenseVarianceCents,
    upcomingObligationCents: obligations.totalCents,
    equityCents: balance.equityCents,
  };
}

/** Latest filed plan for a year, if any. */
export function latestFarmPlan(
  state: FarmState,
  yearIndex: number = state.clock.yearIndex,
): FarmPlan | undefined {
  const plans = (state.extendedSystems?.farmPlan?.plans ?? []).filter(
    (plan) => plan.yearIndex === yearIndex,
  );
  const supersededIds = new Set(
    plans
      .map((plan) => plan.supersedes)
      .filter((id): id is string => id !== undefined),
  );
  const current = plans.filter((plan) => !supersededIds.has(plan.id));
  return (current.length > 0 ? current : plans).reduce<FarmPlan | undefined>(
    (latest, plan) =>
      latest === undefined || (plan.revision ?? 0) > (latest.revision ?? 0)
        ? plan
        : latest,
    undefined,
  );
}

/** Alert when the current year has no filed whole-farm plan. */
export function farmPlanAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
}[] {
  const current = latestFarmPlan(state);
  if (current === undefined) {
    return [
      {
        id: 'farmplan:unfiled',
        kind: 'event',
        message: `No whole-farm plan filed for year ${state.clock.yearIndex}`,
        severity: 'medium',
      },
    ];
  }
  if (current.supersedes === undefined) return [];
  return [
    {
      id: 'farmplan:amended',
      kind: 'event',
      message: `Whole-farm plan amended on day ${current.filedDay} (revision ${current.revision ?? 1})`,
      severity: 'low',
    },
  ];
}
