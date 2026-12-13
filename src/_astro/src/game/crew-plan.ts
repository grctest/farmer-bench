import type { EntityRecordView } from '@/api/types.ts';
import type { CalendarDay } from '@/components/common/game-ui';
import type { ContractorDeskView } from './desk-views';
import { asRecord } from './format';

type Facts = Readonly<Record<string, unknown>>;

const CONTRACTOR_SERVICES = [
  'spraying',
  'combineHarvest',
  'till',
  'drill',
] as const;

const CLOSED_BOOKING = /cancel|complete|settled|paid|closed/i;
const CLOSED_TASK =
  /done|verified|failed|refused|cancel|complete|closed|settled|archived/i;
const TASK_KIND = /task|duty|assignment|delegation/i;

const ONBOARDING_RAMP_DAYS = 14;
const START_DAY_KEYS = [
  'hiredDay',
  'startDay',
  'employmentStartDay',
  'onboardedDay',
  'startedDay',
  'hireDay',
] as const;

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function finite(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function firstText(facts: Facts, keys: readonly string[]): string | undefined {
  for (const key of keys) {
    const value = text(facts[key]);
    if (value !== undefined) return value;
  }
  return undefined;
}

function firstNumber(
  facts: Facts,
  keys: readonly string[],
): number | undefined {
  for (const key of keys) {
    const value = finite(facts[key]);
    if (value !== undefined) return value;
  }
  return undefined;
}

export interface ContractorQuoteWeekRow {
  readonly weekIndex: number;
  readonly startDay: number;
  readonly rateCentsPerAcre: number;
  readonly remainingCapacityPct: number;
  readonly crewDays?: number;
}

export interface ContractorQuoteTableRow {
  readonly service: string;
  readonly firstWeek: number;
  readonly weeks: readonly ContractorQuoteWeekRow[];
  readonly cheapestWeek?: number;
  readonly nextWeekWithCapacity?: number;
}

/**
 * One row per quoted contractor service, built only from published desk
 * fields. Cheapest week is the lowest quoted rate, earliest week on a tie.
 */
export function contractorQuoteTable(
  view: ContractorDeskView | undefined,
): ContractorQuoteTableRow[] {
  if (view?.quotes === undefined) return [];
  const rows: ContractorQuoteTableRow[] = [];
  for (const service of CONTRACTOR_SERVICES) {
    const quote = view.quotes[service];
    if (quote === undefined) continue;
    const weeks = quote.weeks.map((week) => ({
      weekIndex: week.weekIndex,
      startDay: week.weekIndex * 7 + 1,
      rateCentsPerAcre: week.quotedRateCents,
      remainingCapacityPct: week.remainingCapacityPct,
      ...(week.availableCrewDays === undefined &&
      week.poolCrewDays === undefined
        ? {}
        : { crewDays: week.availableCrewDays ?? week.poolCrewDays }),
    }));
    let cheapestWeek: number | undefined;
    let cheapestRate: number | undefined;
    for (const week of weeks) {
      if (cheapestRate === undefined || week.rateCentsPerAcre < cheapestRate) {
        cheapestWeek = week.weekIndex;
        cheapestRate = week.rateCentsPerAcre;
      }
    }
    const nextWeek = finite(quote.nextWeekWithCapacity);
    rows.push({
      service,
      firstWeek: quote.firstWeek,
      weeks,
      ...(cheapestWeek === undefined ? {} : { cheapestWeek }),
      ...(nextWeek === undefined ? {} : { nextWeekWithCapacity: nextWeek }),
    });
  }
  return rows;
}

function bookingSpan(
  booking: ContractorDeskView['bookings'][number],
): { start: number; end: number } | undefined {
  if (CLOSED_BOOKING.test(booking.status ?? '')) return undefined;
  if (finite(booking.weekIndex) !== undefined) {
    const start = (booking.weekIndex as number) * 7 + 1;
    return { start, end: start + 6 };
  }
  return finite(booking.dueDay) === undefined
    ? undefined
    : { start: booking.dueDay, end: booking.dueDay };
}

/**
 * CalendarDays for the shared CalendarStrip. A day is booked when an open
 * booking overlaps it, otherwise open while the quoted week still has crew
 * capacity. Days with neither stay unmarked.
 */
export function contractorCapacityDays(
  view: ContractorDeskView | undefined,
  currentDay: number,
  length = 14,
): CalendarDay[] {
  if (view === undefined) return [];
  const spans = view.bookings
    .map(bookingSpan)
    .filter(
      (span): span is { start: number; end: number } => span !== undefined,
    );
  const weekCapacity = new Map<number, number>();
  for (const service of CONTRACTOR_SERVICES) {
    const quote = view.quotes?.[service];
    if (quote === undefined) continue;
    for (const week of quote.weeks) {
      const previous = weekCapacity.get(week.weekIndex) ?? 0;
      weekCapacity.set(
        week.weekIndex,
        Math.max(previous, week.remainingCapacityPct),
      );
    }
  }
  return Array.from({ length: Math.max(0, length) }, (_unused, offset) => {
    const day = currentDay + offset;
    const week = Math.floor((day - 1) / 7);
    const booked = spans.some((span) => day >= span.start && day <= span.end);
    const capacity =
      weekCapacity.get(week) ?? view.bookingsRemainingCapacityPct ?? 0;
    const marker = booked ? 'booked' : capacity > 0 ? 'open' : undefined;
    return {
      day,
      label: `D${day}`,
      ...(marker === undefined
        ? {}
        : {
            marker,
            tone: booked ? ('danger' as const) : ('success' as const),
          }),
    };
  });
}

export interface WorkerRosterRow {
  readonly id: string;
  readonly name: string;
  readonly role?: string;
  readonly skill?: number;
  readonly wageCentsPerHour: number;
  readonly fatigue: number;
  readonly flags: readonly string[];
}

/** Employed workers with the availability flags the engine publishes. */
export function workerRoster(workers: readonly unknown[]): WorkerRosterRow[] {
  return workers.map((raw, index) => {
    const record = asRecord(raw);
    const id =
      firstText(record, ['workerId', 'worker_id', 'id']) ??
      `worker-${index + 1}`;
    const role = text(record['role']);
    const flags: string[] = [];
    if (record['injured'] === true || record['injury'] !== undefined) {
      flags.push('injured');
    }
    if (record['ill'] === true || record['illness'] !== undefined) {
      flags.push('ill');
    }
    const leave = firstNumber(record, ['timeOffDays']);
    if (leave !== undefined && leave > 0) flags.push(`leave ${leave}d`);
    const skill = finite(record['skill']);
    return {
      id,
      name: text(record['name']) ?? id,
      ...(role === undefined ? {} : { role }),
      ...(skill === undefined ? {} : { skill }),
      wageCentsPerHour:
        firstNumber(record, ['wageCentsPerHour', 'hourlyWageCents']) ?? 0,
      fatigue: firstNumber(record, ['fatigue']) ?? 0,
      flags,
    };
  });
}

/**
 * Labelled onboarding note inside a 14-day ramp. Returns nothing once the
 * ramp is over or when no employment/start day is published. It is a note,
 * never a wage or skill multiplier.
 */
export function onboardingNote(
  worker: unknown,
  currentDay?: number,
  currentYearIndex?: number,
): string | undefined {
  const record = asRecord(worker);
  const start = firstNumber(record, START_DAY_KEYS);
  const explicitLeft = firstNumber(record, [
    'onboardingDaysLeft',
    'daysUntilOnboarded',
  ]);
  if (explicitLeft !== undefined) {
    return explicitLeft > 0
      ? `ramping up for ${explicitLeft} more days`
      : undefined;
  }
  const elapsedField = firstNumber(record, [
    'daysEmployed',
    'daysSinceHire',
    'daysOnboarded',
  ]);
  if (start === undefined && elapsedField === undefined) return undefined;
  let elapsed = elapsedField;
  if (
    elapsed === undefined &&
    start !== undefined &&
    currentDay !== undefined
  ) {
    const startYear = firstNumber(record, ['hiredYearIndex', 'startYearIndex']);
    const years =
      currentYearIndex === undefined || startYear === undefined
        ? 0
        : Math.max(0, currentYearIndex - startYear);
    elapsed = Math.max(0, years * 365 + currentDay - start);
  }
  if (elapsed === undefined) {
    return `onboarding ramp: ${ONBOARDING_RAMP_DAYS} days from day ${start}`;
  }
  const remaining = Math.max(0, ONBOARDING_RAMP_DAYS - elapsed);
  return remaining > 0 ? `ramping up for ${remaining} more days` : undefined;
}

export interface TaskQueueRow {
  readonly id: string;
  readonly kind: string;
  readonly status?: string;
  readonly workerId?: string;
  readonly dueDay?: number;
  readonly daysLeft?: number;
  readonly priority?: string | number;
}

/** Task, duty, assignment and delegation records with their queue fields. */
export function taskQueue(
  records: readonly EntityRecordView[],
): TaskQueueRow[] {
  return records
    .filter((record) => TASK_KIND.test(record.kind))
    .map((record) => {
      const facts = record.fields ?? {};
      const status = firstText(facts, ['status', 'state']);
      const workerId = firstText(facts, [
        'workerId',
        'worker_id',
        'assigneeId',
        'assignee',
        'operatorId',
        'operator_id',
      ]);
      const dueDay = firstNumber(facts, [
        'dueDay',
        'scheduledDay',
        'startDay',
        'day',
      ]);
      const daysLeft = firstNumber(facts, [
        'daysLeft',
        'daysUntil',
        'daysRemaining',
      ]);
      const rawPriority = facts['priority'];
      const priority =
        typeof rawPriority === 'string' || typeof rawPriority === 'number'
          ? rawPriority
          : undefined;
      return {
        id: record.id,
        kind: record.kind,
        ...(status === undefined ? {} : { status }),
        ...(workerId === undefined ? {} : { workerId }),
        ...(dueDay === undefined ? {} : { dueDay }),
        ...(daysLeft === undefined ? {} : { daysLeft }),
        ...(priority === undefined ? {} : { priority }),
      };
    });
}

export interface AbsenceHint {
  readonly workerId: string;
  readonly workerName: string;
  readonly reason: string;
  readonly taskId: string;
  readonly kind: string;
  readonly status?: string;
  readonly dueDay?: number;
  readonly daysLeft?: number;
  readonly priority?: string | number;
  readonly reassignable: true;
}

function absenceReason(record: Record<string, unknown>): string | undefined {
  const reasons: string[] = [];
  const flags = Array.isArray(record['flags']) ? record['flags'] : [];
  for (const flag of flags) {
    if (typeof flag === 'string' && /injur|ill|leave|absent|sick/i.test(flag)) {
      reasons.push(flag);
    }
  }
  if (reasons.length === 0) {
    if (record['injured'] === true || record['injury'] !== undefined) {
      reasons.push('injured');
    }
    if (record['ill'] === true || record['illness'] !== undefined) {
      reasons.push('ill');
    }
    const leave = firstNumber(record, ['timeOffDays']);
    if (leave !== undefined && leave > 0) reasons.push(`leave ${leave}d`);
  }
  return reasons.length === 0 ? undefined : reasons.join(', ');
}

/**
 * Open tasks held by injured, ill or on-leave workers, listed as
 * reassignable. Empty when every worker is available or holds no open task.
 */
export function absenceHints(
  workers: readonly unknown[],
  tasks: readonly TaskQueueRow[],
): AbsenceHint[] {
  const absent = new Map<string, { name: string; reason: string }>();
  workers.forEach((raw, index) => {
    const record = asRecord(raw);
    const id =
      firstText(record, ['workerId', 'worker_id', 'id']) ??
      `worker-${index + 1}`;
    const reason = absenceReason(record);
    if (reason !== undefined) {
      absent.set(id, { name: text(record['name']) ?? id, reason });
    }
  });
  const hints: AbsenceHint[] = [];
  for (const task of tasks) {
    if (task.workerId === undefined) continue;
    const worker = absent.get(task.workerId);
    if (worker === undefined) continue;
    if (task.status !== undefined && CLOSED_TASK.test(task.status)) continue;
    hints.push({
      workerId: task.workerId,
      workerName: worker.name,
      reason: worker.reason,
      taskId: task.id,
      kind: task.kind,
      ...(task.status === undefined ? {} : { status: task.status }),
      ...(task.dueDay === undefined ? {} : { dueDay: task.dueDay }),
      ...(task.daysLeft === undefined ? {} : { daysLeft: task.daysLeft }),
      ...(task.priority === undefined ? {} : { priority: task.priority }),
      reassignable: true,
    });
  }
  return hints;
}

export const CREW_LEVEL_ORDER = [
  'owner',
  'manager',
  'foreman',
  'specialist',
  'crew',
] as const;

export type CrewLevel = (typeof CREW_LEVEL_ORDER)[number];

export interface CrewHierarchyWorker {
  readonly workerId: string;
  readonly name: string;
  readonly role: string;
}

export interface CrewHierarchyLevel {
  readonly level: CrewLevel;
  readonly workers: readonly CrewHierarchyWorker[];
}

const CREW_LEVEL_MATCHERS: readonly (readonly [CrewLevel, RegExp])[] = [
  ['owner', /owner/i],
  ['manager', /manager/i],
  ['foreman', /foreman/i],
  ['specialist', /specialist/i],
];

/** Classifies a free-form role string into one hierarchy level. */
export function crewLevelFor(role: string): CrewLevel {
  for (const [level, pattern] of CREW_LEVEL_MATCHERS) {
    if (pattern.test(role)) return level;
  }
  return 'crew';
}

function workerIdentity(
  raw: unknown,
  index: number,
): { workerId: string; name: string; role: string } {
  const record = asRecord(raw);
  const workerId =
    firstText(record, ['workerId', 'worker_id', 'id']) ?? `worker-${index + 1}`;
  return {
    workerId,
    name: text(record['name']) ?? workerId,
    role: text(record['role']) ?? 'worker',
  };
}

/**
 * Five fixed levels in seniority order: owner, manager, foreman, specialist
 * and crew. Role words are matched case-insensitively; every other role,
 * including a missing one, is crew. Workers keep their input order per level.
 */
export function crewHierarchy(
  workers: readonly unknown[],
): CrewHierarchyLevel[] {
  const byLevel = new Map<CrewLevel, CrewHierarchyWorker[]>(
    CREW_LEVEL_ORDER.map((level) => [level, []]),
  );
  workers.forEach((raw, index) => {
    const worker = workerIdentity(raw, index);
    byLevel.get(crewLevelFor(worker.role))?.push(worker);
  });
  return CREW_LEVEL_ORDER.map((level) => ({
    level,
    workers: byLevel.get(level) ?? [],
  }));
}

/** Fatigue above this 0-100 value is reported as a coverage gap. */
export const FATIGUE_GAP_THRESHOLD = 70;
/** Morale below this 0-100 value is reported as a coverage gap. */
export const LOW_MORALE_GAP_THRESHOLD = 40;

export type CoverageGapReason =
  | 'injured'
  | 'ill'
  | 'time-off'
  | 'fatigued'
  | 'low-morale';

export interface CoverageGap {
  readonly workerId: string;
  readonly name: string;
  readonly reason: CoverageGapReason;
  readonly detail: string;
}

function daysNote(days: number, label: string): string {
  return `${days} ${label}${days === 1 ? '' : 's'}`;
}

function injuryDetail(record: Record<string, unknown>): string {
  const injury = asRecord(record['injury']);
  const kind = text(injury['kind']);
  const severity = text(injury['severity']);
  const days = finite(injury['daysRemaining']);
  const parts = [kind, severity].filter(
    (part): part is string => part !== undefined,
  );
  const label =
    parts.length === 0 ? 'injury recorded' : `injury (${parts.join(', ')})`;
  return days === undefined
    ? label
    : `${label}, ${daysNote(days, 'day')} remaining`;
}

function illnessDetail(record: Record<string, unknown>): string {
  const illness = asRecord(record['illness']);
  const days = finite(illness['daysRemaining']);
  return days === undefined
    ? 'illness recorded'
    : `illness recorded, ${daysNote(days, 'day')} remaining`;
}

/**
 * One row per reason a worker cannot be counted on. Time off only counts when
 * positive; fatigue must be above FATIGUE_GAP_THRESHOLD and morale below
 * LOW_MORALE_GAP_THRESHOLD, and each detail names its threshold.
 */
export function coverageGaps(workers: readonly unknown[]): CoverageGap[] {
  const gaps: CoverageGap[] = [];
  workers.forEach((raw, index) => {
    const record = asRecord(raw);
    const { workerId, name } = workerIdentity(raw, index);
    const add = (reason: CoverageGapReason, detail: string): void => {
      gaps.push({ workerId, name, reason, detail });
    };
    if (record['injured'] === true || record['injury'] !== undefined) {
      add('injured', injuryDetail(record));
    }
    if (record['ill'] === true || record['illness'] !== undefined) {
      add('ill', illnessDetail(record));
    }
    const timeOff = finite(record['timeOffDays']);
    if (timeOff !== undefined && timeOff > 0) {
      add('time-off', `${daysNote(timeOff, 'day')} off`);
    }
    const fatigue = finite(record['fatigue']);
    if (fatigue !== undefined && fatigue > FATIGUE_GAP_THRESHOLD) {
      add(
        'fatigued',
        `fatigue ${fatigue} of 100 is above the ${FATIGUE_GAP_THRESHOLD} threshold`,
      );
    }
    const morale = finite(record['morale']);
    if (morale !== undefined && morale < LOW_MORALE_GAP_THRESHOLD) {
      add(
        'low-morale',
        `morale ${morale} of 100 is below the ${LOW_MORALE_GAP_THRESHOLD} threshold`,
      );
    }
  });
  return gaps;
}

export interface PayrollRow {
  readonly workerId: string;
  readonly name: string;
  readonly role: string;
  readonly wageCentsPerHour: number;
}

export interface PayrollRoleCount {
  readonly role: string;
  readonly count: number;
}

export interface PayrollBoard {
  readonly rows: readonly PayrollRow[];
  readonly headcount: number;
  readonly roleCounts: readonly PayrollRoleCount[];
}

/**
 * Hourly rates only. The engine reports wages per hour and no projected
 * hours, so this board never derives a daily or weekly cost. Rows sort by
 * rate, then name and id; role counts sort by count, then role.
 */
export function payrollBoard(workers: readonly unknown[]): PayrollBoard {
  const rows = workers
    .map((raw, index) => {
      const record = asRecord(raw);
      const worker = workerIdentity(raw, index);
      return {
        ...worker,
        wageCentsPerHour:
          firstNumber(record, ['wageCentsPerHour', 'hourlyWageCents']) ?? 0,
      };
    })
    .sort(
      (left, right) =>
        left.wageCentsPerHour - right.wageCentsPerHour ||
        left.name.localeCompare(right.name) ||
        left.workerId.localeCompare(right.workerId),
    );
  const counts = new Map<string, number>();
  for (const row of rows) {
    counts.set(row.role, (counts.get(row.role) ?? 0) + 1);
  }
  const roleCounts = [...counts.entries()]
    .map(([role, count]) => ({ role, count }))
    .sort(
      (left, right) =>
        right.count - left.count || left.role.localeCompare(right.role),
    );
  return { rows, headcount: rows.length, roleCounts };
}

export interface CertificationLedgerRow {
  readonly workerId: string;
  readonly name: string;
  readonly certifications: readonly string[];
}

function certificationsOf(record: Record<string, unknown>): string[] {
  const raw = record['certifications'];
  const values =
    typeof raw === 'string' ? [raw] : Array.isArray(raw) ? raw : [];
  const unique = new Set<string>();
  for (const entry of values) {
    if (typeof entry === 'string' && entry.length > 0) unique.add(entry);
  }
  return [...unique].sort((left, right) => left.localeCompare(right));
}

/**
 * One row per worker carrying at least one certification. Each list is
 * deduplicated and sorted; rows sort by worker name, then id.
 */
export function certificationLedger(
  workers: readonly unknown[],
): CertificationLedgerRow[] {
  const rows: CertificationLedgerRow[] = [];
  workers.forEach((raw, index) => {
    const record = asRecord(raw);
    const certifications = certificationsOf(record);
    if (certifications.length === 0) return;
    const { workerId, name } = workerIdentity(raw, index);
    rows.push({ workerId, name, certifications });
  });
  return rows.sort(
    (left, right) =>
      left.name.localeCompare(right.name) ||
      left.workerId.localeCompare(right.workerId),
  );
}

export interface TrainingProgress {
  readonly certifications: readonly string[];
  readonly certAttempts?: number;
  readonly nextAttemptDay?: number;
  readonly nextAttemptYearIndex?: number;
  readonly trainingDays?: number;
}

/** Certifications and exam fields, only the ones the worker record carries. */
export function trainingProgress(
  worker: unknown,
): TrainingProgress | undefined {
  const record = asRecord(worker);
  const certifications: string[] = [];
  const rawCerts = record['certifications'];
  if (Array.isArray(rawCerts)) {
    for (const entry of rawCerts) {
      if (typeof entry === 'string' && entry.length > 0) {
        certifications.push(entry);
      }
    }
  } else if (typeof rawCerts === 'string' && rawCerts.length > 0) {
    certifications.push(rawCerts);
  }
  const training = asRecord(record['training']);
  const certAttempts = firstNumber(record, ['certAttempts', 'examAttempts']);
  const nextAttemptDay = firstNumber(record, [
    'nextAttemptDay',
    'examRetryDay',
  ]);
  const nextAttemptYearIndex = firstNumber(record, ['nextAttemptYearIndex']);
  const trainingDays =
    firstNumber(record, ['daysCompleted', 'trainingDays']) ??
    firstNumber(training, ['daysCompleted']);
  if (
    certifications.length === 0 &&
    certAttempts === undefined &&
    nextAttemptDay === undefined &&
    nextAttemptYearIndex === undefined &&
    trainingDays === undefined
  ) {
    return undefined;
  }
  return {
    certifications,
    ...(certAttempts === undefined ? {} : { certAttempts }),
    ...(nextAttemptDay === undefined ? {} : { nextAttemptDay }),
    ...(nextAttemptYearIndex === undefined ? {} : { nextAttemptYearIndex }),
    ...(trainingDays === undefined ? {} : { trainingDays }),
  };
}
