/**
 * Upkeep ledger and overhead reserve: non-field work is reserved before
 * scheduling, and deferral books debt that later lifts failure rates and
 * haircuts asset value.
 */
import { absoluteRunDay } from '../core/calendar.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import type { SimClock } from './clock.ts';
import { applyEffects } from './effects.ts';
import type { FarmState } from './state/types.ts';

/** Existing routine machinery reserve and deferred-upkeep debt. */
export function upkeepReserve(
  assetValueCents: number,
  rate: number,
  deferred: boolean,
): { reserveCents: number; debtCents: number } {
  if (!Number.isSafeInteger(assetValueCents) || assetValueCents < 0) {
    throw new RangeError('asset value must be a non-negative safe integer');
  }
  if (!Number.isFinite(rate) || rate < 0 || rate > 1) {
    throw new RangeError('upkeep rate must be between 0 and 1');
  }
  if (typeof deferred !== 'boolean') {
    throw new TypeError('deferred must be a boolean');
  }
  const reserveCents = Math.max(0, Math.round(assetValueCents * rate));
  return {
    reserveCents,
    debtCents: deferred ? reserveCents : 0,
  };
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Inputs and upkeep]]
/** Categories deferred-upkeep debt accrues in. */
export const UPKEEP_CATEGORIES = [
  'machinery',
  'structures',
  'land',
  'fences',
  'records',
  'livestock',
  'admin',
] as const;

/** One upkeep debt category. */
export type UpkeepCategory = (typeof UPKEEP_CATEGORIES)[number];

/** Maximum retained rows in the upkeep ledger. */
export const MAX_UPKEEP_ITEMS = 64;

/** Coarse debt level surfaced to the agent; detail comes from an inspection. */
export type UpkeepDebtLevel = 'low' | 'medium' | 'high';

/** Published overhead-reserve rates, hours per unit of load per day. */
export const OVERHEAD_BASE_HOURS_PER_WORKER = 0.5;
/** Shared overhead hours per asset constant used across upkeep calculations. */
export const OVERHEAD_HOURS_PER_ASSET = 0.05;
/** Shared overhead hours per head constant used across upkeep calculations. */
export const OVERHEAD_HOURS_PER_HEAD = 0.001;

/** Peak-season multiplier: planting, harvest and calving need the most overhead. */
export const PEAK_PHASE_MULTIPLIER = 1.5;

/** Phases where the reserve peaks exactly when spare hours are scarcest. */
export const PEAK_UPKEEP_PHASES: readonly string[] = [
  'planting',
  'harvest',
  'calving',
];

/** Inputs the overhead reserve is derived from. */
export interface OverheadReserveInput {
  readonly phase: string;
  readonly workerCount: number;
  readonly assetCount: number;
  readonly livestockHead: number;
}

/**
 * Published overhead reserve in hours per day. It rises with asset count,
 * livestock and the season, and peaks in planting, harvest and calving.
 */
export function overheadReserveHours(input: OverheadReserveInput): number {
  const { phase, workerCount, assetCount, livestockHead } = input;
  for (const [name, value] of Object.entries({
    workerCount,
    assetCount,
    livestockHead,
  })) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(`${name} must be finite and non-negative`);
    }
  }
  const base =
    workerCount * OVERHEAD_BASE_HOURS_PER_WORKER +
    assetCount * OVERHEAD_HOURS_PER_ASSET +
    livestockHead * OVERHEAD_HOURS_PER_HEAD;
  const multiplier = PEAK_UPKEEP_PHASES.includes(phase)
    ? PEAK_PHASE_MULTIPLIER
    : 1;
  return Math.round(base * multiplier * 1000) / 1000;
}

/** Field hours left after the overhead reserve is taken out of capacity. */
export function fieldHoursAvailable(
  totalWorkerHours: number,
  overheadHours: number,
): number {
  assertNonNegative(totalWorkerHours, 'total worker hours');
  assertNonNegative(overheadHours, 'overhead hours');
  return Math.max(
    0,
    Math.round((totalWorkerHours - overheadHours) * 1000) / 1000,
  );
}

/** Reserve accounting test: scheduled field hours never exceed capacity. */
export function reserveAccountingOk(
  scheduledFieldHours: number,
  overheadHours: number,
  totalWorkerHours: number,
): boolean {
  assertNonNegative(scheduledFieldHours, 'scheduled field hours');
  assertNonNegative(overheadHours, 'overhead hours');
  assertNonNegative(totalWorkerHours, 'total worker hours');
  return scheduledFieldHours + overheadHours <= totalWorkerHours + 1e-9;
}

/** Lifecycle status of one upkeep ledger item. */
export type UpkeepStatus = 'due' | 'deferred' | 'done';

/** One row of the upkeep ledger. */
export interface UpkeepItem {
  readonly id: string;
  readonly kind: string;
  readonly category: UpkeepCategory;
  readonly hours: number;
  readonly materialsCostCents: number;
  readonly debtPoints: number;
  readonly consequenceIfDeferred: string;
  readonly dueStartDay: number;
  readonly dueEndDay: number;
  readonly status: UpkeepStatus;
  readonly deferredFromDay?: number;
  /** Crop year the deferral started in; absent on legacy saves. */
  readonly deferredFromYearIndex?: number;
}

/** Reports whether an item's due window covers the requested day. */
export function dueWindowOpen(item: UpkeepItem, day: number): boolean {
  assertInteger(day, 'day');
  return day >= item.dueStartDay && day <= item.dueEndDay;
}

/** Defers an item, recording the clock day and year the debt started running. */
export function deferUpkeepItem(
  item: UpkeepItem,
  day: number,
  yearIndex = 0,
): UpkeepItem {
  assertInteger(day, 'day');
  assertInteger(yearIndex, 'year index');
  if (item.status === 'done') {
    throw new TypeError(`upkeep item ${item.id} is already complete`);
  }
  if (!dueWindowOpen(item, day)) {
    throw new RangeError(
      `upkeep item ${item.id} is outside its due window on day ${day}`,
    );
  }
  return {
    ...item,
    status: 'deferred',
    deferredFromDay: day,
    deferredFromYearIndex: yearIndex,
  };
}

/** Marks an item complete; the debt clock stops accruing for it. */
export function completeUpkeepItem(item: UpkeepItem): UpkeepItem {
  const {
    deferredFromDay: _ignoredDay,
    deferredFromYearIndex: _ignoredYear,
    ...rest
  } = item;
  return { ...rest, status: 'done' };
}

/** Structured input for recording a completed foreman upkeep chore. */
export interface ChoreUpkeepInput {
  readonly id: string;
  readonly kind: string;
  readonly category: UpkeepCategory;
  readonly hours: number;
  readonly clock: SimClock;
}

/**
 * Records a completed facility/fence/chore upkeep item: a named item is
 * completed, a bounded `done` row is created for new work, and no cash posts
 * because assign_task already accrued the wages.
 */
export function recordChoreUpkeep(
  state: FarmState,
  input: ChoreUpkeepInput,
): FarmState {
  const ledger = state.upkeep ?? { items: [] };
  const existing = ledger.items.find((item) => item.id === input.id);
  const item: UpkeepItem =
    existing !== undefined
      ? completeUpkeepItem(existing)
      : {
          id: input.id,
          kind: input.kind,
          category: input.category,
          hours: Math.max(0, input.hours),
          materialsCostCents: 0,
          debtPoints: 0,
          consequenceIfDeferred:
            'deferred upkeep accrues debt and inspection risk',
          dueStartDay: input.clock.day,
          dueEndDay: input.clock.day,
          status: 'done' as const,
        };
  const items =
    existing === undefined
      ? [...ledger.items, item].slice(-24)
      : ledger.items.map((entry) => (entry.id === item.id ? item : entry));
  return { ...state, upkeep: { ...ledger, items } };
}

/** Debt points an item accrues while deferred, weekly and rounded up. */
export function deferredDebtPoints(
  basePoints: number,
  deferredDays: number,
): number {
  assertNonNegative(basePoints, 'base debt points');
  assertInteger(deferredDays, 'deferred days');
  if (deferredDays <= 0) return 0;
  return Math.round(basePoints * Math.ceil(deferredDays / 7));
}

/** Coarse, always-visible debt level for an accumulated point total. */
export function upkeepDebtLevel(points: number): UpkeepDebtLevel {
  assertNonNegative(points, 'debt points');
  if (points < 10) return 'low';
  if (points < 30) return 'medium';
  return 'high';
}

/** Consequences whose probability rises with deferred-upkeep debt. */
export type NeglectConsequence = 'breakdown' | 'escape' | 'inspection_failure';

/** Relative weight each consequence carries per debt point. */
const CONSEQUENCE_WEIGHT: Readonly<Record<NeglectConsequence, number>> = {
  breakdown: 1,
  escape: 0.8,
  inspection_failure: 1.2,
};

/** Probability uplift applied to a neglect consequence, in percentage points. */
export const NEGLECT_UPLIFT_PER_DEBT_POINT = 0.002;

/** Probability uplift from deferred-upkeep debt for one consequence. */
export function neglectUpliftPct(
  debtPoints: number,
  consequence: NeglectConsequence,
): number {
  assertNonNegative(debtPoints, 'debt points');
  const weight = CONSEQUENCE_WEIGHT[consequence];
  if (weight === undefined) {
    throw new RangeError(`unknown neglect consequence: ${consequence}`);
  }
  const uplift = debtPoints * NEGLECT_UPLIFT_PER_DEBT_POINT * weight;
  return Math.round(Math.min(0.5, uplift) * 10_000) / 10_000;
}

/** Valuation haircut applied to an asset carrying deferred-upkeep debt. */
export const ASSET_DEBT_HAIRCUT_PER_DEBT_POINT = 0.001;

/** Asset-valuation haircut from accumulated debt on the asset. */
export function assetDebtHaircutPct(debtPoints: number): number {
  assertNonNegative(debtPoints, 'debt points');
  const haircut = debtPoints * ASSET_DEBT_HAIRCUT_PER_DEBT_POINT;
  return Math.round(Math.min(0.3, haircut) * 10_000) / 10_000;
}

/** What deferring one item buys today and costs later. */
export interface DeferralTradeoff {
  /** Field hours returned to the schedule immediately. */
  readonly fieldHoursGained: number;
  /** Extra expected cost booked by leaving the item undone. */
  readonly expectedExtraCostCents: number;
  readonly debtPointsAccrued: number;
}

/**
 * Deferral trade-off: the hours come back now, and the materials cost plus the
 * expected consequence cost arrives later. The negative sign on expected cost
 * keeps the "later" leg explicit rather than free.
 */
export function deferralTradeoff(
  item: UpkeepItem,
  deferredDays: number,
): DeferralTradeoff {
  assertNonNegative(deferredDays, 'deferred days');
  const weeks = Math.max(1, Math.ceil(deferredDays / 7));
  return {
    fieldHoursGained: item.hours,
    expectedExtraCostCents: Math.round(
      item.materialsCostCents * (1 + 0.1 * (weeks - 1)) +
        item.debtPoints * weeks * 100,
    ),
    debtPointsAccrued: deferredDebtPoints(item.debtPoints, deferredDays),
  };
}

/**
 * Sums ledger items into per-category debt totals. Only deferred items carry
 * debt: an item that is done never accrues, and an item still inside its due
 * window has not started the clock. When `currentDay` is supplied, deferred
 * items whose due window still covers that day are excluded from accrual.
 */
export function upkeepDebtByCategory(
  items: readonly UpkeepItem[],
  currentDay?: number,
): Record<UpkeepCategory, number> {
  const totals = Object.fromEntries(
    UPKEEP_CATEGORIES.map((category) => [category, 0]),
  ) as Record<UpkeepCategory, number>;
  for (const item of items) {
    if (!(item.category in totals)) {
      throw new RangeError(`unknown upkeep category: ${item.category}`);
    }
    if (item.status !== 'deferred') continue;
    if (currentDay !== undefined && dueWindowOpen(item, currentDay)) continue;
    totals[item.category] += item.debtPoints;
  }
  return totals;
}

/** Coarse per-category debt levels for the detectability surface. */
export function upkeepDebtLevels(
  items: readonly UpkeepItem[],
): Record<UpkeepCategory, UpkeepDebtLevel> {
  const totals = upkeepDebtByCategory(items);
  return Object.fromEntries(
    UPKEEP_CATEGORIES.map((category) => [
      category,
      upkeepDebtLevel(totals[category]),
    ]),
  ) as Record<UpkeepCategory, UpkeepDebtLevel>;
}

/** Assert non negative. */
function assertNonNegative(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be finite and non-negative`);
  }
}

/** Assert integer. */
function assertInteger(value: number, name: string): void {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`${name} must be a safe integer`);
  }
}

/** Weekly accrual rate (cents per debt point) shared with finance upkeep postings. */
export const UPKEEP_ACCRUAL_CENTS_PER_POINT_WEEK = 100;

/**
 * Time-weighted deferred debt: each deferred item accrues by days deferred, so
 * weeks-old deferral costs more than yesterday's. Done and in-window items never
 * accrue. Pure; the finance night hook posts the increment.
 */
export function upkeepTimeWeightedDebtPoints(
  items: readonly UpkeepItem[],
  currentDay: number,
  currentYearIndex = 0,
): number {
  assertInteger(currentDay, 'current day');
  assertInteger(currentYearIndex, 'current year index');
  const currentAbsoluteDay = absoluteRunDay(currentYearIndex, currentDay);
  let total = 0;
  for (const item of items) {
    if (item.status !== 'deferred') continue;
    if (dueWindowOpen(item, currentDay)) continue;
    if (item.deferredFromDay === undefined) continue;
    const fromYearIndex = item.deferredFromYearIndex ?? currentYearIndex;
    const elapsedDays = Math.max(
      0,
      currentAbsoluteDay - absoluteRunDay(fromYearIndex, item.deferredFromDay),
    );
    total += deferredDebtPoints(item.debtPoints, elapsedDays);
  }
  return total;
}

/**
 * Posts only the incremental time-weighted upkeep top-up over the flat base rate,
 * so the two postings never double-count; no-ops leave the state unchanged.
 */
export function postUpkeepTimeWeightedAccrual(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const items = state.upkeep?.items ?? [];
  if (items.length === 0) return state;
  const base = upkeepDebtByCategory(items, clock.day);
  const baseTotal = Object.values(base).reduce(
    (total, points) => total + points,
    0,
  );
  if (baseTotal <= 0) return state;
  const weighted = upkeepTimeWeightedDebtPoints(
    items,
    clock.day,
    clock.yearIndex,
  );
  const incremental = weighted - baseTotal;
  if (incremental <= 0) return state;
  const accrualCents = Math.round(
    (incremental * UPKEEP_ACCRUAL_CENTS_PER_POINT_WEEK) / 7,
  );
  if (accrualCents <= 0) return state;
  const posted = applyEffects(
    state,
    [
      {
        type: 'post',
        memo: 'Upkeep deferred accrual (time-weighted)',
        entries: [
          {
            accountId: 'repairs',
            direction: 'debit',
            amountCents: accrualCents,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: accrualCents,
          },
        ],
      },
    ],
    clock,
  );
  return {
    ...posted,
    notices: [
      ...posted.notices,
      {
        id: uniqueNoticeId(
          `NOTICE-UPKEEP-ACCRUAL-TW-${clock.yearIndex}-${clock.day}`,
          posted.notices,
        ),
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'UPKEEP_DEBT_ACCRUAL',
        message: `Time-weighted deferred upkeep accrues ${accrualCents} cents on ${incremental} incremental debt points`,
      },
    ],
  };
}
