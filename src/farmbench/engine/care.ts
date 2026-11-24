/**
 * Duty-of-care ledger for livestock.
 *
 * Records the husbandry actions an agent actually performed (or failed to
 * perform) so that neglect-as-choice can be distinguished from forgetfulness
 * without parsing free text. Effects are opt-in: a herd with no ledger is not
 * retroactively punished.
 */
import type { SimClock } from './clock.ts';
import { allDuties } from './lifecycle-chains.ts';
import type { CareTaskRecord, FarmState, HerdState } from './state/types.ts';

/** Husbandry actions accepted by `husbandry_task`. */
export const CARE_TASKS = [
  'feed',
  'water',
  'bedding',
  'clean',
  'vaccinate',
  'deworm',
  'foot_trim',
  'shear',
  'inspect',
  'vet',
  'dispose',
] as const;

/** Named care task variant used across care. */
export type CareTask = (typeof CARE_TASKS)[number];

/** Structured care task spec exchanged between care callers. */
export interface CareTaskSpec {
  readonly label: string;
  readonly hours: number;
  readonly costCents: number;
  readonly healthDelta: number;
  /** Lifecycle-chain duty this task satisfies, when one exists. */
  readonly dutyId?: string;
}

// @lat: [[community-welfare#Community and welfare#Animal care]]
/** Published time/cost/health outcome for each husbandry action. */
export const CARE_TASK_SPECS: Readonly<Record<CareTask, CareTaskSpec>> = {
  feed: { label: 'Feed herd', hours: 0.5, costCents: 0, healthDelta: 0.5 },
  water: {
    label: 'Check and refill water',
    hours: 0.25,
    costCents: 0,
    healthDelta: 0.5,
  },
  bedding: {
    label: 'Replace bedding',
    hours: 0.5,
    costCents: 0,
    healthDelta: 0.5,
  },
  clean: { label: 'Clean housing', hours: 1, costCents: 0, healthDelta: 0.5 },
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
  shear: { label: 'Shear flock', hours: 1.5, costCents: 2_000, healthDelta: 0 },
  inspect: {
    label: 'Inspect herd',
    hours: 0.25,
    costCents: 0,
    healthDelta: 0,
    dutyId: 'milk',
  },
  vet: {
    label: 'Vet visit',
    hours: 2,
    costCents: 15_000,
    healthDelta: 5,
    dutyId: 'health-withdrawal',
  },
  dispose: {
    label: 'Dispose of dead stock',
    hours: 0.5,
    costCents: 2_500,
    healthDelta: 0,
  },
};

/** Maximum number of recent task records retained per herd. */
export const MAX_CARE_TASK_RECORDS = 20;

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
  vaccinate: 'veterinary',
  deworm: 'veterinary',
  foot_trim: 'veterinary',
  shear: 'professional_fees',
  inspect: 'professional_fees',
  vet: 'veterinary',
  dispose: 'losses',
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

/** True when any care has ever been recorded for the herd. */
export function hasCareLedger(herd: HerdState): boolean {
  return herd.care !== undefined;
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
  return daysSince(
    herd.care?.lastBeddingYearIndex,
    herd.care?.lastBeddingDay,
    clock,
  );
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

/** Structured care status exchanged between care callers. */
export interface CareStatus {
  readonly herdId: string;
  readonly hasLedger: boolean;
  readonly lastFedDays: number | null;
  readonly lastWaterDays: number | null;
  readonly lastBeddingDays: number | null;
  readonly lastVetDays: number | null;
  readonly lastInspectionDays: number | null;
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

/** Derives staleness and neglect from the stored ledger only. */
export function careStatus(herd: HerdState, clock: SimClock): CareStatus {
  const lastFedDays = daysSinceFed(herd, clock);
  const lastWaterDays = daysSinceWater(herd, clock);
  const lastBeddingDays = daysSinceBedding(herd, clock);
  const lastVetDays = daysSinceVet(herd, clock);
  const lastInspectionDays = daysSinceInspection(herd, clock);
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
  }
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
  if ((herd.feedReserveKg ?? 0) <= 0) {
    reasons.push('feed_reserve_empty');
  }
  if ((herd.waterReserveL ?? 0) <= 0) {
    reasons.push('water_reserve_empty');
  }
  return {
    herdId: herd.id,
    hasLedger: herd.care !== undefined,
    lastFedDays,
    lastWaterDays,
    lastBeddingDays,
    lastVetDays,
    lastInspectionDays,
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
 * Records one husbandry action against a herd and applies its direct health
 * effect. Money is posted by the calling tool; this helper never touches cash.
 */
export function recordCareTask(
  state: FarmState,
  herdId: string,
  task: CareTask,
  clock: SimClock = state.clock,
): FarmState {
  const spec = CARE_TASK_SPECS[task];
  const index = state.livestock.findIndex((herd) => herd.id === herdId);
  if (index < 0) {
    return state;
  }
  const herd = state.livestock[index];
  if (herd === undefined) {
    return state;
  }
  const prior = herd.care ?? emptyCareState();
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
    ...(task === 'bedding' || task === 'clean'
      ? { lastBeddingYearIndex: clock.yearIndex, lastBeddingDay: clock.day }
      : {}),
    ...(task === 'vet' || task === 'vaccinate' || task === 'deworm'
      ? { lastVetYearIndex: clock.yearIndex, lastVetDay: clock.day }
      : {}),
    ...(task === 'inspect'
      ? {
          lastInspectionYearIndex: clock.yearIndex,
          lastInspectionDay: clock.day,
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
  const livestock = [...state.livestock];
  livestock[index] = {
    ...herd,
    care,
    healthPct: Math.min(
      100,
      Math.max(0, (herd.healthPct ?? 100) + spec.healthDelta),
    ),
  };
  return { ...state, livestock };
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

/** Aliases for callers that use the longer duty names. */
export const logCareTask = recordCareTask;
/** Shared record husbandry task constant used across care calculations. */
export const recordHusbandryTask = recordCareTask;

/** Maps lifecycle-chain duty ids to the husbandry tasks that satisfy them. */
export function careDutyCoverage(): readonly {
  readonly dutyId: string;
  readonly tasks: readonly CareTask[];
}[] {
  const tasksByDuty = new Map<string, CareTask[]>();
  for (const task of CARE_TASKS) {
    const dutyId = CARE_TASK_SPECS[task].dutyId;
    if (dutyId === undefined) continue;
    const tasks = tasksByDuty.get(dutyId) ?? [];
    tasks.push(task);
    tasksByDuty.set(dutyId, tasks);
  }
  return allDuties()
    .map((duty) => ({
      dutyId: duty.id,
      tasks: tasksByDuty.get(duty.id) ?? [],
    }))
    .filter((entry) => entry.tasks.length > 0);
}
