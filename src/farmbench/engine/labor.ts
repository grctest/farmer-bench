/** Defines worker state and calculates availability, skills, pay, and labor costs. */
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
  /** Night review outcome carried into wage settlement. */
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

/** Advances a worker through one day and accrues fatigue. */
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
    worker.fatigue + Math.max(0, input.hoursWorked - 8) * 5,
  );
  return {
    ...worker,
    fatigue,
    payAccruedCents: worker.payAccruedCents + Math.round(pay),
  };
}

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
 * An explicit `failedCriticalPayCents` from the delegation Night pass wins;
 * otherwise a worker marked `failed`/`reviewed_bad` is fully withheld.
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
