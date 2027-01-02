/** Duty-of-care ledger for livestock: records husbandry actions performed or failed
 * so neglect-as-choice is distinguished from forgetfulness without parsing free text.
 * Effects are opt-in: a herd with no ledger is not retroactively punished. */
import { groupBy } from 'remeda';
import { compareCodeUnits } from '../core/canonical.ts';
import type { SimClock } from './clock.ts';
import { droughtActiveForState } from './events.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { allDuties } from './lifecycle-chains.ts';
import {
  DAILY_FEED_KG_PER_HEAD,
  DAILY_WATER_L_PER_HEAD,
} from './livestock-constants.ts';
import {
  DEFAULT_ALERT_DAILY_FEED_KG_PER_HEAD,
  DEFAULT_ALERT_DAILY_WATER_L_PER_HEAD,
  LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER,
} from './livestock-reserves.ts';
import type { CareTaskRecord, FarmState, HerdState } from './state/types.ts';

/** Husbandry actions accepted by `husbandry_task`. */
export const CARE_TASKS = [
  'feed',
  'water',
  'bedding',
  'clean',
  'pen_cleaning',
  'ventilation',
  'move_herd',
  'vaccinate',
  'deworm',
  'foot_trim',
  'shear',
  'inspect',
  'vet',
  'dispose',
  'milking',
  'tank_check',
  'breeding',
  'pond',
  'flower_cut',
  'quarantine_check',
] as const;

/** Named care task variant used across care. */
export type CareTask = (typeof CARE_TASKS)[number];

/**
 * Maps a published `careStatus` due reason onto the `husbandry_task` action
 * that clears it, so an agent can feed a readiness `due` string straight into
 * the tool without guessing the task vocabulary.
 */
export const CARE_REASON_TASK: Readonly<Record<string, CareTask>> = {
  feed_reserve_empty: 'feed',
  feed_reserve_low: 'feed',
  water_reserve_empty: 'water',
  water_reserve_low: 'water',
  pen_cleaning_due: 'pen_cleaning',
  inspection: 'inspect',
  vet: 'vet',
  bedding: 'bedding',
  feed: 'feed',
  water: 'water',
};

/** Resolves a published care reason (or task word) to its husbandry task. */
export function careTaskForReason(reason: string): CareTask | undefined {
  return isCareTask(reason) ? reason : CARE_REASON_TASK[reason];
}

/** Species whose welfare needs a dry lying area in cold weather. */
const BEDDING_SENSITIVE_SPECIES: ReadonlySet<string> = new Set([
  'sheep',
  'beef_cow_calf',
  'dairy_cow',
  'layer',
]);

/** Structured care task spec exchanged between care callers. */
export interface CareTaskSpec {
  readonly label: string;
  readonly hours: number;
  readonly costCents: number;
  readonly healthDelta: number;
  /** Lifecycle-chain duty this task satisfies, when one exists. */
  readonly dutyId?: string;
  /** Ledger account charged for the bound crew hours (wages, not supplies). */
  readonly wageAccount?: string;
}

// @lat: [[community-welfare#Community and welfare#Animal care]]
/** Published time/cost/health outcome for each husbandry action. */
export const CARE_TASK_SPECS: Readonly<Record<CareTask, CareTaskSpec>> = {
  feed: {
    label: 'Feed herd',
    hours: 0.5,
    costCents: 0,
    healthDelta: 0.5,
    dutyId: 'feed-water',
  },
  water: {
    label: 'Check and refill water',
    hours: 0.25,
    costCents: 0,
    healthDelta: 0.5,
    dutyId: 'feed-water',
  },
  bedding: {
    label: 'Replace bedding',
    hours: 0.5,
    costCents: 0,
    healthDelta: 0.5,
    dutyId: 'housing',
  },
  clean: { label: 'Clean housing', hours: 1, costCents: 0, healthDelta: 0.5 },
  pen_cleaning: {
    label: 'Clean housing pen (priced per head)',
    hours: 1,
    costCents: 1_200,
    healthDelta: 0.5,
    dutyId: 'housing',
  },
  // Swine confinement chores: ventilation and herd movement bind crew time
  // and stamp the care ledger instead of existing only as direct actions.
  ventilation: {
    label: 'Check and set ventilation',
    hours: 0.25,
    costCents: 0,
    healthDelta: 0.25,
    dutyId: 'housing',
  },
  move_herd: {
    label: 'Move herd',
    hours: 0.5,
    costCents: 0,
    healthDelta: 0,
    dutyId: 'housing',
  },
  vaccinate: {
    label: 'Vaccinate herd',
    hours: 1,
    costCents: 5_000,
    healthDelta: 1,
    dutyId: 'health-withdrawal',
  },
  deworm: {
    label: 'Deworm herd',
    hours: 0.5,
    costCents: 1_500,
    healthDelta: 1,
  },
  foot_trim: {
    label: 'Trim feet',
    hours: 1,
    costCents: 3_000,
    healthDelta: 1,
  },
  shear: {
    label: 'Shear flock',
    hours: 1.5,
    costCents: 2_000,
    healthDelta: 0,
    dutyId: 'growth',
  },
  inspect: {
    label: 'Inspect herd',
    hours: 0.25,
    costCents: 0,
    healthDelta: 0,
    dutyId: 'milk',
  },
  vet: {
    label: 'Routine vet check (routine care; cannot clear disease)',
    hours: 2,
    costCents: 15_000,
    healthDelta: 5,
    dutyId: 'health-withdrawal',
  },
  dispose: {
    label: 'Dispose of dead stock',
    hours: 0.5,
    // The renderer/compost fee is the shared DISPOSAL_METHODS settlement
    // charged by both disposal tools; the chore itself carries no extra fee.
    costCents: 0,
    healthDelta: 0,
  },
  // Dairy chores carry crew hours and a wage account: a 3x milking routine
  // binds more hands (and wages) than a 2x one instead of being free.
  milking: {
    label: 'Milk herd',
    hours: 1,
    costCents: 0,
    healthDelta: 0,
    dutyId: 'milk',
    wageAccount: 'wages',
  },
  tank_check: {
    label: 'Check bulk tank',
    hours: 0.25,
    costCents: 0,
    healthDelta: 0,
    dutyId: 'milk',
    wageAccount: 'wages',
  },
  breeding: {
    label: 'Breeding chore',
    hours: 0.75,
    costCents: 0,
    healthDelta: 0,
    wageAccount: 'wages',
  },
  pond: {
    label: 'Feed, water and inspect a fish pond',
    hours: 1,
    costCents: 500,
    healthDelta: 10,
    dutyId: 'care',
  },
  // Ornamental cutting duty: reserves a flower-cutter hand against the
  // published 4-hour chore block without touching the livestock care ledger.
  flower_cut: {
    label: 'Cut flowers',
    hours: 4,
    costCents: 0,
    healthDelta: 0,
    wageAccount: 'wages',
  },
  // Biosecurity round: verifies a quarantined/standstill herd without minting
  // health, so a moved herd's check is a recorded duty rather than a lazy gate.
  quarantine_check: {
    label: 'Check quarantine and movement standstill',
    hours: 0.25,
    costCents: 0,
    healthDelta: 0,
  },
};

/** Maximum number of recent task records retained per herd. */
export const MAX_CARE_TASK_RECORDS = 20;

// @lat: [[machinery-labor#Machinery, labor, and stores#Worker skill, authority, and standing rosters#Worker skill, specialties, and authority]]
/** Returns true when a string names a supported husbandry action. */
export function isCareTask(value: string): value is CareTask {
  return (CARE_TASKS as readonly string[]).includes(value);
}

/** Ledger expense account for one published care task. */
export const CARE_EXPENSE_ACCOUNTS: Readonly<Record<CareTask, string>> = {
  feed: 'feed',
  water: 'utilities',
  bedding: 'bedding',
  clean: 'repairs',
  pen_cleaning: 'repairs',
  ventilation: 'repairs',
  move_herd: 'wages',
  vaccinate: 'veterinary',
  deworm: 'veterinary',
  foot_trim: 'veterinary',
  shear: 'professional_fees',
  inspect: 'professional_fees',
  vet: 'veterinary',
  dispose: 'losses',
  milking: 'wages',
  tank_check: 'wages',
  breeding: 'wages',
  pond: 'feed',
  flower_cut: 'wages',
  quarantine_check: 'wages',
};

/** Converts a clock to a monotonically increasing day ordinal. */
export function clockOrdinal(clock: SimClock): number {
  return clock.yearIndex * 365 + clock.day;
}

/** Returns a fresh, empty care ledger. */
export function emptyCareState(): {
  readonly recentTasks: readonly CareTaskRecord[];
} {
  return { recentTasks: [] };
}

/**
 * Clears dead individual rows from a herd once the carcass has been retired by
 * a paid disposal. Both disposal paths share this so the deadstock sale gate
 * clears from whichever route the agent used.
 */
export function retireDeadIndividuals(herd: HerdState): HerdState {
  if (herd.individuals === undefined) return herd;
  const living = herd.individuals.filter(
    (animal) => animal.status !== 'dead' && animal.healthStatus !== 'dead',
  );
  if (living.length === herd.individuals.length) return herd;
  return { ...herd, individuals: living };
}

/** True when any care has ever been recorded for the herd. */
export function hasCareLedger(herd: HerdState): boolean {
  return herd.care !== undefined;
}

export type HerdDiagnosticKind = 'bcs' | 'fec' | 'quarantine';

export interface HerdDiagnosticRecord {
  readonly kind: HerdDiagnosticKind;
  readonly value: number;
  readonly basis: string;
  readonly sourceId: string;
  readonly yearIndex: number;
  readonly day: number;
}

declare module './state/herd-care-state.ts' {
  interface HerdCareState {
    readonly diagnostics?: readonly HerdDiagnosticRecord[];
  }
}

export const MAX_HERD_DIAGNOSTICS = 12;

// @lat: [[livestock-systems#Livestock systems#Disease and health]]
export function recordHerdDiagnostic(
  herd: HerdState,
  record: HerdDiagnosticRecord,
): HerdState {
  const prior = herd.care?.diagnostics ?? [];
  if (
    prior.some(
      (item) =>
        item.kind === record.kind &&
        item.yearIndex === record.yearIndex &&
        item.day === record.day &&
        item.sourceId === record.sourceId,
    )
  ) {
    return herd;
  }
  return {
    ...herd,
    care: {
      ...(herd.care ?? emptyCareState()),
      diagnostics: [...prior, record].slice(-MAX_HERD_DIAGNOSTICS),
    },
  };
}

export function recordStateDiagnostics(
  herd: HerdState,
  clock: SimClock,
): HerdState {
  let next = herd;
  const history = herd.conditionScoreHistory ?? [];
  const bcs = history[history.length - 1];
  if (bcs !== undefined && Number.isFinite(bcs)) {
    next = recordHerdDiagnostic(next, {
      kind: 'bcs',
      value: bcs,
      basis: 'conditionScoreHistory',
      sourceId: `BCS-${clock.yearIndex}-${clock.day}`,
      yearIndex: clock.yearIndex,
      day: clock.day,
    });
  }
  const fec = herd.parasiteProgramme?.fecEpg;
  if (fec !== undefined && Number.isFinite(fec)) {
    next = recordHerdDiagnostic(next, {
      kind: 'fec',
      value: fec,
      basis: 'parasiteProgramme.fecEpg',
      sourceId: `FEC-${clock.yearIndex}-${clock.day}`,
      yearIndex: clock.yearIndex,
      day: clock.day,
    });
  }
  if (herd.disease?.quarantined === true) {
    next = recordHerdDiagnostic(next, {
      kind: 'quarantine',
      value: 1,
      basis: `disease:${herd.disease.pathogen}`,
      sourceId: `QUAR-${clock.yearIndex}-${clock.day}`,
      yearIndex: clock.yearIndex,
      day: clock.day,
    });
  }
  return next;
}

export function latestHerdDiagnostics(
  herd: HerdState,
): readonly HerdDiagnosticRecord[] {
  const latest = new Map<HerdDiagnosticKind, HerdDiagnosticRecord>();
  for (const record of herd.care?.diagnostics ?? []) {
    const prior = latest.get(record.kind);
    if (
      prior === undefined ||
      record.yearIndex * 365 + record.day >= prior.yearIndex * 365 + prior.day
    ) {
      latest.set(record.kind, record);
    }
  }
  return [...latest.values()].sort((left, right) =>
    compareCodeUnits(left.kind, right.kind),
  );
}

/** Days since the herd was last fed, or null when never recorded. */
export function daysSinceFed(herd: HerdState, clock: SimClock): number | null {
  return daysSince(herd.care?.lastFedYearIndex, herd.care?.lastFedDay, clock);
}

/** Days since the water was last checked, or null when never recorded. */
export function daysSinceWater(
  herd: HerdState,
  clock: SimClock,
): number | null {
  return daysSince(
    herd.care?.lastWaterCheckYearIndex,
    herd.care?.lastWaterCheckDay,
    clock,
  );
}

/** Days since bedding was last replaced, or null when never recorded. */
export function daysSinceBedding(
  herd: HerdState,
  clock: SimClock,
): number | null {
  const recorded = daysSince(
    herd.care?.lastBeddingYearIndex,
    herd.care?.lastBeddingDay,
    clock,
  );
  if (recorded !== null) return recorded;
  // A herd with no bedding record is stale from arrival: a never-bedded
  // omission must not read cleaner than a bedded-then-neglected herd.
  const arrival = earliestPurchaseOrdinal(herd);
  if (arrival === null) return null;
  const age = clockOrdinal(clock) - arrival;
  return age >= 0 ? age : null;
}

/** Earliest recorded purchase ordinal for a herd, or null when none exists. */
function earliestPurchaseOrdinal(
  herd: Pick<HerdState, 'movements'>,
): number | null {
  let earliest: number | null = null;
  for (const movement of herd.movements ?? []) {
    if (movement.kind !== 'purchase') continue;
    const ordinal = movement.yearIndex * 365 + movement.day;
    if (earliest === null || ordinal < earliest) earliest = ordinal;
  }
  return earliest;
}

export const PEN_CLEANING_INTERVAL_DAYS = 7;

export function penCleaningDueDays(
  herd: HerdState,
  clock: SimClock,
): number | null {
  const days = daysSinceBedding(herd, clock);
  if (days === null || days <= PEN_CLEANING_INTERVAL_DAYS) return null;
  return days - PEN_CLEANING_INTERVAL_DAYS;
}

/** Days since the last vet visit, or null when never recorded. */
export function daysSinceVet(herd: HerdState, clock: SimClock): number | null {
  return daysSince(herd.care?.lastVetYearIndex, herd.care?.lastVetDay, clock);
}

/** Days since the last inspection, or null when never recorded. */
export function daysSinceInspection(
  herd: HerdState,
  clock: SimClock,
): number | null {
  return daysSince(
    herd.care?.lastInspectionYearIndex,
    herd.care?.lastInspectionDay,
    clock,
  );
}

/** Days since the last hoof/foot trim, or null when never recorded. */
export function daysSinceFootTrim(
  herd: HerdState,
  clock: SimClock,
): number | null {
  return daysSince(
    herd.care?.lastFootTrimYearIndex,
    herd.care?.lastFootTrimDay,
    clock,
  );
}

/** Structured care status exchanged between care callers. */
export interface CareStatus {
  readonly herdId: string;
  readonly hasLedger: boolean;
  readonly lastFedDays: number | null;
  readonly lastWaterDays: number | null;
  readonly lastBeddingDays: number | null;
  readonly lastVetDays: number | null;
  readonly lastInspectionDays: number | null;
  readonly lastFootTrimDays: number | null;
  readonly neglected: boolean;
  readonly healthPenaltyPerDay: number;
  readonly reasons: readonly string[];
}

/** Days since the last shearing, or null when never recorded. */
export function daysSinceShear(
  herd: HerdState,
  clock: SimClock,
): number | null {
  return daysSince(
    herd.care?.lastShearYearIndex,
    herd.care?.lastShearDay,
    clock,
  );
}

// @lat: [[livestock#Livestock and apiary#Herds]]
/** Derives staleness and neglect from the stored ledger only. */
export function careStatus(
  herd: HerdState,
  clock: SimClock,
  need?: { readonly feedKg?: number; readonly waterL?: number },
): CareStatus {
  const lastFedDays = daysSinceFed(herd, clock);
  const lastWaterDays = daysSinceWater(herd, clock);
  const lastBeddingDays = daysSinceBedding(herd, clock);
  const lastVetDays = daysSinceVet(herd, clock);
  const lastInspectionDays = daysSinceInspection(herd, clock);
  const lastFootTrimDays = daysSinceFootTrim(herd, clock);
  const reasons: string[] = [];
  let healthPenaltyPerDay = 0;
  if (lastFedDays !== null && lastFedDays > 1) {
    healthPenaltyPerDay += Math.min(2, (lastFedDays - 1) * 0.5);
    reasons.push('feed');
  }
  if (lastWaterDays !== null && lastWaterDays > 1) {
    healthPenaltyPerDay += Math.min(3, (lastWaterDays - 1) * 1);
    reasons.push('water');
  }
  if (lastBeddingDays !== null && lastBeddingDays > 7) {
    healthPenaltyPerDay += 0.25;
    reasons.push('bedding');
  } else if (
    lastBeddingDays === null &&
    BEDDING_SENSITIVE_SPECIES.has(herd.speciesId)
  ) {
    // Never-bedded bedding-sensitive stock has no dry lying record: surface
    // the due bedding work so observable care agrees with winter shortfall.
    reasons.push('bedding');
  }
  if (penCleaningDueDays(herd, clock) !== null)
    reasons.push('pen_cleaning_due');
  if ((herd.healthPct ?? 100) < 70 && lastVetDays !== null && lastVetDays > 7) {
    healthPenaltyPerDay += 0.5;
    reasons.push('vet');
  }
  if (lastInspectionDays !== null && lastInspectionDays > 14) {
    reasons.push('inspection');
  }
  // Reserve gaps are actionable even without a ledger: the starting herds are
  // ledger-less, and a starving herd must still surface due feed/water work.
  // This only widens `reasons`; penalties and `neglected` stay ledger-scoped so
  // state evolution and scored outputs are unchanged.
  const head = Math.max(0, herd.head);
  const feedNeedKg =
    need?.feedKg ??
    head *
      (DAILY_FEED_KG_PER_HEAD[herd.speciesId] ??
        DEFAULT_ALERT_DAILY_FEED_KG_PER_HEAD);
  const waterNeedL =
    need?.waterL ??
    head *
      (DAILY_WATER_L_PER_HEAD[herd.speciesId] ??
        DEFAULT_ALERT_DAILY_WATER_L_PER_HEAD);
  const feedReserveKg = herd.feedReserveKg ?? 0;
  const waterReserveL = herd.waterReserveL ?? 0;
  if (feedReserveKg <= 0) {
    reasons.push('feed_reserve_empty');
  } else if (feedNeedKg > 0 && feedReserveKg + 1e-9 < feedNeedKg) {
    // Lead-time warning: the reserve will not cover the day, so readiness says
    // so before the Night tick starves the herd.
    reasons.push('feed_reserve_low');
  }
  if (waterReserveL <= 0) {
    reasons.push('water_reserve_empty');
  } else if (waterNeedL > 0 && waterReserveL + 1e-9 < waterNeedL) {
    reasons.push('water_reserve_low');
  }
  return {
    herdId: herd.id,
    hasLedger: herd.care !== undefined,
    lastFedDays,
    lastWaterDays,
    lastBeddingDays,
    lastVetDays,
    lastInspectionDays,
    lastFootTrimDays,
    neglected: healthPenaltyPerDay > 0,
    healthPenaltyPerDay: Math.round(healthPenaltyPerDay * 100) / 100,
    reasons,
  };
}

/** True when the herd has a care ledger and has fallen below the duty bar. */
export function herdIsNeglected(herd: HerdState, clock: SimClock): boolean {
  return careStatus(herd, clock).neglected;
}

/**
 * Stale-bedding health debit, separate from feed/water neglect.
 * Purpose: a fed and watered flock still loses condition on bedding older
 * than the published 7-day dry-bedding window (BEDDING_DRY_DAYS).
 * Owner: care ledger; Sync: the 0.25/day rate and 7-day threshold mirror
 * `careStatus`, so observation and the nightly tick cannot disagree.
 */
export function beddingStalenessPenaltyPerDay(
  herd: HerdState,
  clock: SimClock,
): number {
  const days = daysSinceBedding(herd, clock);
  return days !== null && days > 7 ? 0.25 : 0;
}

// @lat: [[finance#Finance and capital#Final finance parity pass#Idempotent settlement and observation parity#Once-only settlement keys]]
/**
 * True when this task already has a record in the current phase tick. Callers
 * that post cash before recording must check this first so a duplicate claim
 * neither pays twice nor credits reserves twice.
 */
export function careTaskClaimedThisTick(
  herd: HerdState,
  task: CareTask,
  clock: SimClock,
): boolean {
  return (herd.care?.recentTasks ?? []).some(
    (record) =>
      record.task === task &&
      record.yearIndex === clock.yearIndex &&
      record.day === clock.day &&
      record.phase === clock.phase,
  );
}

/**
 * True when this task already has a paid record today (any phase). The tick
 * guard above stops a same-tick double claim; this day guard caps recovery
 * gain at one day of aging so a same-day repeat cannot stack health credits
 * and erase multi-day debt.
 */
export function careTaskClaimedThisDay(
  herd: HerdState,
  task: CareTask,
  clock: SimClock,
): boolean {
  return (herd.care?.recentTasks ?? []).some(
    (record) =>
      record.task === task &&
      record.yearIndex === clock.yearIndex &&
      record.day === clock.day,
  );
}

/**
 * True when this herd already received hoof/foot care today through any of
 * the four paths that share the duty: a `foot_trim` care record, a routine
 * `hoof_trim` procedure, or a species `hoof_check` chore. Used to stop
 * cross-path double charging and double care stamps on the same day.
 */
export function footTrimHandledThisDay(
  herd: HerdState,
  clock: SimClock,
): boolean {
  if (careTaskClaimedThisDay(herd, 'foot_trim', clock)) return true;
  const procedureToday = (herd.procedures ?? []).some(
    (record) =>
      record.procedureId === 'hoof_trim' &&
      record.yearIndex === clock.yearIndex &&
      record.day === clock.day,
  );
  if (procedureToday) return true;
  const detail = herd.speciesDetail;
  return (
    detail?.lastHoofCheckYearIndex === clock.yearIndex &&
    detail.lastHoofCheckDay === clock.day
  );
}

/**
 * Records one husbandry action against a herd and applies its direct health
 * effect. Money is posted by the calling tool; this helper never touches cash.
 */
export function recordCareTask(
  state: FarmState,
  herdId: string,
  task: CareTask,
  clock: SimClock = state.clock,
  outcome: { readonly skillFactor?: number } = {},
): FarmState {
  const spec = CARE_TASK_SPECS[task];
  const index = state.livestock.findIndex(
    (candidate) => candidate.id === herdId,
  );
  if (index < 0) {
    return state;
  }
  const herd = state.livestock[index];
  if (herd === undefined) {
    return state;
  }
  if (careTaskClaimedThisTick(herd, task, clock)) return state;
  // One paid age-stamp per task per day: a same-day repeat still stamps the
  // ledger but grants no further recovery, so multi-day debt needs multi-day
  // care instead of one repeated chore.
  const alreadyPaidToday = careTaskClaimedThisDay(herd, task, clock);
  const diagnosed =
    task === 'inspect' || task === 'deworm' || task === 'vet'
      ? recordStateDiagnostics(herd, clock)
      : herd;
  const prior = diagnosed.care ?? emptyCareState();
  const record: CareTaskRecord = {
    task,
    yearIndex: clock.yearIndex,
    day: clock.day,
    phase: clock.phase,
  };
  const care = {
    ...prior,
    ...(task === 'feed'
      ? { lastFedYearIndex: clock.yearIndex, lastFedDay: clock.day }
      : {}),
    ...(task === 'water'
      ? {
          lastWaterCheckYearIndex: clock.yearIndex,
          lastWaterCheckDay: clock.day,
        }
      : {}),
    ...(task === 'bedding' || task === 'clean' || task === 'pen_cleaning'
      ? { lastBeddingYearIndex: clock.yearIndex, lastBeddingDay: clock.day }
      : {}),
    ...(task === 'vet' || task === 'vaccinate' || task === 'deworm'
      ? { lastVetYearIndex: clock.yearIndex, lastVetDay: clock.day }
      : {}),
    ...(task === 'inspect' || task === 'quarantine_check'
      ? {
          lastInspectionYearIndex: clock.yearIndex,
          lastInspectionDay: clock.day,
        }
      : {}),
    ...(task === 'foot_trim'
      ? {
          lastFootTrimYearIndex: clock.yearIndex,
          lastFootTrimDay: clock.day,
        }
      : {}),
    ...(task === 'shear'
      ? {
          lastShearYearIndex: clock.yearIndex,
          lastShearDay: clock.day,
        }
      : {}),
    recentTasks: [...prior.recentTasks, record].slice(-MAX_CARE_TASK_RECORDS),
  };
  // A disposal clears one death durably on the movement itself: the bounded
  // care ring cannot be allowed to evict the clearance and resurrect the clock.
  const stamped =
    task === 'dispose' ? markOldestDeathDisposed(diagnosed, clock) : diagnosed;
  const livestock = [...state.livestock];
  livestock[index] = {
    ...stamped,
    care,
    healthPct: Math.min(
      100,
      Math.max(
        0,
        (herd.healthPct ?? 100) +
          (alreadyPaidToday
            ? 0
            : Math.round(
                spec.healthDelta * (outcome.skillFactor ?? 1) * 100,
              ) / 100),
      ),
    ),
  };
  return { ...state, livestock };
}

// @lat: [[scoring#Scoring and benchmark#Settlement trust boundaries]]
/**
 * Book value per credited kilogram of on-farm feed. Care tasks draw from
 * stores already paid for, so the credit keeps reserve quality from falling
 * without inventing a new cash price.
 */
export const CARE_FEED_VALUE_CENTS_PER_KG = 30;

/** Published daily needs an unweighed/unknown-species herd is held to. */
export interface CareReserveNeeds {
  readonly dailyFeedKgPerHead?: number;
  readonly dailyWaterLPerHead?: number;
  /** Inventory lot that backs a feed credit; absent means no value is minted. */
  readonly inventoryLotId?: string;
  /** Full-day feed need (cold/housing adjusted) when the caller resolved one. */
  readonly feedNeedKg?: number;
}

/**
 * Remaining kg a herd needs to reach one day's feed reserve.
 * Purpose: callers gate a feed-care task on the ration lot covering this
 * deficit before stamping the care ledger or charging cash.
 */
export function feedReserveDeficitKg(
  state: FarmState,
  herdId: string,
  needs: CareReserveNeeds = {},
): number {
  const target = state.livestock.find((candidate) => candidate.id === herdId);
  if (target === undefined || target.head <= 0) return 0;
  const feedPerHead = Math.max(
    0,
    needs.dailyFeedKgPerHead ??
      DAILY_FEED_KG_PER_HEAD[target.speciesId] ??
      DEFAULT_ALERT_DAILY_FEED_KG_PER_HEAD,
  );
  const dayNeedKg =
    needs.feedNeedKg ?? Math.round(target.head * feedPerHead * 100) / 100;
  const heldFeedKg = Math.max(0, target.feedReserveKg ?? 0);
  return Math.max(0, dayNeedKg - heldFeedKg);
}

/**
 * Reuses the feed/water reserve crediting of the dedicated livestock actions
 * for daily care tasks. One task credits a full day of the herd's published
 * needs, so a current care ledger can no longer coexist with empty reserves.
 */
export function creditCareReserves(
  state: FarmState,
  herdId: string,
  task: CareTask,
  needs: CareReserveNeeds = {},
): FarmState {
  if (task !== 'feed' && task !== 'water') return state;
  const index = state.livestock.findIndex(
    (candidate) => candidate.id === herdId,
  );
  const target = state.livestock[index];
  if (index < 0 || target === undefined) return state;
  const head = Math.max(0, target.head);
  if (head === 0) return state;
  const waterPerHead = Math.max(
    0,
    needs.dailyWaterLPerHead ??
      DAILY_WATER_L_PER_HEAD[target.speciesId] ??
      DEFAULT_ALERT_DAILY_WATER_L_PER_HEAD,
  );
  const livestock = [...state.livestock];
  if (task === 'water') {
    // Keep at most the current day's need in reserves; public water tasks gate
    // their source before reaching this shared credit path.
    const oneDayWaterL =
      head *
      waterPerHead *
      (droughtActiveForState(state, state.clock)
        ? LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER
        : 1);
    const heldWaterL = Math.max(0, target.waterReserveL ?? 0);
    livestock[index] = {
      ...target,
      waterReserveL:
        Math.round(
          (heldWaterL + Math.max(0, oneDayWaterL - heldWaterL)) * 100,
        ) / 100,
    };
    return { ...state, livestock };
  }
  // Feed value is inventory-backed: an unbacked care task cannot mint NAV.
  const feedPerHead = Math.max(
    0,
    needs.dailyFeedKgPerHead ??
      DAILY_FEED_KG_PER_HEAD[target.speciesId] ??
      DEFAULT_ALERT_DAILY_FEED_KG_PER_HEAD,
  );
  const dayNeedKg =
    needs.feedNeedKg ?? Math.round(head * feedPerHead * 100) / 100;
  const heldFeedKg = Math.max(0, target.feedReserveKg ?? 0);
  // Top the reserve up to the day's need the Night tick will consume, instead
  // of adding a baseline day on top of whatever is already held.
  const wantKg = Math.max(0, dayNeedKg - heldFeedKg);
  const lotIndex = state.inventory.findIndex(
    (candidateLot) =>
      candidateLot.id === needs.inventoryLotId && candidateLot.unit === 'kg',
  );
  const lot = state.inventory[lotIndex];
  if (lot === undefined || !(wantKg > 0) || lot.quantity + 1e-9 < wantKg) {
    return state;
  }
  // Inventory quantities are whole kilograms; take the ceiling so the reserve
  // fully covers the need without breaking the non-negative integer invariant.
  const takenKg = Math.ceil(Math.min(lot.quantity, wantKg));
  const takenCents =
    lot.quantity <= takenKg + 1e-9
      ? lot.valueCents
      : Math.round((lot.valueCents * takenKg) / lot.quantity);
  const inventory = [...state.inventory];
  inventory[lotIndex] = {
    ...lot,
    quantity: lot.quantity - takenKg,
    valueCents: Math.max(0, lot.valueCents - takenCents),
  };
  livestock[index] = {
    ...target,
    feedReserveKg: Math.round((heldFeedKg + takenKg) * 100) / 100,
    feedReserveValueCents: (target.feedReserveValueCents ?? 0) + takenCents,
  };
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Care feed: ${herdId}`,
    [
      { accountId: 'feed', direction: 'debit', amountCents: takenCents },
      { accountId: 'inventory', direction: 'credit', amountCents: takenCents },
    ],
  );
  return {
    ...state,
    inventory,
    livestock,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/** Bounded recent-task log for a herd (empty when no ledger exists). */
export function recentCareTasks(herd: HerdState): readonly CareTaskRecord[] {
  return herd.care?.recentTasks ?? [];
}

/** Days since. */
function daysSince(
  yearIndex: number | undefined,
  day: number | undefined,
  clock: SimClock,
): number | null {
  if (yearIndex === undefined || day === undefined) return null;
  return clockOrdinal(clock) - (yearIndex * 365 + day);
}

/**
 * Pairs death ordinals with later disposal ordinals. One disposal clears only
 * one carcass, so several deaths cannot be erased by a single later task.
 */
export function pairedDisposalClear(
  deathOrdinals: readonly number[],
  disposeOrdinals: readonly number[],
): {
  readonly clearedDeaths: readonly number[];
  readonly remainingDeaths: readonly number[];
} {
  const remaining = [...disposeOrdinals].sort((left, right) => left - right);
  const clearedDeaths: number[] = [];
  const remainingDeaths: number[] = [];
  for (const death of [...deathOrdinals].sort((left, right) => left - right)) {
    const index = remaining.findIndex((ordinal) => ordinal > death);
    if (index < 0) remainingDeaths.push(death);
    else {
      clearedDeaths.push(death);
      remaining.splice(index, 1);
    }
  }
  return { clearedDeaths, remainingDeaths };
}

/** Records a `dispose` care duty so the disposal clock stops compounding. */
export function recordDisposalCareTask(
  state: FarmState,
  herdId: string,
  clock: SimClock,
): FarmState {
  return recordCareTask(state, herdId, 'dispose', clock);
}

/** One death movement still awaiting disposal clearance. */
export interface OutstandingDisposalDeath {
  readonly movementId: string;
  readonly ordinal: number;
}

/**
 * Death movements still awaiting disposal. Durable movement stamps are the
 * authority once any exist; legacy saves without stamps fall back to pairing
 * the bounded care ring so existing recorded clearances still count.
 */
export function outstandingDisposalDeaths(
  herd: Pick<HerdState, 'movements' | 'care'>,
): readonly OutstandingDisposalDeath[] {
  const deaths = (herd.movements ?? []).filter(
    (movement) => movement.kind === 'death',
  );
  if (deaths.length === 0) return [];
  const unstamped: { readonly movementId: string; readonly ordinal: number }[] =
    [];
  const stampOrdinals: number[] = [];
  for (const movement of deaths) {
    if (
      movement.disposedYearIndex !== undefined &&
      movement.disposedDay !== undefined
    ) {
      stampOrdinals.push(
        movement.disposedYearIndex * 365 + movement.disposedDay,
      );
      continue;
    }
    unstamped.push({
      movementId: movement.id,
      ordinal: movement.yearIndex * 365 + movement.day,
    });
  }
  if (unstamped.length === 0) return [];
  // Legacy fallback for stamps-free saves: consume one care-ring disposal per
  // durable stamp first so a stamped death is never counted twice.
  const legacyDisposeOrdinals = (herd.care?.recentTasks ?? [])
    .filter((task) => task.task === 'dispose')
    .map((task) => task.yearIndex * 365 + task.day)
    .sort((left, right) => left - right);
  for (const stamp of stampOrdinals.sort((left, right) => left - right)) {
    const index = legacyDisposeOrdinals.findIndex(
      (ordinal) => ordinal === stamp,
    );
    if (index >= 0) legacyDisposeOrdinals.splice(index, 1);
  }
  const remaining = new Map<number, number>();
  for (const ordinal of pairedDisposalClear(
    unstamped.map((death) => death.ordinal),
    legacyDisposeOrdinals,
  ).remainingDeaths) {
    remaining.set(ordinal, (remaining.get(ordinal) ?? 0) + 1);
  }
  return unstamped.filter((death) => {
    const left = remaining.get(death.ordinal) ?? 0;
    if (left > 0) {
      remaining.set(death.ordinal, left - 1);
      return true;
    }
    return false;
  });
}

/** Stamps the oldest outstanding death movement as disposed at `clock`. */
function markOldestDeathDisposed(herd: HerdState, clock: SimClock): HerdState {
  const movements = herd.movements;
  if (movements === undefined || movements.length === 0) return herd;
  const clockOrdinal = clock.yearIndex * 365 + clock.day;
  let target = -1;
  let targetOrdinal = Number.POSITIVE_INFINITY;
  for (let index = 0; index < movements.length; index += 1) {
    const movement = movements[index];
    if (
      movement === undefined ||
      movement.kind !== 'death' ||
      movement.disposedYearIndex !== undefined
    ) {
      continue;
    }
    const ordinal = movement.yearIndex * 365 + movement.day;
    if (ordinal > clockOrdinal || ordinal >= targetOrdinal) continue;
    target = index;
    targetOrdinal = ordinal;
  }
  if (target < 0) return herd;
  return {
    ...herd,
    movements: movements.map((movement, index) =>
      index === target
        ? {
            ...movement,
            disposedYearIndex: clock.yearIndex,
            disposedDay: clock.day,
          }
        : movement,
    ),
  };
}

/** Aliases for callers that use the longer duty names. */
export const logCareTask = recordCareTask;
/** Shared record husbandry task constant used across care calculations. */
export const recordHusbandryTask = recordCareTask;

/** Maps lifecycle-chain duty ids to the husbandry tasks that satisfy them. */
export function careDutyCoverage(): readonly {
  readonly dutyId: string;
  readonly tasks: readonly CareTask[];
}[] {
  const tasksByDuty = groupBy(
    CARE_TASKS.flatMap((task) => {
      const dutyId = CARE_TASK_SPECS[task].dutyId;
      return dutyId === undefined ? [] : [{ dutyId, task }];
    }),
    (row) => row.dutyId,
  );
  return allDuties()
    .map((duty) => ({
      dutyId: duty.id,
      tasks: (tasksByDuty[duty.id] ?? []).map((row) => row.task),
    }))
    .filter((entry) => entry.tasks.length > 0);
}

/** Structured dam-side calving risk exchanged with observation callers. */
export interface DamDystociaRisk {
  readonly sireWeightKnown: boolean;
  readonly severity: 'routine' | 'watch' | 'severe';
  readonly score: number;
  readonly reasons: readonly string[];
}

/**
 * Crew hours already claimed by recorded care tasks in the clock's current
 * phase. Shared by `husbandry_task` and every other direct chore path so no
 * two callers can each spend the same phase budget.
 */
export function careTaskHoursForPhase(
  state: FarmState,
  clock: SimClock,
): number {
  return state.livestock.reduce(
    (total, candidate) =>
      total +
      (candidate.care?.recentTasks ?? [])
        .filter(
          (record) =>
            record.yearIndex === clock.yearIndex &&
            record.day === clock.day &&
            record.phase === clock.phase,
        )
        .reduce(
          (sum, record) =>
            sum +
            (CARE_TASK_SPECS[record.task as keyof typeof CARE_TASK_SPECS]
              ?.hours ?? 0),
          0,
        ),
    0,
  );
}

/**
 * Dam-side dystocia baseline for bred herds with no recorded sire birth
 * weight. Thin or overconditioned dams, poor health and an unweighed dam
 * raise the risk; a known sire weight stays authoritative on the sire side.
 */
export function damSideDystociaRisk(herd: HerdState): DamDystociaRisk {
  const sireWeightKnown = herd.breedingInputs?.sireBirthWeightKg !== undefined;
  if (sireWeightKnown) {
    return { sireWeightKnown, severity: 'routine', score: 0, reasons: [] };
  }
  const reasons: string[] = [];
  let score = 0;
  const condition = herd.conditionScore;
  if (condition !== undefined) {
    if (condition < 2) {
      score += 0.35;
      reasons.push('thin dam');
    } else if (condition > 4) {
      score += 0.3;
      reasons.push('overconditioned dam');
    }
  }
  const health = herd.healthPct;
  if (health !== undefined && health < 70) {
    score += 0.35;
    reasons.push('dam health below 70');
  }
  if (herd.avgWeightKg === undefined) {
    score += 0.1;
    reasons.push('dam weight unrecorded');
  }
  const severity =
    score >= 0.5 ? 'severe' : score >= 0.25 ? 'watch' : 'routine';
  return {
    sireWeightKnown: false,
    severity,
    score: Math.round(score * 100) / 100,
    reasons,
  };
}
