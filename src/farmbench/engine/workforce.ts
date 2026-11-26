/**
 * Workforce depth: production specialties, earned certifications, bounded
 * spending authority and standing duty rosters.
 *
 * The seam is optional: absent rosters leave care ledgers, delegation and
 * settlement exactly as before, so standard golden hashes stay unchanged.
 */
// @lat: [[machinery-labor#Worker skill, authority, and standing rosters]]
import { uniqueNoticeId } from '../core/ids.ts';
import { bernoulli } from '../core/rng.ts';
import {
  CARE_EXPENSE_ACCOUNTS,
  CARE_TASK_SPECS,
  type CareTask,
  isCareTask,
  recordCareTask,
} from './care.ts';
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';
import {
  noShowProbFor,
  rollTaskAttendance,
  upsertWorkerSeam,
} from './task-assignments.ts';

/** Closed vocabulary of production specialties. */
export const WORKER_SPECIALTIES = {
  milker: { label: 'Milking and parlor care', minSkill: 0.5 },
  stockperson: { label: 'Stock handling and health', minSkill: 0.5 },
  machine_operator: { label: 'Field and harvest machinery', minSkill: 0.6 },
  spray_hand: { label: 'Crop-protection application', minSkill: 0.6 },
} as const;

/** One production specialty id. */
export type WorkerSpecialtyId = keyof typeof WORKER_SPECIALTIES;

/** True when a string names a published specialty. */
export function isWorkerSpecialtyId(value: string): value is WorkerSpecialtyId {
  return Object.hasOwn(WORKER_SPECIALTIES, value);
}

/** Skill gain of one passed exam, matching the existing training program. */
const TRAINING_SKILL_GAIN = 0.1;

/** Seeded cost and difficulty of a certification exam. */
export const CERT_EXAM_COST_CENTS = 6_000;
export const CERT_EXAM_BASE_PASS_PROB = 0.7;
export const MAX_CERT_ATTEMPTS = 12;
export const CERT_RETRY_COOLDOWN_DAYS = 7;

/** Provisional estimate of delegated spend per acre, for authority checks. */
export const DELEGATED_SPEND_CENTS_PER_ACRE = 1_800;
/** Published base cash cost of one delegated job, even when it covers no acres. */
export const DELEGATED_JOB_BASE_COST_CENTS = 5_000;

/**
 * Cash cost that a delegated job must fit under the manager's authority.
 * A non-acre order still carries the published base cost, so acres alone can
 * never waive the cap; an explicit bounded estimate overrides the area proxy.
 */
export function delegatedJobCostCents(
  acres: number,
  estimatedCostCents?: number,
): number {
  if (estimatedCostCents !== undefined) {
    return Number.isFinite(estimatedCostCents) && estimatedCostCents >= 0
      ? Math.round(estimatedCostCents)
      : Number.MAX_SAFE_INTEGER;
  }
  if (!Number.isFinite(acres)) return Number.MAX_SAFE_INTEGER;
  return Math.max(
    DELEGATED_JOB_BASE_COST_CENTS,
    Math.round(Math.max(0, acres) * DELEGATED_SPEND_CENTS_PER_ACRE),
  );
}

/** Bounds on standing duty and completion records. */
export const MAX_STANDING_DUTIES = 16;
export const MAX_DUTY_COMPLETIONS = 64;
export const MAX_DUTY_INTERVAL_DAYS = 30;

/** One standing duty assignment. */
export interface StandingDutyRecord {
  readonly id: string;
  readonly task: CareTask;
  readonly herdId?: string | undefined;
  readonly assignees: readonly string[];
  readonly intervalDays: number;
  readonly lastDoneYearIndex: number;
  readonly lastDoneDay: number;
  readonly phase: 'morning' | 'afternoon' | 'evening';
}

/** One bounded, attributed duty completion. */
export interface DutyCompletionRecord {
  readonly id: string;
  readonly dutyId: string;
  readonly workerId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly status: 'present' | 'late' | 'no_show';
}

/** Optional standing-duty seam. */
export interface StandingDutiesState {
  readonly duties: readonly StandingDutyRecord[];
  readonly completions: readonly DutyCompletionRecord[];
}

/** Augmentation: rosters are optional and canonically omitted. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly standingDuties?: StandingDutiesState;
  }
}

/** Result of a workforce action. */
export type WorkforceResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: { readonly id: string; readonly costCents: number };
    }
  | {
      readonly ok: false;
      readonly state: FarmState;
      readonly code: string;
      readonly data?: {
        readonly costCents: number;
        readonly passProbability: number;
        readonly attempts: number;
        readonly nextAttemptDay: number;
      };
    };

/** Returns the roster state, or undefined when unused. */
export function standingDutiesFor(
  state: FarmState,
): StandingDutiesState | undefined {
  return state.extendedSystems?.standingDuties;
}

/** Replaces the roster seam while keeping all other extended seams. */
function withStandingDuties(
  state: FarmState,
  duties: StandingDutiesState,
): FarmState {
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, standingDuties: duties },
  };
}

/** Finds one worker by id. */
function workerById(state: FarmState, workerId: string) {
  return state.labour?.workers.find((worker) => worker.id === workerId);
}

/** Posts a balanced cost to one expense account and cash. */
function pay(
  state: FarmState,
  clock: SimClock,
  costCents: number,
  memo: string,
  accountId: string,
): FarmState {
  if (costCents <= 0) return state;
  const ledger = postLedgerEntry(state.ledger, clock, memo, [
    { accountId, direction: 'debit', amountCents: costCents },
    { accountId: 'cash', direction: 'credit', amountCents: costCents },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/** Books or rebooks one standing duty with a rotation of qualified hands. */
export function setStandingDuty(
  state: FarmState,
  task: CareTask,
  assignees: readonly string[],
  intervalDays: number,
  clock: SimClock,
  herdId?: string,
): WorkforceResult {
  if (!isCareTask(task) || assignees.length === 0) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  if (
    !Number.isFinite(intervalDays) ||
    intervalDays < 1 ||
    intervalDays > MAX_DUTY_INTERVAL_DAYS
  ) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  if (assignees.some((id) => workerById(state, id) === undefined)) {
    return { ok: false, state, code: 'UNKNOWN_WORKER' };
  }
  if (
    herdId !== undefined &&
    !state.livestock.some((herd) => herd.id === herdId)
  ) {
    return { ok: false, state, code: 'UNKNOWN_ID' };
  }
  const current = standingDutiesFor(state);
  const existingIndex = current?.duties.findIndex(
    (duty) => duty.task === task && duty.herdId === herdId,
  );
  const id = `DUTY-${task}-${herdId ?? 'farm'}`;
  const record: StandingDutyRecord = {
    id,
    task,
    ...(herdId === undefined ? {} : { herdId }),
    assignees: [...assignees],
    intervalDays: Math.floor(intervalDays),
    lastDoneYearIndex: clock.yearIndex,
    lastDoneDay: clock.day,
    phase: 'morning',
  };
  const duties = current?.duties ? [...current.duties] : [];
  if (existingIndex !== undefined && existingIndex >= 0) {
    duties[existingIndex] = record;
  } else {
    if (duties.length >= MAX_STANDING_DUTIES) {
      return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
    }
    duties.push(record);
  }
  return {
    ok: true,
    state: withStandingDuties(state, {
      duties,
      completions: current?.completions ?? [],
    }),
    data: { id, costCents: 0 },
  };
}

/** Completes one duty manually, attributing it to a named worker. */
export function runDutyRound(
  state: FarmState,
  dutyId: string,
  workerId: string,
  clock: SimClock,
): WorkforceResult {
  const current = standingDutiesFor(state);
  const index = current?.duties.findIndex((duty) => duty.id === dutyId) ?? -1;
  const duty = current?.duties[index];
  if (duty === undefined) return { ok: false, state, code: 'NOT_FOUND' };
  if (!duty.assignees.includes(workerId))
    return { ok: false, state, code: 'UNKNOWN_WORKER' };
  const spec = CARE_TASK_SPECS[duty.task];
  if (state.finance.cashCents < spec.costCents) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  let next = pay(
    state,
    clock,
    spec.costCents,
    `${spec.label} (duty ${duty.id})`,
    CARE_EXPENSE_ACCOUNTS[duty.task],
  );
  if (duty.herdId !== undefined) {
    next = recordCareTask(next, duty.herdId, duty.task, clock);
  }
  const id = `DUTYLOG-${clock.yearIndex}-${clock.day}-${current?.completions.length ?? 0}`;
  const completions = [
    ...(current?.completions ?? []),
    {
      id,
      dutyId,
      workerId,
      yearIndex: clock.yearIndex,
      day: clock.day,
      status: 'present' as const,
    },
  ].slice(-MAX_DUTY_COMPLETIONS);
  const duties = [...(current?.duties ?? [])];
  duties[index] = {
    ...duty,
    lastDoneYearIndex: clock.yearIndex,
    lastDoneDay: clock.day,
  };
  return {
    ok: true,
    state: withStandingDuties(next, { duties, completions }),
    data: { id, costCents: spec.costCents },
  };
}

/**
 * Night pass materializing due duties with seeded attendance. Uncovered
 * duties never stamp the care ledger, so the existing neglect checks see
 * the gap instead of a silent success.
 */
export function advanceStandingDuties(
  state: FarmState,
  seed: string,
): FarmState {
  const current = standingDutiesFor(state);
  if (current === undefined || current.duties.length === 0) return state;
  const now = state.clock.yearIndex * 365 + state.clock.day;
  let next = state;
  const duties = [...current.duties];
  let completions = [...current.completions];
  for (let index = 0; index < duties.length; index += 1) {
    const duty = duties[index];
    if (duty === undefined) continue;
    const last = duty.lastDoneYearIndex * 365 + duty.lastDoneDay;
    if (now - last < duty.intervalDays) continue;
    const workerId =
      duty.assignees[completions.length % duty.assignees.length] ??
      duty.assignees[0];
    if (workerId === undefined) continue;
    const status = rollTaskAttendance({
      seed,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      workerId,
      taskSeq: index + 1,
      noShowProb: noShowProbFor(state, workerId),
    });
    if (status !== 'no_show' && duty.herdId !== undefined) {
      next = recordCareTask(next, duty.herdId, duty.task, state.clock);
    }
    if (status === 'no_show' || status === 'late') {
      const seam = next.workerSeams?.find(
        (entry) => entry.workerId === workerId,
      );
      const hand = next.labour?.workers.find((entry) => entry.id === workerId);
      const dayPayCents =
        hand === undefined
          ? 0
          : Math.round(hand.shiftHours * hand.hourlyWageCents);
      const unpaidCents =
        status === 'no_show' ? dayPayCents : Math.round(dayPayCents / 2);
      next = upsertWorkerSeam(next, {
        workerId,
        ...(seam ?? {}),
        incidentCount: (seam?.incidentCount ?? 0) + 1,
        ...(status === 'no_show'
          ? { warningCount: (seam?.warningCount ?? 0) + 1 }
          : {}),
        reliabilityScore: Math.max(
          0,
          Math.round(
            ((seam?.reliabilityScore ?? 0.85) -
              (status === 'no_show' ? 0.05 : 0.02)) *
              1000,
          ) / 1000,
        ),
      });
      next = {
        ...next,
        labour: {
          workers: (next.labour?.workers ?? []).map((worker) =>
            worker.id === workerId
              ? {
                  ...worker,
                  morale: Math.max(
                    0,
                    Math.min(
                      100,
                      Math.round(
                        (worker.morale ?? 75) - (status === 'no_show' ? 5 : 2),
                      ),
                    ),
                  ),
                  payAccruedCents: Math.max(
                    0,
                    worker.payAccruedCents - unpaidCents,
                  ),
                }
              : worker,
          ),
          wagesPayableCents: next.labour?.wagesPayableCents ?? 0,
        },
        notices: [
          ...next.notices,
          {
            id: uniqueNoticeId(
              `NOTICE-DUTY-${status.toUpperCase()}-${state.clock.yearIndex}-${state.clock.day}-${workerId}`,
              next.notices,
            ),
            day: state.clock.day,
            yearIndex: state.clock.yearIndex,
            phase: state.clock.phase,
            code: status === 'no_show' ? 'DUTY_NO_SHOW' : 'DUTY_LATE',
            message: `${duty.task} duty ${status} for ${workerId}: ${unpaidCents} cents unpaid, morale and reliability reduced`,
          },
        ],
      };
    }
    completions = [
      ...completions,
      {
        id: `DUTYLOG-${state.clock.yearIndex}-${state.clock.day}-${duty.id}`,
        dutyId: duty.id,
        workerId,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        status,
      },
    ].slice(-MAX_DUTY_COMPLETIONS);
    duties[index] = {
      ...duty,
      lastDoneYearIndex: state.clock.yearIndex,
      lastDoneDay: state.clock.day,
    };
  }
  return withStandingDuties(next, { duties, completions });
}

/** Standing duties overdue by their interval. */
export function standingDutyAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
}[] {
  const current = standingDutiesFor(state);
  if (current === undefined) return [];
  const now = state.clock.yearIndex * 365 + state.clock.day;
  return current.duties
    .filter(
      (duty) =>
        now - (duty.lastDoneYearIndex * 365 + duty.lastDoneDay) >=
        duty.intervalDays,
    )
    .map((duty) => ({
      id: `rosters:${duty.id}`,
      kind: 'event' as const,
      message: `Standing ${duty.task} duty overdue`,
      severity: 'medium' as const,
    }));
}

/** Sets a foreman's per-job spending authority. */
export function setSpendLimit(
  state: FarmState,
  workerId: string,
  limitCents: number,
): WorkforceResult {
  if (workerById(state, workerId) === undefined)
    return { ok: false, state, code: 'UNKNOWN_WORKER' };
  if (!Number.isFinite(limitCents) || limitCents < 0) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  const seam = state.workerSeams?.find((item) => item.workerId === workerId);
  return {
    ok: true,
    state: upsertWorkerSeam(state, {
      workerId,
      ...(seam ?? {}),
      spendLimitCents: limitCents,
    }),
    data: { id: workerId, costCents: 0 },
  };
}

/** Hours held back from schedulable crew time per on-call reserve head. */
export const RESERVE_HOURS_PER_ON_CALL_HEAD = 2;

/** Daily crew hours committed to the rostered night reserve. */
export function reserveHoursForState(state: FarmState): number {
  const heads = state.labourReserve?.onCallHead;
  if (heads === undefined || !Number.isFinite(heads)) return 0;
  return (
    Math.max(0, Math.min(MAX_RESERVE_ON_CALL_HEAD_LOCAL, Math.floor(heads))) *
    RESERVE_HOURS_PER_ON_CALL_HEAD
  );
}
const MAX_RESERVE_ON_CALL_HEAD_LOCAL = 10;

/** Crew hours left after the reserve claim, without consuming a whole slot. */
export function crewHoursAfterReserve(
  state: FarmState,
  crewHours: number,
): number {
  if (!Number.isFinite(crewHours)) return 0;
  return Math.max(0, crewHours - reserveHoursForState(state));
}

/** True when a delegated job's cash cost fits the manager's authority. */
export function withinSpendAuthority(
  state: FarmState,
  workerId: string,
  acres: number,
  estimatedCostCents?: number,
): boolean {
  const limit = state.workerSeams?.find(
    (item) => item.workerId === workerId,
  )?.spendLimitCents;
  if (limit === undefined) return true;
  return delegatedJobCostCents(acres, estimatedCostCents) <= limit;
}

/** Assigns a production specialty after checking the worker's skill floor. */
export function setWorkerSpecialty(
  state: FarmState,
  workerId: string,
  specialty: string,
): WorkforceResult {
  const worker = workerById(state, workerId);
  if (worker === undefined) return { ok: false, state, code: 'UNKNOWN_WORKER' };
  if (!isWorkerSpecialtyId(specialty))
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  if (worker.skill < WORKER_SPECIALTIES[specialty].minSkill) {
    return { ok: false, state, code: 'SKILL_TOO_LOW' };
  }
  const seam = state.workerSeams?.find((item) => item.workerId === workerId);
  return {
    ok: true,
    state: upsertWorkerSeam(state, { workerId, ...(seam ?? {}), specialty }),
    data: { id: workerId, costCents: 0 },
  };
}

/**
 * Paid, seeded certification exam. A pass raises real skill and grants the
 * safety certificate; a failure charges the fee with no credential.
 */
export function attemptCertification(
  state: FarmState,
  workerId: string,
  certification: string,
  clock: SimClock,
  seed: string,
): WorkforceResult {
  const worker = workerById(state, workerId);
  if (worker === undefined) return { ok: false, state, code: 'UNKNOWN_WORKER' };
  if (!(CERT_EXAM_IDS as readonly string[]).includes(certification)) {
    return { ok: false, state, code: 'UNKNOWN_PRODUCT' };
  }
  if (worker.certifications?.includes(certification as 'sprayer_applicator')) {
    return { ok: false, state, code: 'ALREADY_CONTAINED' };
  }
  const attempts =
    state.workerSeams?.find((seam) => seam.workerId === workerId)
      ?.certAttempts ?? 0;
  if (attempts >= MAX_CERT_ATTEMPTS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  if (state.finance.cashCents < CERT_EXAM_COST_CENTS) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Certification exam: ${certification}`,
    [
      {
        accountId: 'professional_fees',
        direction: 'debit',
        amountCents: CERT_EXAM_COST_CENTS,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: CERT_EXAM_COST_CENTS,
      },
    ],
  );
  const charged: FarmState = {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
  const seam = charged.workerSeams?.find((item) => item.workerId === workerId);
  const counted: FarmState = upsertWorkerSeam(charged, {
    workerId,
    ...(seam ?? {}),
    certAttempts: attempts + 1,
  });
  const passProbability =
    CERT_EXAM_BASE_PASS_PROB *
    Math.min(1, worker.skill / WORKER_SPECIALTIES.machine_operator.minSkill);
  const passed = bernoulli(
    passProbability,
    seed,
    'labour.cert',
    clock.day,
    `${certification}:${workerId}`,
    attempts,
  );
  if (!passed) {
    return {
      ok: false,
      state: counted,
      code: 'CERT_EXAM_FAILED',
      data: {
        costCents: CERT_EXAM_COST_CENTS,
        passProbability,
        attempts: attempts + 1,
        nextAttemptDay: clock.day + CERT_RETRY_COOLDOWN_DAYS,
      },
    };
  }
  // Mirrors labour-management.trainWorker without importing it: the import
  // would close a cycle through spray-ticket-terms -> delegation.
  const examined =
    counted.labour?.workers.find((item) => item.id === workerId) ?? worker;
  const trained = {
    ...examined,
    skill: Math.min(2, examined.skill + TRAINING_SKILL_GAIN),
    certifications: [
      ...(examined.certifications ?? []),
      certification as 'sprayer_applicator',
    ],
    training: {
      daysCompleted: (examined.training?.daysCompleted ?? 0) + 1,
      lastTrainingYearIndex: clock.yearIndex,
      lastTrainingDay: clock.day,
    },
  };
  const workers = state.labour?.workers.map((item) =>
    item.id === workerId ? trained : item,
  );
  return {
    ok: true,
    state: {
      ...counted,
      labour: {
        ...(counted.labour as NonNullable<FarmState['labour']>),
        workers: workers ?? [],
      },
    },
    data: { id: certification, costCents: CERT_EXAM_COST_CENTS },
  };
}

/** Worker ids published for certification exams. */
export const CERT_EXAM_IDS = [
  'sprayer_applicator',
  'wps_handler',
  'cdl',
  'equipment_training',
] as const;

/** Skill/performance multiplier applied to skill-sensitive care settlement. */
export function workerSkillFactor(
  state: FarmState,
  workerId: string | null,
): number {
  if (workerId === null) return 1;
  const worker = workerById(state, workerId);
  if (worker === undefined) return 1;
  const seam = state.workerSeams?.find((item) => item.workerId === workerId);
  const performance = seam?.performanceScore ?? 0.85;
  const skillBonus = Math.min(0.1, Math.max(0, worker.skill - 0.5) * 0.1);
  return Math.round((0.9 + performance * 0.1 + skillBonus) * 1000) / 1000;
}
