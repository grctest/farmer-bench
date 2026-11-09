/** Defines worker state and calculates availability, skills, pay, and labor costs. */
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
}

export interface LabourState {
  readonly workers: readonly WorkerState[];
  readonly wagesPayableCents: number;
}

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

/** Pays accrued wages and clears the accrual. */
export function settleWorkerPay(worker: WorkerState): {
  worker: WorkerState;
  amountCents: number;
} {
  return {
    worker: { ...worker, payAccruedCents: 0 },
    amountCents: worker.payAccruedCents,
  };
}

/** Returns whether a worker is available for the requested hours. */
export function workerAvailable(worker: WorkerState, hours: number): boolean {
  return (
    worker.employed && worker.fatigue < 90 && hours <= worker.shiftHours * 1.5
  );
}

/** Owner labour is unpriced: every owner hour costs exactly zero ledger cents. */
export const OWNER_LABOR_COST_CENTS_PER_HOUR = 0;

export interface OwnerWorkOutcome {
  readonly hoursWorked: number;
  readonly costCents: number;
  readonly retired: false;
  readonly deceased: false;
}

/** Accounts owner labour separately from wages; injury or death handling stays outside. */
export function ownerLaborCostCents(hoursWorked: number): number {
  if (!Number.isFinite(hoursWorked) || hoursWorked < 0) {
    throw new RangeError('owner hours must be finite and non-negative');
  }
  return 0;
}

/** Records unpriced owner work while preserving the no-death, no-retirement rule. */
export function ownerWorkOutcome(hoursWorked: number): OwnerWorkOutcome {
  if (!Number.isFinite(hoursWorked) || hoursWorked < 0) {
    throw new RangeError('owner hours must be finite and non-negative');
  }
  return {
    hoursWorked,
    costCents: 0,
    retired: false,
    deceased: false,
  };
}
