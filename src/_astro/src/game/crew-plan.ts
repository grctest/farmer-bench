import { groupBy, isString, sortBy } from 'remeda';
import type { UnknownRecord } from 'type-fest';
import type { EntityRecordView } from '@/api/types.ts';
import type { CalendarDay } from '@/components/common/game-ui';
import type { ContractorDeskView } from './desk-views';
import { asRecord } from './format';

// @lat: [[web-client#Web client#Game logic#Crew plan]]
type Facts = Readonly<UnknownRecord>;

const CONTRACTOR_SERVICES = [
  'spraying',
  'combineHarvest',
  'till',
  'plant',
  'drill',
  'hauling',
  'tiling',
  'baling',
  'trucking',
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

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter(isString) : [];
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
  /** Absent when the engine did not quote a rate for this week. */
  readonly rateCentsPerAcre?: number;
  /** Absent when the engine did not publish a capacity figure. */
  readonly remainingCapacityPct?: number;
  readonly crewDays?: number;
  readonly poolCrewDays?: number;
  readonly bookedCrewDays?: number;
  /** Crew-days the engine says are still bookable this week. */
  readonly availableCrewDays?: number;
  /** Exact share of the pool already booked, when both counts are published. */
  readonly bookedSharePct?: number;
  readonly baseRateCents?: number;
}

export interface ContractorQuoteTableRow {
  readonly service: string;
  readonly firstWeek: number;
  readonly weeks: readonly ContractorQuoteWeekRow[];
  readonly cheapestWeek?: number;
  readonly nextWeekWithCapacity?: number;
  readonly peakWeek?: number;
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
      ...(week.quotedRateCents === undefined
        ? {}
        : { rateCentsPerAcre: week.quotedRateCents }),
      ...(week.remainingCapacityPct === undefined
        ? {}
        : { remainingCapacityPct: week.remainingCapacityPct }),
      ...(week.poolCrewDays === undefined
        ? {}
        : { poolCrewDays: week.poolCrewDays }),
      ...(week.bookedCrewDays === undefined
        ? {}
        : { bookedCrewDays: week.bookedCrewDays }),
      ...(week.availableCrewDays === undefined
        ? {}
        : { availableCrewDays: week.availableCrewDays }),
      ...(week.poolCrewDays === undefined ||
      week.bookedCrewDays === undefined ||
      week.poolCrewDays <= 0
        ? {}
        : {
            bookedSharePct: Math.round(
              (week.bookedCrewDays / week.poolCrewDays) * 100,
            ),
          }),
      ...(week.baseRateCents === undefined
        ? {}
        : { baseRateCents: week.baseRateCents }),
    }));
    let cheapestWeek: number | undefined;
    let cheapestRate: number | undefined;
    for (const week of weeks) {
      if (
        week.rateCentsPerAcre === undefined ||
        (cheapestRate !== undefined && week.rateCentsPerAcre >= cheapestRate)
      ) {
        continue;
      }
      cheapestWeek = week.weekIndex;
      cheapestRate = week.rateCentsPerAcre;
    }
    const nextWeek = finite(quote.nextWeekWithCapacity);
    const peakWeek = finite(quote.peakWeek);
    rows.push({
      service,
      firstWeek: quote.firstWeek,
      weeks,
      ...(cheapestWeek === undefined ? {} : { cheapestWeek }),
      ...(nextWeek === undefined ? {} : { nextWeekWithCapacity: nextWeek }),
      ...(peakWeek === undefined ? {} : { peakWeek }),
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
      if (week.remainingCapacityPct === undefined) continue;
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
  readonly label?: string;
  readonly reviewState?: string;
  readonly attendance?: string;
  readonly workQuality?: string;
  readonly progressHours?: number;
  readonly requiredHours?: number;
}

/** The four delegation lanes, in lifecycle order. */
export const DELEGATION_LANES = [
  'queued',
  'assigned',
  'in-review',
  'done',
] as const;

export type DelegationLane = (typeof DELEGATION_LANES)[number];

export const DELEGATION_LANE_LABELS: Readonly<Record<DelegationLane, string>> =
  {
    queued: 'Queued',
    assigned: 'Assigned',
    'in-review': 'In review',
    done: 'Done',
  };

/**
 * Which delegation lane a task record belongs to, from its published status.
 * Legacy one-day tickets have no status and stay queued; a done ticket waits
 * for review, and verified/failed/refused tickets are closed.
 */
export function delegationLane(row: TaskQueueRow): DelegationLane {
  switch (row.status) {
    case undefined:
      return 'queued';
    case 'accepted':
      return 'assigned';
    case 'done':
      return 'in-review';
    case 'verified':
    case 'failed':
    case 'refused':
      return 'done';
    default:
      return 'assigned';
  }
}

/** Groups task records into the four delegation lanes, preserving order. */
export function delegationLanes(
  rows: readonly TaskQueueRow[],
): Readonly<Record<DelegationLane, readonly TaskQueueRow[]>> {
  const grouped = groupBy(rows, delegationLane);
  return {
    queued: grouped.queued ?? [],
    assigned: grouped.assigned ?? [],
    'in-review': grouped['in-review'] ?? [],
    done: grouped.done ?? [],
  };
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
      const reviewState = firstText(facts, ['reviewState', 'review_state']);
      const attendance = firstText(facts, ['attendance']);
      const workQuality = firstText(facts, ['workQuality', 'work_quality']);
      const progressHours = firstNumber(facts, [
        'progressHours',
        'progress_hours',
      ]);
      const requiredHours = firstNumber(facts, [
        'requiredHours',
        'required_hours',
      ]);
      return {
        id: record.id,
        kind: record.kind,
        ...(status === undefined ? {} : { status }),
        ...(workerId === undefined ? {} : { workerId }),
        ...(dueDay === undefined ? {} : { dueDay }),
        ...(daysLeft === undefined ? {} : { daysLeft }),
        ...(priority === undefined ? {} : { priority }),
        ...(record.label === undefined ? {} : { label: record.label }),
        ...(reviewState === undefined ? {} : { reviewState }),
        ...(attendance === undefined ? {} : { attendance }),
        ...(workQuality === undefined ? {} : { workQuality }),
        ...(progressHours === undefined ? {} : { progressHours }),
        ...(requiredHours === undefined ? {} : { requiredHours }),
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

/** Resignation probability at or above which the crew card flags a gap. */
export const RESIGNATION_RISK_GAP_THRESHOLD = 0.5;

export type CoverageGapReason =
  | 'injured'
  | 'ill'
  | 'time-off'
  | 'fatigued'
  | 'low-morale'
  | 'resignation-risk';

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
    const resignation = finite(record['resignationRisk']);
    if (
      resignation !== undefined &&
      resignation >= RESIGNATION_RISK_GAP_THRESHOLD
    ) {
      add(
        'resignation-risk',
        `resignation risk ${Math.round(resignation * 100)}% is at or above the ${Math.round(RESIGNATION_RISK_GAP_THRESHOLD * 100)}% threshold`,
      );
    }
  });
  return gaps;
}

export interface PayrollRow {
  readonly workerId: string;
  readonly name: string;
  readonly role: string;
  /** Hourly rate the observation published; absent when it did not. */
  readonly wageCentsPerHour?: number;
  /** The owner works unpaid, so the row says so instead of pricing labour. */
  readonly owner: boolean;
  readonly hoursToday?: number;
  readonly overtimeHours?: number;
  readonly payAccruedCents?: number;
  readonly withheldPayCents?: number;
  readonly payrollOverdueDays?: number;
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
 * Per-worker payroll detail from the published crew projection: the hourly
 * rate plus the hours, overtime, accrued pay, withheld pay and overdue days
 * the readiness slice already carries. It never derives a daily or weekly
 * cost. The owner sorts first and is marked unpaid; the rest sort by rate,
 * then name and id. Role counts sort by count, then role.
 */
export function payrollBoard(workers: readonly unknown[]): PayrollBoard {
  const rows = workers
    .map((raw, index) => {
      const record = asRecord(raw);
      const worker = workerIdentity(raw, index);
      const hoursToday = firstNumber(record, ['hoursUsedToday']);
      const overtimeHours = firstNumber(record, ['overtimeHours']);
      const payAccruedCents = firstNumber(record, ['payAccruedCents']);
      const withheldPayCents = firstNumber(record, ['withheldPayCents']);
      const payrollOverdueDays = firstNumber(record, ['payrollOverdueDays']);
      const wageCentsPerHour = firstNumber(record, [
        'wageCentsPerHour',
        'hourlyWageCents',
      ]);
      return {
        ...worker,
        ...(wageCentsPerHour === undefined ? {} : { wageCentsPerHour }),
        owner: record['owner'] === true || /owner/i.test(worker.role),
        ...(hoursToday === undefined ? {} : { hoursToday }),
        ...(overtimeHours === undefined ? {} : { overtimeHours }),
        ...(payAccruedCents === undefined ? {} : { payAccruedCents }),
        ...(withheldPayCents === undefined ? {} : { withheldPayCents }),
        ...(payrollOverdueDays === undefined ? {} : { payrollOverdueDays }),
      };
    })
    .sort(
      (left, right) =>
        Number(right.owner) - Number(left.owner) ||
        (left.wageCentsPerHour ?? Number.POSITIVE_INFINITY) -
          (right.wageCentsPerHour ?? Number.POSITIVE_INFINITY) ||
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

/** The payroll obligation as the deadline projection publishes it. */
export interface PayrollDeadline {
  readonly dueInDays: number;
  readonly amountCents: number;
  readonly severity?: string;
  readonly enablingTool?: string;
  readonly unionHold?: {
    readonly code: string;
    readonly reason: string;
    readonly enablingTool: string;
  };
}

/**
 * Carries the payroll deadline from the shared deadline projection. The
 * engine may publish several payroll rows, so the earliest dated one wins;
 * a row without a due day is ignored rather than treated as due today.
 */
export function payrollDeadline(
  deadlines: readonly unknown[],
): PayrollDeadline | undefined {
  let best: PayrollDeadline | undefined;
  for (const raw of deadlines) {
    const record = asRecord(raw);
    if (record['kind'] !== 'payroll') continue;
    const dueInDays = finite(record['daysUntil']);
    if (dueInDays === undefined) continue;
    const candidate: PayrollDeadline = {
      dueInDays,
      amountCents: finite(record['amountCents']) ?? 0,
      ...(text(record['severity']) === undefined
        ? {}
        : { severity: text(record['severity']) as string }),
      ...(text(record['enablingTool']) === undefined
        ? {}
        : { enablingTool: text(record['enablingTool']) as string }),
      ...(() => {
        const unionHold = asRecord(record['unionHold']);
        const reason = text(unionHold['reason']);
        if (reason === undefined) return {};
        return {
          unionHold: {
            code: text(unionHold['code']) ?? 'UNKNOWN',
            reason,
            enablingTool: text(unionHold['enablingTool']) ?? '',
          },
        };
      })(),
    };
    if (best === undefined || candidate.dueInDays < best.dueInDays) {
      best = candidate;
    }
  }
  return best;
}

/** Pay already earned but held back, and how late payroll is. */
export interface PayrollHold {
  readonly withheldCents: number;
  readonly accruedCents: number;
  readonly overdueDays: number;
}

/**
 * Sums the per-worker pay fields the crew-readiness projection publishes.
 * Withholding is escrowed pay, kept separate from accrued wages; overdue
 * days are the worst worker value because one late payroll covers them all.
 */
export function payrollHold(readinessCrew: readonly unknown[]): PayrollHold {
  let withheldCents = 0;
  let accruedCents = 0;
  let overdueDays = 0;
  for (const raw of readinessCrew) {
    const record = asRecord(raw);
    withheldCents += finite(record['withheldPayCents']) ?? 0;
    accruedCents += finite(record['payAccruedCents']) ?? 0;
    overdueDays = Math.max(
      overdueDays,
      finite(record['payrollOverdueDays']) ?? 0,
    );
  }
  return { withheldCents, accruedCents, overdueDays };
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
  return sortBy(
    rows,
    (row) => row.name,
    (row) => row.workerId,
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

export type FatigueBand = 'Rested' | 'Tired' | 'Overloaded';

/** Coarse fatigue band shared by the crew card and the task wizard. */
export function fatigueBand(fatigue: number): FatigueBand {
  if (fatigue >= 80) return 'Overloaded';
  if (fatigue >= 50) return 'Tired';
  return 'Rested';
}

export interface DayRing {
  readonly usedHours: number;
  readonly limitHours?: number;
  /** Share of the shift cap used, clamped to 0..1; absent without a cap. */
  readonly usedFraction?: number;
  /** Where the long-day tick sits on the ring, when the cap passes 10 h. */
  readonly tickFraction?: number;
  readonly budgetHours?: number;
  readonly overtimeHours?: number;
}

/** Published long-day tick in hours; the ring marks it when the cap allows. */
export const DAY_RING_TICK_HOURS = 10;

/**
 * Ring data for a worker card, from published hours only. The fraction is the
 * used hours over the shift cap; the tick marks the 10-hour long day when the
 * cap is longer than it. Anything the engine did not publish stays absent.
 */
export function dayRing(worker: unknown): DayRing | undefined {
  const record = asRecord(worker);
  const usedHours = finite(record['hoursUsedToday']);
  if (usedHours === undefined) return undefined;
  const limitHours = finite(record['shiftHours']);
  const budgetHours = finite(record['hoursBudget']);
  const overtimeHours = finite(record['overtimeHours']);
  const fraction =
    limitHours === undefined || limitHours <= 0
      ? undefined
      : Math.max(0, Math.min(1, usedHours / limitHours));
  return {
    usedHours,
    ...(limitHours === undefined ? {} : { limitHours }),
    ...(fraction === undefined ? {} : { usedFraction: fraction }),
    ...(fraction === undefined ||
    limitHours === undefined ||
    limitHours <= DAY_RING_TICK_HOURS
      ? {}
      : { tickFraction: DAY_RING_TICK_HOURS / limitHours }),
    ...(budgetHours === undefined ? {} : { budgetHours }),
    ...(overtimeHours === undefined ? {} : { overtimeHours }),
  };
}

export interface WorkerReadiness {
  readonly hoursToday?: number;
  readonly shiftHours?: number;
  readonly hoursBudget?: number;
  readonly overtimeHours?: number;
  readonly specialty?: string | null;
  readonly qualifiedOperations: readonly string[];
  readonly spanUsed?: number;
  readonly spanLimit?: number;
  readonly directReports?: number;
  readonly noShowProb?: number;
  readonly payAccruedCents?: number;
  readonly withheldPayCents?: number;
  readonly dutyStatus?: string;
  readonly certAttempts?: number;
  readonly nextAttemptDay?: number | null;
  /** Pre-exam pass probability per unheld certification id. */
  readonly certExamPassProbabilities?: Readonly<Record<string, number>>;
  readonly spendLimitCents?: number;
  readonly stockChoresQualified: readonly string[];
  readonly specialtyNote?: string;
  readonly dutyCount?: number;
  readonly overdueDutyIds: readonly string[];
  readonly blockedCapabilities: readonly string[];
  readonly alternatives: readonly string[];
  readonly parlorQualified?: boolean;
  readonly cdlExemptMiles?: number;
  /** True when the worker is exempt from the certification gates (the owner). */
  readonly certificationExempt?: boolean;
  readonly payrollOverdueDays?: number;
  readonly rampDaysRemaining?: number;
  readonly nightExposureCount?: number;
  readonly fatigueBand: FatigueBand;
  readonly owner: boolean;
}

/**
 * Published readiness fields for one worker row. Every value comes from the
 * server projection; absent values stay absent rather than being guessed.
 */
export function workerReadiness(worker: unknown): WorkerReadiness {
  const record = asRecord(worker);
  const qualified = Array.isArray(record['qualifiedOperations'])
    ? record['qualifiedOperations'].filter(
        (entry): entry is string => typeof entry === 'string',
      )
    : [];
  const specialty = record['specialty'];
  const hoursToday = finite(record['hoursUsedToday']);
  const shiftHours = finite(record['shiftHours']);
  const hoursBudget = finite(record['hoursBudget']);
  const overtimeHours = finite(record['overtimeHours']);
  const spanUsed = finite(record['spanUsed']);
  const spanLimit = finite(record['spanLimit']);
  const directReports = finite(record['directReports']);
  const noShowProb = finite(record['noShowProb']);
  const payAccruedCents = finite(record['payAccruedCents']);
  const withheldPayCents = finite(record['withheldPayCents']);
  const dutyStatus = text(record['dutyStatus']);
  const certAttempts = finite(record['certAttempts']);
  const nextAttemptDay =
    typeof record['nextAttemptDay'] === 'number'
      ? record['nextAttemptDay']
      : record['nextAttemptDay'] === null
        ? null
        : undefined;
  const spendLimitCents = finite(record['spendLimitCents']);
  const certExamPassProbabilities = (() => {
    const raw = record['certExamPassProbabilities'];
    const map = asRecord(raw);
    const entries = Object.entries(map).filter(
      (entry): entry is [string, number] =>
        typeof entry[1] === 'number' && Number.isFinite(entry[1]),
    );
    return entries.length === 0 ? undefined : Object.fromEntries(entries);
  })();
  const stockChoresQualified = stringList(record['stockChoresQualified']);
  const specialtyNote = text(record['specialtyNote']);
  const dutyCount = finite(record['dutyCount']);
  const overdueDutyIds = stringList(record['overdueDutyIds']);
  const blockedCapabilities = stringList(record['blockedCapabilities']);
  const alternatives = stringList(record['alternatives']);
  const parlorQualified = record['parlorQualified'] === true ? true : undefined;
  const cdlExemptMiles = finite(record['cdlExemptMiles']);
  const certificationExempt = record['certificationExempt'] === true ? true : undefined;
  const payrollOverdueDays = finite(record['payrollOverdueDays']);
  const rampDaysRemaining = finite(record['rampDaysRemaining']);
  const nightExposureCount = finite(record['nightExposureCount']);
  return {
    ...(hoursToday === undefined ? {} : { hoursToday }),
    ...(shiftHours === undefined ? {} : { shiftHours }),
    ...(hoursBudget === undefined ? {} : { hoursBudget }),
    ...(overtimeHours === undefined ? {} : { overtimeHours }),
    ...(specialty === null || typeof specialty === 'string'
      ? { specialty }
      : {}),
    qualifiedOperations: qualified,
    ...(spanUsed === undefined ? {} : { spanUsed }),
    ...(spanLimit === undefined ? {} : { spanLimit }),
    ...(directReports === undefined ? {} : { directReports }),
    ...(noShowProb === undefined ? {} : { noShowProb }),
    ...(payAccruedCents === undefined ? {} : { payAccruedCents }),
    ...(withheldPayCents === undefined ? {} : { withheldPayCents }),
    ...(dutyStatus === undefined ? {} : { dutyStatus }),
    ...(certAttempts === undefined ? {} : { certAttempts }),
    ...(nextAttemptDay === undefined ? {} : { nextAttemptDay }),
    ...(certExamPassProbabilities === undefined
      ? {}
      : { certExamPassProbabilities }),
    ...(spendLimitCents === undefined ? {} : { spendLimitCents }),
    stockChoresQualified,
    ...(specialtyNote === undefined ? {} : { specialtyNote }),
    ...(dutyCount === undefined ? {} : { dutyCount }),
    overdueDutyIds,
    blockedCapabilities,
    alternatives,
    ...(parlorQualified === undefined ? {} : { parlorQualified }),
    ...(cdlExemptMiles === undefined ? {} : { cdlExemptMiles }),
    ...(certificationExempt === undefined ? {} : { certificationExempt }),
    ...(payrollOverdueDays === undefined ? {} : { payrollOverdueDays }),
    ...(rampDaysRemaining === undefined ? {} : { rampDaysRemaining }),
    ...(nightExposureCount === undefined ? {} : { nightExposureCount }),
    fatigueBand: fatigueBand(finite(record['fatigue']) ?? 0),
    owner: record['owner'] === true,
  };
}

export interface DelegationPolicyRow {
  readonly managerId: string;
  readonly reviewThreshold?: number;
  readonly autoVerify: boolean;
  readonly spendLimitCents?: number;
  readonly pendingCritical: number;
  readonly projectedAutoVerified: number;
  readonly projectedFailsClosed: number;
  readonly autoVerifiedTaskIds: readonly string[];
  readonly outcomes: {
    readonly autoVerified: number;
    readonly reviewedOk: number;
    readonly reviewedBad: number;
  };
}

/**
 * Plain meaning of a 0-1 review threshold. The words describe what the policy
 * does, never a quality score: at or above the floor the Night pass may
 * auto-verify critical work.
 */
export function thresholdMeaning(threshold: number): string {
  if (threshold >= 0.9) return 'Auto-verify only near-certain work';
  if (threshold >= 0.6) return 'Balanced';
  return 'Review almost everything';
}

/**
 * Per-foreman autonomy policy and Night projection from the readiness desk.
 * Every count comes from the server projection; when the engine publishes no
 * policies the list is empty and the card says so rather than inventing one.
 */
export function delegationPolicies(readiness: unknown): DelegationPolicyRow[] {
  const record = asRecord(readiness);
  const raw = record['delegationPolicies'];
  if (!Array.isArray(raw)) return [];
  return raw.map((entry) => {
    const policy = asRecord(entry);
    const outcomes = asRecord(policy['outcomes']);
    const threshold = finite(policy['reviewThreshold']);
    const spendLimitCents = finite(policy['spendLimitCents']);
    return {
      managerId: text(policy['managerId']) ?? 'unknown',
      ...(threshold === undefined ? {} : { reviewThreshold: threshold }),
      autoVerify: policy['autoVerify'] === true,
      ...(spendLimitCents === undefined ? {} : { spendLimitCents }),
      pendingCritical: finite(policy['pendingCritical']) ?? 0,
      projectedAutoVerified: finite(policy['projectedAutoVerified']) ?? 0,
      projectedFailsClosed: finite(policy['projectedFailsClosed']) ?? 0,
      autoVerifiedTaskIds: stringList(policy['autoVerifiedTaskIds']),
      outcomes: {
        autoVerified: finite(outcomes['autoVerified']) ?? 0,
        reviewedOk: finite(outcomes['reviewedOk']) ?? 0,
        reviewedBad: finite(outcomes['reviewedBad']) ?? 0,
      },
    };
  });
}
