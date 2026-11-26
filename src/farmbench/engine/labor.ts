/** Defines worker state and calculates availability, skills, pay, and labor costs. */
import labourCatalog from '../catalog/data/labour/labour.json' with {
  type: 'json',
};
import { absoluteRunDay } from '../core/calendar.ts';
import type { FarmState } from './state/types.ts';

export interface WorkerInjuryState {
  readonly kind: 'sprain' | 'strain' | 'laceration' | 'heat_stress';
  readonly severity: 'minor' | 'serious';
  readonly daysRemaining: number;
}

/** Structured worker training state exchanged between labor callers. */
export interface WorkerTrainingState {
  readonly daysCompleted: number;
  readonly lastTrainingYearIndex: number;
  readonly lastTrainingDay: number;
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Labor]]
/** Structured worker state exchanged between labor callers. */
export interface WorkerState {
  readonly id: string;
  readonly role: string;
  readonly skill: number;
  readonly hourlyWageCents: number;
  readonly shiftHours: number;
  readonly fatigue: number;
  readonly payAccruedCents: number;
  readonly employed: boolean;
  readonly certifications?: readonly string[];
  readonly hiredDay?: number;
  readonly hiredYearIndex?: number;
  /** Rolling morale 0..100; drifts toward job satisfaction. Provisional. */
  readonly morale?: number;
  /** Active injury that removes the worker from the schedule. Provisional. */
  readonly injury?: WorkerInjuryState;
  /** Accumulated training (a certification can be earned, not just hired). */
  readonly training?: WorkerTrainingState;
  /** Set when the worker resigns; wages accrued before this remain payable. */
  readonly resignedDay?: number;
  readonly resignedYearIndex?: number;
  /** Approved days off; the worker is unavailable and recovers fatigue. */
  readonly timeOffDays?: number;
  /** Worker housing provided by the farm; absence lowers morale. Provisional. */
  readonly housing?: 'provided' | 'none';
  /**
   * Last manual review outcome, stamped only by `verifyTask` so wage
   * withholding and its release share one writer.
   */
  readonly reviewState?:
    | 'unreviewed'
    | 'reviewed_ok'
    | 'reviewed_bad'
    | 'failed';
  /** Pay withheld on failed critical work, escrowed at Night settlement. */
  readonly failedCriticalPayCents?: number;
  /** Pay actually released at the last Night settlement (survives the zeroing). */
  readonly lastSettledPayCents?: number;
  /** Cumulative withheld wages available for payroll reconciliation. */
  readonly withheldPayCents?: number;
  /**
   * Count of night chores assigned to this hand. Purpose: night work is a real
   * worker hazard, not an owner-only exposure seam. Owner: engine/labor.ts and
   * the assign_task writer. Sync: drives the Night fatigue/recovery pass and the
   * crew-readiness observation; never blocks owner capability tools.
   */
  readonly nightWorkExposure?: number;
  /** Recovery nights still owed after the most recent night assignment. */
  readonly nightWorkRecoveryDays?: number;
}

/** Structured labour state exchanged between labor callers. */
export interface LabourState {
  readonly workers: readonly WorkerState[];
  readonly wagesPayableCents: number;
  /**
   * T11 payroll deadline tracking. The due date is stamped on the first
   * Night with an unpaid wage bill; overdue days count Nights past the
   * deadline; assessed penalty cents prevent double-posting the
   * compounding late charge. All optional so existing saves validate.
   */
  readonly payrollDueDay?: number;
  readonly payrollDueYearIndex?: number;
  readonly payrollOverdueDays?: number;
  readonly payrollPenaltyAssessedCents?: number;
}

/** Structured worker day input exchanged between labor callers. */
export interface WorkerDayInput {
  readonly hoursWorked: number;
  readonly overtimeAllowed: boolean;
  readonly overtimeMultiplier: number;
}

/**
 * Fatigue gained by hours worked above the published 8-hour day.
 * Purpose: single formula for the daily crew pass and one-off chores, so a
 * short assignment never fatigues a hand that has not crossed the threshold.
 * Owner: engine/labor.ts. Sync: gain is relative to current fatigue and is
 * clamped to [0,100] by the caller; hours are finite and non-negative.
 */
export function fatigueGainForHours(hours: number): number {
  if (!Number.isFinite(hours) || hours < 0) {
    throw new RangeError('worked hours must be finite and non-negative');
  }
  return Math.min(100, 5 * Math.max(0, hours - 8));
}

/** Advances a worker through one day and accrues pay and fatigue. */
export function updateWorkerDay(
  worker: WorkerState,
  input: WorkerDayInput,
): WorkerState {
  const overtimeHours = input.overtimeAllowed
    ? Math.max(0, input.hoursWorked - worker.shiftHours)
    : 0;
  const regularHours = Math.min(worker.shiftHours, input.hoursWorked);
  const pay =
    regularHours * worker.hourlyWageCents +
    overtimeHours * worker.hourlyWageCents * input.overtimeMultiplier;
  const fatigue = Math.min(
    100,
    worker.fatigue + fatigueGainForHours(input.hoursWorked),
  );
  return {
    ...worker,
    fatigue,
    payAccruedCents: worker.payAccruedCents + Math.round(pay),
  };
}

/**
 * Fatigue shed at Night by a resting hired hand, whether idle or on approved
 * leave. Purpose: published recovery lever that keeps ordinary hands from
 * locking themselves out at the 90-point availability cutoff. Owner:
 * engine/labor.ts. Sync: the Night labor loop is the sole writer and uses the
 * same constant for the `timeOffDays` branch, which additionally lifts morale.
 */
export const NIGHT_FATIGUE_RECOVERY_POINTS = 12;

/** Back-compatible alias for the published Night fatigue recovery points. */
export const FATIGUE_RECOVERY_PER_NIGHT = NIGHT_FATIGUE_RECOVERY_POINTS;

/** Structured outcome of a Night wage settlement. */
export interface WorkerPaySettlement {
  readonly worker: WorkerState;
  /** Wages actually released to wages-payable. */
  readonly amountCents: number;
  /** Wages escrowed because critical work failed review. */
  readonly withheldCents: number;
  /** Agent-visible notice when review blocked part of the pay. */
  readonly notice?: {
    readonly code: 'CRITICAL_TASK_REVIEW_FAILED';
    readonly workerId: string;
    readonly withheldCents: number;
    readonly enablingTool: string;
  };
}

/**
 * Pays accrued wages, withholding pay on critical work that failed review.
 * Purpose: an explicit `failedCriticalPayCents` from the task-derived authority
 * wins; otherwise the worker-level outcome stamped by `verifyTask` withholds.
 * Owner: engine/labor.ts. Sync: `verifyTask` is the sole writer of the worker
 * review flag, so one path can release what another withheld.
 */
export function settleWorkerPay(
  worker: WorkerState,
  failedCriticalPayCents?: number,
): WorkerPaySettlement {
  const accrued = worker.payAccruedCents;
  const reviewFailed =
    worker.reviewState === 'failed' || worker.reviewState === 'reviewed_bad';
  const requested = failedCriticalPayCents ?? (reviewFailed ? accrued : 0);
  const withheldCents = Math.max(
    0,
    Math.min(accrued, Number.isFinite(requested) ? Math.round(requested) : 0),
  );
  const amountCents = accrued - withheldCents;
  const {
    reviewState: _review,
    failedCriticalPayCents: _failed,
    ...rest
  } = worker;
  void _review;
  void _failed;
  return {
    worker: {
      ...rest,
      payAccruedCents: 0,
      lastSettledPayCents: amountCents,
      ...(worker.withheldPayCents !== undefined || withheldCents > 0
        ? { withheldPayCents: (worker.withheldPayCents ?? 0) + withheldCents }
        : {}),
    },
    amountCents,
    withheldCents,
    ...(withheldCents > 0
      ? {
          notice: {
            code: 'CRITICAL_TASK_REVIEW_FAILED' as const,
            workerId: worker.id,
            withheldCents,
            enablingTool: 'verify_task',
          },
        }
      : {}),
  };
}

/**
 * Withholding invariant for one worker: an escrowed wage must have an
 * unreviewed failed critical task behind it (a `reviewed_bad` outcome keeps
 * the hold by design). Purpose: verifyTask calls this after re-opening a
 * failed task so a released hold cannot silently remain on the worker seam.
 * Owner: engine/labor.ts. Sync: `withheldPayCents` is the only wage-escrow seam;
 * do not add a second withholding field without updating this check.
 */
export function assertWithholdingReconciled(
  state: FarmState,
  workerId: string,
): void {
  const worker = state.labour?.workers.find((entry) => entry.id === workerId);
  if (worker === undefined) return;
  const tasks = state.taskAssignments ?? [];
  const unreviewedFailure = tasks.some(
    (task) =>
      task.workerId === workerId &&
      task.status === 'failed' &&
      task.reviewState === undefined,
  );
  const reviewedBad = tasks.some(
    (task) => task.workerId === workerId && task.reviewState === 'reviewed_bad',
  );
  if (
    !unreviewedFailure &&
    !reviewedBad &&
    (worker.withheldPayCents ?? 0) > 0
  ) {
    throw new TypeError(
      `worker ${workerId} retains withheld pay with no unreviewed failed task`,
    );
  }
}

/** Failed critical-task pay for one worker, priced from the task hours. */
export function failedReviewWithholdingCents(
  state: FarmState,
  worker: WorkerState,
): number {
  const tasks = state.taskAssignments ?? [];
  return tasks
    .filter(
      (task) =>
        task.workerId === worker.id &&
        task.status === 'failed' &&
        task.reviewState !== 'reviewed_ok',
    )
    .reduce(
      (total, task) =>
        total +
        Math.max(0, Math.round((task.hours ?? 0) * worker.hourlyWageCents)),
      0,
    );
}

/** Returns whether a worker is available for the requested hours. */
export function workerAvailable(worker: WorkerState, hours: number): boolean {
  return (
    worker.employed &&
    worker.injury === undefined &&
    worker.fatigue < 90 &&
    hours <= worker.shiftHours * 1.5
  );
}

/** Owner labour is unpriced: every owner hour costs exactly zero ledger cents. */
export const OWNER_LABOR_COST_CENTS_PER_HOUR = 0;

/**
 * Owner-operator daily hours band.
 * Purpose: single state/catalog-derived authority for the 12 h cap and 1.5x
 * overtime band, replacing caller-supplied economics in owner bookings.
 * Owner: catalog/data/labour/labour.json (provenance: estimate/low).
 * Sync: must track the `owner_operator` block validated by catalog/labour.ts.
 */
export const OWNER_OPERATOR_BANDS = {
  maxHoursPerDay: labourCatalog.owner_operator.max_hours_per_day,
  overtimeMultiplier: labourCatalog.owner_operator.overtime_multiplier,
} as const;

/** Hours one active/paused work order charges an operator per phase tick. */
export const HOURS_PER_ORDER_PHASE_TICK = 2;

/** Hard physical bound applied to the persisted daily-hours seams. */
const MAX_DAILY_WORKED_HOURS = 24;

/**
 * Reads hours an operator has already worked on one absolute day.
 * Purpose: a multi-stop day must accumulate against the day, not the order,
 * so the 1.5x shift band cannot be bypassed by splitting work into orders.
 * Owner: engine/labor.ts. Sync: a missing seam or a different day returns 0;
 * the stored value is clamped to a 24-hour physical day.
 */
export function operatorHoursWorkedOnDay(
  state: FarmState,
  operatorId: string,
  absoluteDay: number,
): number {
  const seam = state.workerSeams?.find(
    (entry) => entry.workerId === operatorId,
  );
  if (seam === undefined || seam.hoursWorkedTodayDay !== absoluteDay) return 0;
  const hours = seam.hoursWorkedToday ?? 0;
  return Number.isFinite(hours)
    ? Math.max(0, Math.min(MAX_DAILY_WORKED_HOURS, hours))
    : 0;
}

/** Clock-keyed form of the daily shift-cap gate used by both booking paths. */
export function workerWithinDailyShiftCap(
  state: FarmState,
  worker: WorkerState,
  requestedHours: number,
): boolean {
  return withinOperatorDailyShiftCap(
    state,
    worker,
    requestedHours,
    absoluteRunDay(state.clock.yearIndex, state.clock.day),
  );
}

/** True when the operator daily band still fits the requested hours. */
export function withinOperatorDailyShiftCap(
  state: FarmState,
  worker: WorkerState,
  requestedHours: number,
  absoluteDay: number,
): boolean {
  if (!Number.isFinite(requestedHours) || requestedHours < 0) return false;
  return (
    operatorHoursWorkedOnDay(state, worker.id, absoluteDay) + requestedHours <=
    worker.shiftHours * 1.5
  );
}

/**
 * Accumulates one progressed order's hours against the operator's day seam.
 * Purpose: the daily gate sees the whole day's booked work at the next binding.
 * Owner: engine/labor.ts. Sync: absolute-day keyed and Night-cleared.
 */
export function recordOperatorHoursWorked(
  state: FarmState,
  operatorId: string,
  hours: number,
  absoluteDay: number,
): FarmState {
  if (!Number.isFinite(hours) || hours <= 0 || operatorId === 'W-owner') {
    return state;
  }
  const before = operatorHoursWorkedOnDay(state, operatorId, absoluteDay);
  const after = Math.min(MAX_DAILY_WORKED_HOURS, before + hours);
  const seams = state.workerSeams ?? [];
  const workerSeams = seams.some((entry) => entry.workerId === operatorId)
    ? seams.map((entry) =>
        entry.workerId === operatorId
          ? {
              ...entry,
              hoursWorkedToday: after,
              hoursWorkedTodayDay: absoluteDay,
            }
          : entry,
      )
    : [
        ...seams,
        {
          workerId: operatorId,
          hoursWorkedToday: after,
          hoursWorkedTodayDay: absoluteDay,
        },
      ];
  return { ...state, workerSeams };
}

/** Clears the per-operator daily-hours seam at Night. */
export function resetOperatorDailyHoursNight(
  state: FarmState,
  absoluteDay: number,
): FarmState {
  const seams = state.workerSeams;
  if (seams === undefined) return state;
  const workerSeams = seams.map((entry) =>
    entry.hoursWorkedToday === undefined
      ? entry
      : { ...entry, hoursWorkedToday: 0, hoursWorkedTodayDay: absoluteDay },
  );
  return workerSeams.every((entry, index) => entry === seams[index])
    ? state
    : { ...state, workerSeams };
}

/** Structured owner work outcome exchanged between labor callers. */
export interface OwnerWorkOutcome {
  readonly hoursWorked: number;
  readonly costCents: number;
  readonly retired: boolean;
  readonly deceased: boolean;
}

/** Accounts owner labour separately from wages; injury or death handling stays outside. */
export function ownerLaborCostCents(hoursWorked: number): number {
  if (!Number.isFinite(hoursWorked) || hoursWorked < 0) {
    throw new RangeError('owner hours must be finite and non-negative');
  }
  return 0;
}

/**
 * Records unpriced owner work. Retirement removes operator hours and death
 * ends the run; active and ill owners keep working at the lifecycle factor.
 */
export function ownerWorkOutcome(
  hoursWorked: number,
  lifecycle?: import('./owner-lifecycle.ts').OwnerLifecycleState,
): OwnerWorkOutcome {
  if (!Number.isFinite(hoursWorked) || hoursWorked < 0) {
    throw new RangeError('owner hours must be finite and non-negative');
  }
  const status = lifecycle?.status ?? 'active';
  return {
    hoursWorked: status === 'active' || status === 'ill' ? hoursWorked : 0,
    costCents: 0,
    retired: status === 'retired',
    deceased: status === 'deceased',
  };
}
