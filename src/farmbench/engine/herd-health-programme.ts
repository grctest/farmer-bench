/**
 * Preventive herd-health programmes and diagnostics.
 *
 * Programmes are optional per-herd schedules; diagnostics are paid, skill-gated
 * actions that record bounded results. Herds without a programme are untouched,
 * so standard runs keep their existing state and hashes.
 */
import { calendarDateFromRunDay } from '../core/calendar.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import { ANTIBIOTIC_WITHDRAWAL_DAYS } from './calibrated-livestock.ts';
import { type CareTask, recordCareTask } from './care.ts';
import type { SimClock } from './clock.ts';
import { MILK_SCC_THRESHOLDS, mastitisSccUplift } from './dairy-operations.ts';
import { herdWorkFor } from './herd-work.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { vaccinateHerd } from './livestock-disease.ts';
import { recordTreatment } from './livestock-health.ts';
import { FEC_VALID_DAYS } from './livestock-husbandry.ts';
import { powerAvailable } from './power-system.ts';
import type { HealthTaskRecord, HerdState } from './state/herd-state.ts';
import type { FarmState } from './state/types.ts';
import { vaccineEfficacy } from './vaccine-efficacy.ts';

// @lat: [[livestock-systems#Livestock systems#Preventive herd health]]
/** Published preventive-health tasks with provisional costs and intervals. */
export const HEALTH_TASKS = {
  vaccinate: {
    costCents: 2500,
    minSkill: 0.4,
    intervalDays: 365,
    diagnostic: false,
    pathogen: 'respiratory',
  },
  preg_check: {
    costCents: 1800,
    minSkill: 0.6,
    intervalDays: 60,
    diagnostic: true,
  },
  lameness_score: {
    costCents: 900,
    minSkill: 0.5,
    intervalDays: 30,
    diagnostic: true,
  },
  fec: {
    costCents: 1200,
    minSkill: 0.5,
    // A FEC result is decision-valid for FEC_VALID_DAYS, so the programme
    // re-tests at that interval instead of leaving a stale window.
    intervalDays: FEC_VALID_DAYS,
    diagnostic: true,
  },
  scc: {
    costCents: 800,
    minSkill: 0.6,
    intervalDays: 30,
    diagnostic: true,
  },
} as const;

/** One preventive-health task id. */
export type HealthTaskKind = keyof typeof HEALTH_TASKS;

export const HEALTH_TASK_CARE_TASK: Readonly<Record<HealthTaskKind, CareTask>> =
  {
    vaccinate: 'vaccinate',
    preg_check: 'inspect',
    lameness_score: 'foot_trim',
    fec: 'deworm',
    scc: 'inspect',
  };

/** Credential a hired hand needs for vaccination and pregnancy checks. */
export const VET_ASSISTANT_CERTIFICATION = 'vet_assistant';

/** Upper bound on retained health tasks per herd. */
export const MAX_HEALTH_TASKS_PER_HERD = 12;

/** True when a string names a published preventive-health task. */
export function isHealthTaskKind(value: string): value is HealthTaskKind {
  return Object.hasOwn(HEALTH_TASKS, value);
}

/** Result of a health-programme action. */
export type HealthResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly herdId: string;
        readonly kind: HealthTaskKind;
        readonly result?: number;
        readonly scc?: number;
        readonly mastitis?: boolean;
        readonly vaccineEfficacy?: number;
        readonly vaccineEffective?: boolean;
      };
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly nextDueDay?: number;
      /** Crop-year index of the next due day, so a year-boundary projection is not lost. */
      readonly nextDueYearIndex?: number;
      /** Calendar date of the next due day, projected through `calendarDateFromRunDay`. */
      readonly nextDueDate?: { readonly month: number; readonly day: number };
    };

/** Absolute day used for due-date comparisons. */
function absoluteDay(yearIndex: number, day: number): number {
  return yearIndex * 365 + day;
}

/** Adds or reschedules one task on a herd's preventive-health programme. */
export function scheduleHealthProgramme(
  state: FarmState,
  herdId: string,
  kind: HealthTaskKind,
  clock: SimClock,
): HealthResult {
  const index = state.livestock.findIndex(
    (candidate) => candidate.id === herdId,
  );
  const herd = state.livestock[index];
  if (herd === undefined) return { ok: false, code: 'UNKNOWN_HERD' };
  const profile = HEALTH_TASKS[kind];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_TASK' };
  const tasks = herd.healthProgramme?.tasks ?? [];
  const existing = tasks.find((task) => task.kind === kind);
  if (existing === undefined && tasks.length >= MAX_HEALTH_TASKS_PER_HERD) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const record: HealthTaskRecord = {
    id: `HP-${herdId}-${kind}`,
    kind,
    dueYearIndex: clock.yearIndex,
    // A newly scheduled task is due now; the interval governs repeats.
    dueDay: clock.day,
    status: 'scheduled',
    ...(existing?.lastDoneDay === undefined
      ? {}
      : {
          lastDoneDay: existing.lastDoneDay,
          lastDoneYearIndex: existing.lastDoneYearIndex,
        }),
    ...(existing?.result === undefined ? {} : { result: existing.result }),
  };
  const livestock = [...state.livestock];
  livestock[index] = {
    ...herd,
    healthProgramme: {
      tasks:
        existing === undefined
          ? [...tasks, record]
          : tasks.map((task) => (task.kind === kind ? record : task)),
    },
  };
  return {
    ok: true,
    state: { ...state, livestock },
    data: { herdId, kind },
  };
}

/**
 * Records a directly-purchased diagnostic outcome on the herd programme so
 * paid readouts are durable and readable by get_herd_health_status without a
 * second charge. Keeps the 12-task cap and `HealthTaskRecord` vocabulary
 * identical to scheduleHealthProgramme so livestock invariants stay satisfied.
 */
export function recordHealthTaskOutcome(
  state: FarmState,
  herdId: string,
  kind: HealthTaskKind,
  result: number,
  clock: SimClock,
): HealthResult {
  const index = state.livestock.findIndex(
    (candidate) => candidate.id === herdId,
  );
  const herd = state.livestock[index];
  if (herd === undefined) return { ok: false, code: 'UNKNOWN_HERD' };
  const tasks = herd.healthProgramme?.tasks ?? [];
  const existing = tasks.find((task) => task.kind === kind);
  if (existing === undefined && tasks.length >= MAX_HEALTH_TASKS_PER_HERD) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const record: HealthTaskRecord = {
    id: `HP-${herdId}-${kind}`,
    kind,
    dueYearIndex: clock.yearIndex,
    dueDay: clock.day,
    status: 'complete',
    lastDoneYearIndex: clock.yearIndex,
    lastDoneDay: clock.day,
    result,
  };
  const livestock = [...state.livestock];
  livestock[index] = {
    ...herd,
    healthProgramme: {
      tasks:
        existing === undefined
          ? [...tasks, record]
          : tasks.map((task) => (task.kind === kind ? record : task)),
    },
  };
  return {
    ok: true,
    state: { ...state, livestock },
    data: { herdId, kind, result },
  };
}

/** Runs one diagnostic/vaccination and records its bounded result. */
export function runHealthDiagnostic(
  state: FarmState,
  herdId: string,
  kind: HealthTaskKind,
  operatorSkill: number,
  clock: SimClock,
  seed: string,
  options: {
    readonly allowEarly?: boolean;
    /** Earned credentials of the named operator; absent means owner/legacy path. */
    readonly certifications?: readonly string[];
  } = {},
): HealthResult {
  const index = state.livestock.findIndex(
    (candidate) => candidate.id === herdId,
  );
  const herd = state.livestock[index];
  if (herd === undefined) return { ok: false, code: 'UNKNOWN_HERD' };
  const profile = HEALTH_TASKS[kind];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_TASK' };
  if (!Number.isFinite(operatorSkill) || operatorSkill < profile.minSkill) {
    return { ok: false, code: 'SKILL_TOO_LOW' };
  }
  if (
    (kind === 'vaccinate' || kind === 'preg_check') &&
    options.certifications !== undefined &&
    !options.certifications.includes(VET_ASSISTANT_CERTIFICATION)
  ) {
    return { ok: false, code: 'CERT_REQUIRED' };
  }
  const tasks = herd.healthProgramme?.tasks ?? [];
  const task = tasks.find((entry) => entry.kind === kind);
  if (task === undefined) return { ok: false, code: 'UNKNOWN_TASK' };
  const now = absoluteDay(clock.yearIndex, clock.day);
  const due = taskIsDue(task, now);
  if (!due.due && options.allowEarly !== true) {
    const lastOrdinal =
      task.status === 'complete' &&
      task.lastDoneYearIndex !== undefined &&
      task.lastDoneDay !== undefined
        ? absoluteDay(task.lastDoneYearIndex, task.lastDoneDay)
        : absoluteDay(task.dueYearIndex, task.dueDay);
    // Absolute day (1-based, day 1 of year 0 is 1) so a year boundary is kept:
    // the old `% 365` projection reported day 55 of the current year instead of
    // the following year's day 55.
    const nextDueOrdinal = lastOrdinal + profile.intervalDays;
    const nextDueYearIndex = Math.floor((nextDueOrdinal - 1) / 365);
    const nextDueDay = ((nextDueOrdinal - 1) % 365) + 1;
    const nextDueDate = calendarDateFromRunDay(nextDueDay);
    return {
      ok: false,
      code: 'TASK_NOT_DUE',
      nextDueDay,
      nextDueYearIndex,
      nextDueDate,
    };
  }
  if (state.finance.cashCents < profile.costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const phase = rngPhaseCoordinate(
    clock.yearIndex,
    'night',
    'health',
    `${herdId}:${kind}`,
  );
  const draw = uniform(seed, 'health.treatment', clock.day, phase, 0);
  const result = profile.diagnostic
    ? Math.round(draw * 100) / 100
    : draw < 0.85
      ? 1
      : 0;
  const updated: HealthTaskRecord = {
    ...task,
    status: 'complete',
    lastDoneYearIndex: clock.yearIndex,
    lastDoneDay: clock.day,
    result,
  };
  const livestock = [...state.livestock];
  let updatedHerd: HerdState = {
    ...herd,
    healthProgramme: {
      tasks: tasks.map((entry) => (entry.kind === kind ? updated : entry)),
    },
  };
  let sccData: { readonly scc: number; readonly mastitis: boolean } | undefined;
  if (kind === 'scc' && herd.speciesId === 'dairy_cow') {
    const measuredScc = Math.round(80 + result * 420);
    const mastitis = measuredScc > MILK_SCC_THRESHOLDS.mastitis;
    const scc = mastitis
      ? mastitisSccUplift(herd.scc ?? measuredScc, 1)
      : measuredScc;
    const treatment = mastitis
      ? recordTreatment(
          herd.id,
          'mastitis',
          clock.ticks,
          Math.round((ANTIBIOTIC_WITHDRAWAL_DAYS.milkDiscardMaxHours / 24) * 4),
          undefined,
          `scc-${clock.yearIndex}-${clock.day}`,
        )
      : undefined;
    sccData = { scc, mastitis };
    updatedHerd = {
      ...updatedHerd,
      scc,
      mastitis: mastitis ? (herd.mastitis ?? 0) + 1 : 0,
      ...(treatment === undefined
        ? {}
        : { treatments: [...(herd.treatments ?? []), treatment] }),
    };
  }
  let vaccineData:
    | {
        readonly vaccineEfficacy: number;
        readonly vaccineEffective: boolean;
        /** Recovery path when the cold chain failed the efficacy roll. */
        readonly enablingTool?: string;
      }
    | undefined;
  let nextState = state;
  if (kind === 'vaccinate' && 'pathogen' in profile) {
    if (state.extendedSystems?.herdWork === undefined) {
      nextState = {
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          herdWork: herdWorkFor(state),
        },
      };
    }
    const efficacy = vaccineEfficacy(nextState);
    const coldChainRoll = uniform(
      seed,
      'health.treatment',
      clock.day,
      rngPhaseCoordinate(
        clock.yearIndex,
        'night',
        'vaccine',
        `${herdId}:${kind}`,
      ),
      0,
    );
    const effective = coldChainRoll < efficacy;
    // A failed cold-chain roll is only actionable if the result names the
    // repair path: power first when the farm is dark, else the herd-work fridge.
    const enablingTool = effective
      ? undefined
      : powerAvailable(nextState)
        ? 'manage_herd_work'
        : 'repair_infrastructure_asset';
    vaccineData = {
      vaccineEfficacy: efficacy,
      vaccineEffective: effective,
      ...(enablingTool === undefined ? {} : { enablingTool }),
    };
    if (effective) {
      updatedHerd = vaccinateHerd(
        updatedHerd,
        profile.pathogen,
        clock,
        efficacy,
      );
    }
  }
  livestock[index] = updatedHerd;
  const stamped = recordCareTask(
    { ...nextState, livestock },
    herdId,
    HEALTH_TASK_CARE_TASK[kind],
    clock,
  );
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Herd health: ${kind} on ${herdId}`,
    [
      {
        accountId: 'veterinary',
        direction: 'debit',
        amountCents: profile.costCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: profile.costCents,
      },
    ],
  );
  const notice = {
    id: uniqueNoticeId(
      `NOTICE-HEALTH-${herdId}-${clock.yearIndex}-${clock.day}-${kind}`,
      state.notices,
    ),
    yearIndex: clock.yearIndex,
    day: clock.day,
    phase: clock.phase,
    code: 'HEALTH_DIAGNOSTIC',
    message: `${kind} on ${herdId}: ${result}`,
  };
  return {
    ok: true,
    state: {
      ...stamped,
      ledger,
      notices: [...state.notices, notice],
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: {
      herdId,
      kind,
      result,
      ...(sccData === undefined
        ? {}
        : { scc: sccData.scc, mastitis: sccData.mastitis }),
      ...(vaccineData ?? {}),
    },
  };
}

/** A scheduled task whose due date has passed. */
export interface DueHealthTask {
  readonly herdId: string;
  readonly kind: HealthTaskKind;
  readonly daysOverdue: number;
}

/** True when one task is due now, including a completed task past its interval. */
export function taskIsDue(
  task: HealthTaskRecord,
  now: number,
): { readonly due: boolean; readonly daysOverdue: number } {
  if (!isHealthTaskKind(task.kind)) return { due: false, daysOverdue: 0 };
  if (task.status === 'complete') {
    if (
      task.lastDoneYearIndex === undefined ||
      task.lastDoneDay === undefined
    ) {
      return { due: false, daysOverdue: 0 };
    }
    const nextDue =
      absoluteDay(task.lastDoneYearIndex, task.lastDoneDay) +
      HEALTH_TASKS[task.kind].intervalDays;
    return now >= nextDue
      ? { due: true, daysOverdue: now - nextDue }
      : { due: false, daysOverdue: 0 };
  }
  const overdue = now - absoluteDay(task.dueYearIndex, task.dueDay);
  return overdue >= 0
    ? { due: true, daysOverdue: overdue }
    : { due: false, daysOverdue: 0 };
}

/** Overdue preventive-health tasks across all herds. */
export function dueHealthTasks(state: FarmState): readonly DueHealthTask[] {
  const now = absoluteDay(state.clock.yearIndex, state.clock.day);
  const due: DueHealthTask[] = [];
  for (const herd of state.livestock) {
    for (const task of herd.healthProgramme?.tasks ?? []) {
      if (!isHealthTaskKind(task.kind)) continue;
      const checked = taskIsDue(task, now);
      if (checked.due) {
        due.push({
          herdId: herd.id,
          kind: task.kind,
          daysOverdue: checked.daysOverdue,
        });
      }
    }
  }
  return due.slice(0, 20);
}

/** Agent-visible alerts for overdue preventive work, each naming its resolution tool. */
export function herdHealthAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool: 'run_herd_diagnostic';
  readonly data: { readonly herdId: string; readonly kind: string };
}[] {
  return dueHealthTasks(state).map((task) => ({
    id: `health:${task.herdId}:${task.kind}`,
    kind: 'event' as const,
    message: `${task.kind} overdue ${task.daysOverdue}d on ${task.herdId}`,
    severity: task.daysOverdue > 30 ? ('high' as const) : ('medium' as const),
    enablingTool: 'run_herd_diagnostic' as const,
    data: { herdId: task.herdId, kind: task.kind },
  }));
}

/** Bounded 0..100 share of scheduled tasks that are complete and in date. */
export function healthProgrammeCoverage(state: FarmState): number {
  const now = absoluteDay(state.clock.yearIndex, state.clock.day);
  let total = 0;
  let done = 0;
  for (const herd of state.livestock) {
    for (const task of herd.healthProgramme?.tasks ?? []) {
      total += 1;
      if (task.status === 'complete' && !taskIsDue(task, now).due) done += 1;
    }
  }
  return total === 0 ? 100 : Math.round((done / total) * 100);
}
