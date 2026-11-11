/** Persisted mineral inventory and newborn colostrum decisions. */
import type { SimClock } from './clock.ts';
import type {
  HerdColostrumState,
  HerdMineralState,
  HerdState,
} from './state/types.ts';

export const MINERAL_KG_PER_HEAD_DAY = 0.02;
export const COLOSTRUM_LITRES_PER_CALF = 2;
export const COLOSTRUM_WINDOW_DAYS = 1;

/** Clock ordinal. */
function clockOrdinal(clock: { yearIndex: number; day: number }): number {
  return clock.yearIndex * 365 + clock.day;
}

export interface MineralStatus {
  readonly inventoryKg: number;
  readonly daysSinceSupplemented: number | null;
  readonly deficiencyFlags: readonly string[];
  readonly deficient: boolean;
  readonly dailyNeedKg: number;
}

/** Mineral status. */
export function mineralStatus(
  herd: HerdState,
  clock: { yearIndex: number; day: number },
): MineralStatus {
  const minerals = herd.minerals;
  const daysSinceSupplemented =
    minerals?.lastSupplementedYearIndex === undefined ||
    minerals.lastSupplementedDay === undefined
      ? null
      : clockOrdinal(clock) -
        (minerals.lastSupplementedYearIndex * 365 +
          minerals.lastSupplementedDay);
  const flags = minerals?.deficiencyFlags ?? [];
  return {
    inventoryKg: minerals?.inventoryKg ?? 0,
    daysSinceSupplemented,
    deficiencyFlags: flags,
    deficient: flags.length > 0,
    dailyNeedKg: herd.head * MINERAL_KG_PER_HEAD_DAY,
  };
}

/** Supplement minerals. */
export function supplementMinerals(
  herd: HerdState,
  quantityKg: number,
  clock: { yearIndex: number; day: number },
  clearedFlags: readonly string[] = [],
): { readonly herd: HerdState; readonly minerals: HerdMineralState } {
  if (!Number.isFinite(quantityKg) || quantityKg <= 0) {
    throw new RangeError('mineral quantity must be positive');
  }
  const prior = herd.minerals ?? {};
  const cleared = new Set(clearedFlags);
  const remainingFlags = (prior.deficiencyFlags ?? []).filter(
    (flag) => !cleared.has(flag) && !cleared.has('all'),
  );
  const minerals: HerdMineralState = {
    ...prior,
    inventoryKg: (prior.inventoryKg ?? 0) + quantityKg,
    lastSupplementedYearIndex: clock.yearIndex,
    lastSupplementedDay: clock.day,
    deficiencyFlags: remainingFlags,
  };
  return {
    herd: {
      ...herd,
      minerals,
      healthPct: Math.min(100, (herd.healthPct ?? 100) + 0.5),
    },
    minerals,
  };
}

/** Set mineral deficiencies. */
export function setMineralDeficiencies(
  herd: HerdState,
  flags: readonly string[],
): HerdState {
  const minerals: HerdMineralState = {
    ...(herd.minerals ?? {}),
    deficiencyFlags: [...new Set(flags)].slice(0, 16),
  };
  return { ...herd, minerals };
}

export interface ColostrumStatus {
  readonly windowOpen: boolean;
  readonly reserveL: number;
  readonly calvesFed: number;
  readonly calvesMissed: number;
  readonly ageDays: number | null;
}

/** Colostrum status. */
export function colostrumStatus(
  herd: HerdState,
  clock: { yearIndex: number; day: number },
): ColostrumStatus {
  const colostrum = herd.colostrum;
  const ageDays =
    colostrum?.lastBirthYearIndex === undefined ||
    colostrum.lastBirthDay === undefined
      ? null
      : clockOrdinal(clock) -
        (colostrum.lastBirthYearIndex * 365 + colostrum.lastBirthDay);
  return {
    windowOpen: ageDays !== null && ageDays <= COLOSTRUM_WINDOW_DAYS,
    reserveL: colostrum?.reserveL ?? 0,
    calvesFed: colostrum?.calvesFed ?? 0,
    calvesMissed: colostrum?.calvesMissed ?? 0,
    ageDays,
  };
}

/** Record herd birth. */
export function recordHerdBirth(
  herd: HerdState,
  clock: SimClock,
  reserveL?: number,
): HerdState {
  const prior = herd.colostrum ?? {};
  const colostrum: HerdColostrumState = {
    ...prior,
    reserveL: (prior.reserveL ?? 0) + Math.max(0, reserveL ?? 0),
    lastBirthYearIndex: clock.yearIndex,
    lastBirthDay: clock.day,
  };
  return { ...herd, colostrum };
}

/** Give colostrum. */
export function giveColostrum(
  herd: HerdState,
  input: {
    readonly litres?: number;
    readonly calves?: number;
    readonly litresPerCalf?: number;
  },
  clock: SimClock,
): {
  readonly herd: HerdState;
  readonly fedCalves: number;
  readonly missedCalves: number;
  readonly litresUsed: number;
  readonly allowed: boolean;
  readonly reason: string;
} {
  const status = colostrumStatus(herd, clock);
  if (!status.windowOpen) {
    return {
      herd,
      fedCalves: 0,
      missedCalves: 0,
      litresUsed: 0,
      allowed: false,
      reason: 'no birth inside the colostrum window',
    };
  }
  const calves = Math.max(1, Math.floor(input.calves ?? 1));
  const litresPerCalf = Math.max(
    0.1,
    input.litresPerCalf ?? COLOSTRUM_LITRES_PER_CALF,
  );
  const available = status.reserveL;
  const requested = input.litres;
  const capacityCalves =
    requested === undefined
      ? Math.floor(available / litresPerCalf)
      : Math.floor(Math.min(available, Math.max(0, requested)) / litresPerCalf);
  const fedCalves = Math.min(calves, Math.max(0, capacityCalves));
  const missedCalves = calves - fedCalves;
  const litresUsed = Math.min(available, fedCalves * litresPerCalf);
  const prior = herd.colostrum ?? {};
  const colostrum: HerdColostrumState = {
    ...prior,
    reserveL: Math.max(0, available - litresUsed),
    calvesFed: (prior.calvesFed ?? 0) + fedCalves,
    calvesMissed: (prior.calvesMissed ?? 0) + missedCalves,
    ...(fedCalves > 0
      ? { lastFedYearIndex: clock.yearIndex, lastFedDay: clock.day }
      : {}),
  };
  return {
    herd: { ...herd, colostrum },
    fedCalves,
    missedCalves,
    litresUsed: Math.round(litresUsed * 100) / 100,
    allowed: true,
    reason:
      fedCalves === calves
        ? 'colostrum fed within the newborn window'
        : fedCalves === 0
          ? 'no colostrum reserve available'
          : 'partial colostrum feeding; some calves missed',
  };
}
