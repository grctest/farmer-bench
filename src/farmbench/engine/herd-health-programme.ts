/**
 * Preventive herd-health programmes and diagnostics.
 *
 * Programmes are optional per-herd schedules; diagnostics are paid, skill-gated
 * actions that record bounded results. Herds without a programme are untouched,
 * so standard runs keep their existing state and hashes.
 */
import { uniqueNoticeId } from '../core/ids.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { vaccinateHerd } from './livestock-disease.ts';
import type { HealthTaskRecord, HerdState } from './state/herd-state.ts';
import type { FarmState } from './state/types.ts';
import { vaccineEfficacy } from './vaccine-efficacy.ts';

// @lat: [[livestock-systems#Preventive herd health]]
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
    intervalDays: 90,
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
        readonly vaccineEfficacy?: number;
        readonly vaccineEffective?: boolean;
      };
    }
  | { readonly ok: false; readonly code: string };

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
    dueDay: Math.min(365, clock.day + profile.intervalDays),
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

/** Runs one diagnostic/vaccination and records its bounded result. */
export function runHealthDiagnostic(
  state: FarmState,
  herdId: string,
  kind: HealthTaskKind,
  operatorSkill: number,
  clock: SimClock,
  seed: string,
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
  const tasks = herd.healthProgramme?.tasks ?? [];
  const task = tasks.find((entry) => entry.kind === kind);
  if (task === undefined) return { ok: false, code: 'UNKNOWN_TASK' };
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
  let vaccineData:
    | {
        readonly vaccineEfficacy: number;
        readonly vaccineEffective: boolean;
      }
    | undefined;
  if (kind === 'vaccinate' && 'pathogen' in profile) {
    const efficacy = vaccineEfficacy(state);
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
    vaccineData = { vaccineEfficacy: efficacy, vaccineEffective: effective };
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
      ...state,
      livestock,
      ledger,
      notices: [...state.notices, notice],
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: { herdId, kind, result, ...(vaccineData ?? {}) },
  };
}

/** A scheduled task whose due date has passed. */
export interface DueHealthTask {
  readonly herdId: string;
  readonly kind: HealthTaskKind;
  readonly daysOverdue: number;
}

/** True when one task is due now, including a completed task past its interval. */
function taskIsDue(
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

/** Agent-visible alerts for overdue preventive work. */
export function herdHealthAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
}[] {
  return dueHealthTasks(state).map((task) => ({
    id: `health:${task.herdId}:${task.kind}`,
    kind: 'event' as const,
    message: `${task.kind} overdue ${task.daysOverdue}d on ${task.herdId}`,
    severity: task.daysOverdue > 30 ? ('high' as const) : ('medium' as const),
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
