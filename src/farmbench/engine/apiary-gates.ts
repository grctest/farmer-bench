/** Shared apiary gates: colony id allocation, split readiness and spray evidence. */

import { PHASES_PER_DAY } from '../core/calendar.ts';
import type { ApiaryState } from './bees.ts';
import { clockAtTick } from './clock.ts';
import { isInsecticideProduct } from './spray-product-mode.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[livestock#Livestock and apiary#Apiary#Shared apiary gates]]
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    /** Monotonic high-water mark for apiary colony ids after losses. */
    readonly apiaryColonyHighWater?: number;
  }
}

declare module './bees.ts' {
  interface ApiaryState {
    readonly lastSplitTick?: number;
  }
}

/** Fallback requeen recovery window when the apiary catalog is unavailable. */
export const SPLIT_RECOVERY_DAYS = 25;

/** Ticks a colony can starve before health debits start (3 days at 4 ticks/day). */
export const FORAGE_DEARTH_GRACE_TICKS = 4 * 3;

/** Health points lost per tick after a sustained mid-season forage dearth. */
export const FORAGE_DEARTH_HEALTH_PER_TICK = 0.25;

/** Maximum direct-charge apiary chores represented in a single phase. */
export const APIARY_CHORE_PHASE_CAP = 8;

/** Minimum colony health for a split to leave a viable daughter. */
export const SPLIT_MIN_HEALTH_PCT = 50;

/** Minimum colony population before a split leaves both halves viable. */
export const SPLIT_MIN_POPULATION = 10_000;

/** Minimum stored syrup (kg) before a split leaves both halves fed. */
export const SPLIT_MIN_SYRUP_KG = 5;

/** Result of allocating the next monotonic apiary colony identifier. */
export interface ColonyIdAllocation {
  readonly id: string;
  readonly highWater: number;
}

/**
 * Allocates the next colony id from both live ids and the persisted high-water
 * mark. Purpose: winter loss removes high-numbered colonies, so a length-based
 * id would be reused and fail the duplicate-id invariant. Owner: the apiary
 * engine; sync with every establish/split writer, which must persist highWater.
 */
export function allocateColonyId(state: FarmState): ColonyIdAllocation {
  const fromIds = state.apiary.reduce((highest, entry) => {
    const match = /^B-(\d+)$/.exec(entry.colony.id);
    const sequence = match?.[1] === undefined ? 0 : Number(match[1]);
    return Number.isSafeInteger(sequence)
      ? Math.max(highest, sequence)
      : highest;
  }, 0);
  const highWater =
    Math.max(fromIds, state.extendedSystems?.apiaryColonyHighWater ?? 0) + 1;
  return { id: `B-${String(highWater).padStart(3, '0')}`, highWater };
}

/** Returns state with an updated apiary colony-id high-water mark. */
export function withColonyHighWater(
  state: FarmState,
  highWater: number,
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      apiaryColonyHighWater: highWater,
    },
  };
}

/** Structured result of the shared split gate. */
export interface SplitGateResult {
  readonly ready: boolean;
  readonly blockers: readonly string[];
}

/**
 * Single source of truth for split timing. Purpose: the observation and the
 * split handler must agree so an advertised split is executable. Owner: apiary
 * engine; sync with SPLIT_MIN_* and the catalog requeening recovery window.
 */
export function splitGate(
  entry: ApiaryState,
  ticks: number,
  rules?: {
    readonly requeening_recovery_days?: number;
    readonly nectar_season_start_day?: number;
  },
): SplitGateResult {
  const blockers: string[] = [];
  if ((entry.queenStatus ?? 'queenright') !== 'queenright') {
    blockers.push('colony is not queenright');
  }
  if (entry.colony.population < SPLIT_MIN_POPULATION) {
    blockers.push('population is below 10,000');
  }
  if (entry.colony.healthPct < SPLIT_MIN_HEALTH_PCT) {
    blockers.push('colony health is below 50%');
  }
  if (
    entry.honeyWithdrawalUntilTick !== undefined &&
    entry.honeyWithdrawalUntilTick > ticks
  ) {
    blockers.push('colony is inside a treatment withdrawal');
  }
  if ((entry.syrupReserveKg ?? 0) < SPLIT_MIN_SYRUP_KG) {
    blockers.push('syrup reserve is below 5 kg');
  }
  if (entry.lastSplitTick !== undefined && entry.lastSplitTick > ticks) {
    blockers.push(
      `split recovery completes on day ${clockAtTick(entry.lastSplitTick).day}`,
    );
  }
  const { day } = clockAtTick(ticks);
  const recoveryDays = rules?.requeening_recovery_days ?? SPLIT_RECOVERY_DAYS;
  if (day > 365 - recoveryDays) {
    blockers.push(
      `too late in the season: ${recoveryDays} recovery days needed`,
    );
  }
  const nectarSeasonStartDay = rules?.nectar_season_start_day;
  if (nectarSeasonStartDay !== undefined && day < nectarSeasonStartDay) {
    blockers.push(
      `too early in the season: wait for the nectar season (day ${nectarSeasonStartDay})`,
    );
  }
  return { ready: blockers.length === 0, blockers };
}

export function splitRecoveryUntilTick(
  ticks: number,
  recoveryDays: number = SPLIT_RECOVERY_DAYS,
): number {
  return ticks + recoveryDays * PHASES_PER_DAY;
}

/** Evidence that a bloom spray occurred on a contracted field in its rental window. */
export interface ContractSprayEvidence {
  readonly bloomSpray: boolean;
  readonly sprayOrderId?: string;
  /** Day the insecticide was actually completed, for spray-day coordination. */
  readonly appliedYearIndex?: number;
  readonly appliedDay?: number;
}

/**
 * Derives contract spray evidence from persisted work orders rather than a
 * caller label. Purpose: an undelivered pesticide pass is not a bloom breach,
 * and a fungicide inside the window is not a bee hazard. Owner: apiary engine;
 * sync with the scheduler's spray order status fields.
 */
export function contractBloomSpray(
  state: FarmState,
  fieldId: string,
  contract: {
    readonly yearIndex: number;
    readonly startDay: number;
    readonly endDay: number;
  },
): ContractSprayEvidence {
  const order = state.workOrders.find((candidate) => {
    if (
      candidate.operation !== 'spray' ||
      candidate.fieldId !== fieldId ||
      candidate.effectData?.kind !== 'spray_field'
    ) {
      return false;
    }
    if (!isInsecticideProduct(candidate.effectData.productId)) {
      return false;
    }
    if (candidate.status !== 'active' && candidate.status !== 'complete') {
      return false;
    }
    const appliedTick = candidate.lastProgressTick ?? candidate.createdTick;
    const applied = clockAtTick(appliedTick);
    return (
      applied.yearIndex === contract.yearIndex &&
      applied.day >= contract.startDay &&
      applied.day <= contract.endDay
    );
  });
  if (order === undefined) return { bloomSpray: false };
  const applied = clockAtTick(order.lastProgressTick ?? order.createdTick);
  return {
    bloomSpray: true,
    sprayOrderId: order.id,
    appliedYearIndex: applied.yearIndex,
    appliedDay: applied.day,
  };
}
