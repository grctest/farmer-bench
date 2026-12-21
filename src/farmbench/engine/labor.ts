/** Defines worker state and calculates availability, skills, pay, and labor costs. */
import labourCatalog from '../catalog/data/labour/labour.json' with {
  type: 'json',
};
import { absoluteRunDay } from '../core/calendar.ts';
import {
  FLOWER_STEMS_PER_BUNCH,
  type FlowerCropId,
} from './flower-contract.ts';
import { flowerCutPPEStocked } from './labour-compliance.ts';
import type { FarmState } from './state/types.ts';

export const FLOWER_CUT_SPECIALTY = {
  id: 'flower_cutter',
  label: 'Cut-flower harvesting',
  minSkill: 0.6,
} as const;

export const FLOWER_CUT_HOURS_PER_ACRE: Readonly<Record<string, number>> = {
  cut_flowers: 12,
  sunflower_flowers: 8,
};

export const FLOWER_CUT_STEM_CUT_RATE = 2500;

export function flowerCutBookedHours(
  cropId: FlowerCropId,
  acres: number,
  bunchesPerAcre: number,
): number {
  const stems =
    Math.max(0, acres) *
    Math.max(0, bunchesPerAcre) *
    FLOWER_STEMS_PER_BUNCH[cropId];
  const hours = stems / FLOWER_CUT_STEM_CUT_RATE;
  return Number.isFinite(hours) && hours > 0
    ? Math.round(Math.min(24, hours) * 100) / 100
    : 0;
}

export interface FlowerCutLabourPosting {
  readonly key: string;
  readonly cropId: string;
  readonly yearIndex: number;
  readonly cut: number;
  readonly workerId: string;
  readonly hours: number;
  readonly payCents: number;
}

export interface FlowerCutLabourState {
  readonly postings: readonly FlowerCutLabourPosting[];
}

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly flowerCutLabour?: FlowerCutLabourState;
  }
}

export interface WorkerInjuryState {
  readonly kind: 'sprain' | 'strain' | 'laceration' | 'heat_stress';
  readonly severity: 'minor' | 'serious';
  readonly daysRemaining: number;
}

export interface WorkerIllnessState {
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
  /** Seeded temporary illness absence that removes the worker from work. */
  readonly illness?: WorkerIllnessState;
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
  /**
   * Hours that earn pay when they differ from hours worked. Purpose: a crew
   * cost settled once against a day's schedule (for example the dairy milking
   * routine) is paid on its cadence authority while fatigue stays tied to the
   * hours actually worked. Defaults to `hoursWorked`.
   */
  readonly paidHours?: number;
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
  const paidHours = input.paidHours ?? input.hoursWorked;
  const overtimeHours = input.overtimeAllowed
    ? Math.max(0, paidHours - worker.shiftHours)
    : 0;
  const regularHours = Math.min(worker.shiftHours, paidHours);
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

export function flowerCutHoursForAcres(cropId: string, acres: number): number {
  const rate = FLOWER_CUT_HOURS_PER_ACRE[cropId];
  if (rate === undefined || !Number.isFinite(acres) || acres <= 0) return 0;
  return Math.round(Math.min(24, acres * rate) * 100) / 100;
}

export function flowerCutHoursValueFactor(hours: number): number {
  if (!Number.isFinite(hours) || hours <= 0) return 1;
  const physicalDay = Math.max(1, MAX_DAILY_WORKED_HOURS);
  return (
    Math.round(
      Math.max(0.5, Math.min(1, physicalDay / (physicalDay + hours))) * 1000,
    ) / 1000
  );
}

export function flowerCutPostingKey(
  cropId: string,
  yearIndex: number,
  cut: number,
  scope?: string,
): string {
  const base = `${cropId}:${yearIndex}:${cut}`;
  return scope === undefined || scope.length === 0 ? base : `${base}:${scope}`;
}

export function flowerCutLabourPosting(
  state: FarmState,
  key: string,
): FlowerCutLabourPosting | undefined {
  return state.extendedSystems?.flowerCutLabour?.postings.find(
    (posting) => posting.key === key,
  );
}

export interface FlowerCutLabourResult {
  readonly state: FarmState;
  readonly posting?: FlowerCutLabourPosting;
  readonly reason?: string;
  /**
   * Domain rejection code when no posting was written. Purpose: the harvest
   * completion surfaces the same code on its refusal notice instead of
   * settling the cut without a crew. Owner: engine/labor.ts. Sync: codes stay
   * in the tool result taxonomy (`WORKER_NOT_EMPLOYED`, `PPE_REQUIRED`,
   * `OPERATOR_EXHAUSTED`, `PREREQUISITE`).
   */
  readonly code?: string;
  /** Tool that resolves the refusal (hire a cutter, buy gloves). */
  readonly enablingTool?: 'hire_worker' | 'buy_ppe';
}

// @lat: [[flowers#Ornamental flower enterprise#Cooler capacity and enterprise budget]]
export function postFlowerCutLabour(
  state: FarmState,
  input: {
    readonly cropId: string;
    readonly yearIndex: number;
    readonly cut: number;
    readonly acres: number;
    readonly workerId: string;
    /**
     * Optional settlement scope (field/zone) appended to the posting key.
     * Purpose: two fields or zones cutting the same crop-year-cut must each
     * book their own labour instead of deduping into the first one.
     */
    readonly scope?: string;
  },
): FlowerCutLabourResult {
  const key = flowerCutPostingKey(
    input.cropId,
    input.yearIndex,
    input.cut,
    input.scope,
  );
  const existing = flowerCutLabourPosting(state, key);
  if (existing !== undefined) return { state, posting: existing };
  const worker = state.labour?.workers.find(
    (candidate) => candidate.id === input.workerId,
  );
  if (worker === undefined || !worker.employed) {
    return {
      state,
      reason: 'an employed worker is required for a flower cut',
      code: 'WORKER_NOT_EMPLOYED',
      enablingTool: 'hire_worker',
    };
  }
  if (!flowerCutPPEStocked(state)) {
    return {
      state,
      reason: 'cut_gloves PPE is required for a flower cut (buy_ppe)',
      code: 'PPE_REQUIRED',
      enablingTool: 'buy_ppe',
    };
  }
  const hours = flowerCutHoursForAcres(input.cropId, input.acres);
  if (hours <= 0) {
    return {
      state,
      reason: 'no published cut rate for these acres',
      code: 'PREREQUISITE',
    };
  }
  if (
    !withinOperatorDailyShiftCap(
      state,
      worker,
      hours,
      absoluteRunDay(state.clock.yearIndex, state.clock.day),
    )
  ) {
    return {
      state,
      reason: 'flower cut exceeds the daily shift cap',
      code: 'OPERATOR_EXHAUSTED',
      enablingTool: 'hire_worker',
    };
  }
  const updated = updateWorkerDay(worker, {
    hoursWorked: hours,
    overtimeAllowed: true,
    overtimeMultiplier: OWNER_OPERATOR_BANDS.overtimeMultiplier,
  });
  const workedState = recordOperatorHoursWorked(
    state,
    worker.id,
    hours,
    absoluteRunDay(state.clock.yearIndex, state.clock.day),
  );
  const payCents = updated.payAccruedCents - worker.payAccruedCents;
  const posting: FlowerCutLabourPosting = {
    key,
    cropId: input.cropId,
    yearIndex: input.yearIndex,
    cut: input.cut,
    workerId: input.workerId,
    hours,
    payCents,
  };
  return {
    state: {
      ...workedState,
      labour: {
        ...(state.labour ?? { workers: [], wagesPayableCents: 0 }),
        workers: state.labour?.workers.map((candidate) =>
          candidate.id === worker.id ? updated : candidate,
        ) ?? [updated],
      },
      extendedSystems: {
        ...state.extendedSystems,
        flowerCutLabour: {
          postings: [
            ...(state.extendedSystems?.flowerCutLabour?.postings ?? []),
            posting,
          ],
        },
      },
    },
    posting,
  };
}

// @lat: [[community-welfare#Community and welfare#Owner work capacity]]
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
 * Pays accrued wages, withholding pay only on the task-derived failed-critical
 * amount supplied by the Night ledger once-key.
 * Purpose: the escrow is bounded by a specific failed ticket priced once at
 * settlement, never by a worker-level review label. A `reviewed_bad` outcome is
 * a settled/verified ticket, not an open failure, so it must never re-withhold
 * a hand's whole accrual on every Night (LCF-01). Owner: engine/labor.ts. Sync:
 * the once-key lives in the Night caller (`justFailedTaskIds`) and the matching
 * release lives in `verifyTask`; this function only prices the hold.
 */
export function settleWorkerPay(
  worker: WorkerState,
  failedCriticalPayCents?: number,
): WorkerPaySettlement {
  const accrued = worker.payAccruedCents;
  // Only the explicit task-derived amount can withhold. A worker review label
  // is a quality signal (`taskReviewScore`/`reviewState`), not a wage hold:
  // using it here re-withheld a reviewed-bad hand's entire accrual nightly.
  const requested = failedCriticalPayCents ?? 0;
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
 * unreviewed failed task behind it, or a reviewed-bad ticket whose escrow has
 * not yet been released by `verifyTask`. `withheldPayCents` is the only
 * wage-escrow seam; do not add a second withholding field without updating this
 * check.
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

/**
 * Pay withheld for one failed ticket, priced from that ticket's hours and the
 * worker's persisted wage. One authority for both the Night hold and its
 * release by `verifyTask`, so the two amounts can never disagree (LCF-01).
 */
export function failedTaskWithholdingCents(
  worker: WorkerState,
  hours: number | undefined,
): number {
  return Math.max(0, Math.round((hours ?? 0) * worker.hourlyWageCents));
}

/**
 * Failed critical-task pay for one worker, priced from the task hours.
 * The caller passes a once-keyed view (only tickets that just failed on this
 * Night), so an already-withheld ticket contributes zero on later Nights.
 */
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
      (total, task) => total + failedTaskWithholdingCents(worker, task.hours),
      0,
    );
}

// @lat: [[community-welfare#Community and welfare#Owner wellbeing]]
/** Returns whether a worker is available for the requested hours. */
export function workerAvailable(worker: WorkerState, hours: number): boolean {
  return (
    worker.employed &&
    worker.injury === undefined &&
    worker.illness === undefined &&
    // Approved time off means unavailable: the rest_worker booking must not
    // be silently overridden by dispatch or duty assignment.
    (worker.timeOffDays ?? 0) <= 0 &&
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
export const MAX_DAILY_WORKED_HOURS = 24;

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
  const seam = state.workerSeams?.find((entry) => entry.workerId === worker.id);
  const choreHours =
    seam?.choreHoursTodayDay === absoluteDay ? (seam.choreHoursToday ?? 0) : 0;
  if (!Number.isFinite(choreHours) || choreHours < 0) return false;
  return (
    operatorHoursWorkedOnDay(state, worker.id, absoluteDay) +
      choreHours +
      requestedHours <=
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
}

/** Accounts owner labour separately from wages. */
export function ownerLaborCostCents(hoursWorked: number): number {
  if (!Number.isFinite(hoursWorked) || hoursWorked < 0) {
    throw new RangeError('owner hours must be finite and non-negative');
  }
  return 0;
}

/** Records unpriced operator work without personal life-simulation adjustments. */
export function ownerWorkOutcome(hoursWorked: number): OwnerWorkOutcome {
  if (!Number.isFinite(hoursWorked) || hoursWorked < 0) {
    throw new RangeError('owner hours must be finite and non-negative');
  }
  return {
    hoursWorked,
    costCents: 0,
  };
}

/* ---------------- loader safety (availability + injury) ------------------ */

/** Certification id that clears a hand to run a loader. */
export const LOADER_TRAINING_CERTIFICATION = 'loader_operation';
/** Fatigue points added by a loader tip/rollover incident. */
export const LOADER_INCIDENT_FATIGUE_GAIN = 20;
/** Injury days booked by a loader tip/rollover incident. */
export const LOADER_INCIDENT_INJURY_DAYS = 5;

/** Loader operator-safety gate outcome (availability + injury risk). */
export interface LoaderSafetyGate {
  readonly available: boolean;
  readonly code?:
    | 'LOADER_TRAINING_REQUIRED'
    | 'LOADER_UNSAFE_CONDITION'
    | 'LOADER_OVERLOAD';
  readonly detail?: string;
  readonly injuryRiskPct: number;
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Machinery wear]]
/**
 * Loader-safety availability gate. Purpose: an untrained hand, a grounded
 * machine or an overloaded lift is unavailable for the loader job; the
 * surviving risk prices the Night injury roll. Owner: engine/labor; Sync:
 * training reads the existing `certifications` seam, never a new field.
 */
export function loaderOperatorSafetyGate(
  worker: WorkerState,
  input: {
    readonly trained?: boolean;
    readonly machineCondition: number;
    readonly overloadRatio: number;
  },
): LoaderSafetyGate {
  const certified =
    input.trained ??
    (worker.certifications ?? []).includes(LOADER_TRAINING_CERTIFICATION);
  const overload = Math.max(
    0,
    Math.min(2, Number.isFinite(input.overloadRatio) ? input.overloadRatio : 0),
  );
  const condition = Math.max(
    0,
    Math.min(
      100,
      Number.isFinite(input.machineCondition) ? input.machineCondition : 70,
    ),
  );
  const injuryRiskPct =
    Math.round(Math.max(0, Math.min(1, 0.02 + overload * 0.15)) * 10_000) /
    10_000;
  if (!certified) {
    return {
      available: false,
      code: 'LOADER_TRAINING_REQUIRED',
      detail: `worker ${worker.id} lacks ${LOADER_TRAINING_CERTIFICATION}; train before loader work`,
      injuryRiskPct,
    };
  }
  if (condition < 40) {
    return {
      available: false,
      code: 'LOADER_UNSAFE_CONDITION',
      detail: `loader condition ${condition} is unsafe; repair before dispatch`,
      injuryRiskPct,
    };
  }
  if (overload > 0) {
    return {
      available: false,
      code: 'LOADER_OVERLOAD',
      detail: `load exceeds rating by ${Math.round(overload * 100)}%; reduce the lift`,
      injuryRiskPct,
    };
  }
  if (!workerAvailable(worker, 2)) {
    return {
      available: false,
      code: 'LOADER_UNSAFE_CONDITION',
      detail: `worker ${worker.id} is unavailable for loader work`,
      injuryRiskPct,
    };
  }
  return { available: true, injuryRiskPct };
}

/**
 * Training/repair recovery after a loader incident. Purpose: a retrained hand
 * on a repaired machine returns to the roster; anything else stays gated.
 * Owner: engine/labor; Sync: pure, no state writes.
 */
export function loaderReturnToService(input: {
  readonly trained: boolean;
  readonly machineCondition: number;
}): boolean {
  return (
    input.trained === true &&
    Number.isFinite(input.machineCondition) &&
    input.machineCondition >= 40
  );
}
