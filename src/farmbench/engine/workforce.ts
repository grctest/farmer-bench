/**
 * Workforce depth: production specialties, earned certifications, bounded
 * spending authority and standing duty rosters.
 *
 * The seam is optional: absent rosters leave care ledgers, delegation and
 * settlement exactly as before, so standard golden hashes stay unchanged.
 */
import { uniqueNoticeId } from '../core/ids.ts';
import { bernoulli } from '../core/rng.ts';
import {
  CARE_EXPENSE_ACCOUNTS,
  CARE_TASK_SPECS,
  type CareTask,
  creditCareReserves,
  isCareTask,
  recordCareTask,
} from './care.ts';
import type { SimClock } from './clock.ts';
import {
  BASE_POOL_CREW_DAYS,
  CONTRACTOR_CANCELLATION_PCT,
  CONTRACTOR_SERVICE_IDS,
  CONTRACTOR_SERVICE_LABELS,
  type ContractorService,
  contractorAdjustedRemainingPct,
  contractorAvailableCrewDays,
  contractorContext,
  contractorPriceRateCents,
  contractorWeekQuote,
  PEAK_WEEK,
} from './contractor-capacity.ts';
import { isFlowerCropId } from './flower-contract.ts';
import { workerAvailable, workerWithinDailyShiftCap } from './labor.ts';
import { onboardingHoursFactorForWorker } from './labour-ramp.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { isRationProduct } from './livestock-ration.ts';
import { dieselQuoteCentsPerL, fuelBurnPriceCentsPerL } from './machinery.ts';
import { evaluateWorkSafety, SAFETY_CERTIFICATIONS } from './safety.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import type { FarmState } from './state/types.ts';
import {
  noShowProbFor,
  onboardingPhaseForDay,
  rollTaskAttendance,
  TASK_KIND_SPECS,
  upsertWorkerSeam,
} from './task-assignments.ts';
import { observedWorkWindow, workWindowGate } from './work-windows.ts';

// @lat: [[machinery-labor#Machinery, labor, and stores#Worker skill, authority, and standing rosters#Worker skill, specialties, and authority]]
/** Closed vocabulary of production specialties. */
export const WORKER_SPECIALTIES = {
  milker: { label: 'Milking and parlor care', minSkill: 0.5 },
  stockperson: { label: 'Stock handling and health', minSkill: 0.5 },
  machine_operator: { label: 'Field and harvest machinery', minSkill: 0.6 },
  spray_hand: { label: 'Crop-protection application', minSkill: 0.6 },
  flower_cutter: { label: 'Cut-flower harvesting', minSkill: 0.6 },
} as const;

/** One production specialty id. */
export type WorkerSpecialtyId = keyof typeof WORKER_SPECIALTIES;

/** True when a string names a published specialty. */
export function isWorkerSpecialtyId(value: string): value is WorkerSpecialtyId {
  return Object.hasOwn(WORKER_SPECIALTIES, value);
}

/** Specialty an earned production specialty must match for an operation. */
export const SPECIALTY_FOR_OPERATION: Partial<
  Record<WorkOrderState['operation'], WorkerSpecialtyId>
> = {
  spray: 'spray_hand',
  till: 'machine_operator',
  plant: 'machine_operator',
  fertilize: 'machine_operator',
  harvest: 'machine_operator',
  haul: 'machine_operator',
  transport_machine: 'machine_operator',
  roll: 'machine_operator',
  mulch: 'machine_operator',
  stone_pick: 'machine_operator',
  bale_straw: 'machine_operator',
  mow_forage: 'machine_operator',
  rake_forage: 'machine_operator',
  bale_forage: 'machine_operator',
  irrigate_run: 'machine_operator',
  construct: 'machine_operator',
  milking: 'milker',
};

/**
 * Crop-aware required specialty for an operation. Purpose: an ornamental
 * flower harvest is a hand-cut job owned by the published `flower_cutter`
 * specialty, while every other harvest stays on `machine_operator`. Owner:
 * engine/workforce.ts. Sync: callers pass the order's crop id so a machine
 * operator cannot claim a cut and a flower cutter cannot claim a grain harvest.
 */
export function requiredSpecialtyForOperation(
  operation: WorkOrderState['operation'],
  cropId?: string,
): WorkerSpecialtyId | undefined {
  if (
    operation === 'harvest' &&
    cropId !== undefined &&
    isFlowerCropId(cropId)
  ) {
    return 'flower_cutter';
  }
  return SPECIALTY_FOR_OPERATION[operation];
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
export const MAX_SPEND_AUTHORITY_CENTS = 10_000_000;
/** Fallback diesel burn for one field-work hour when no machine is bound. */
export const ORDER_ESTIMATE_FUEL_L_PER_HOUR = 12;
/** Published machine-wear expense per worked hour (matches `postWorkOrderCosts`). */
export const ORDER_ESTIMATE_WEAR_CENTS_PER_HOUR = 100;
/** Bounded specialty bonus added to the harvest skill factor on a match. */
export const SPECIALTY_SKILL_FACTOR_BONUS = 0.03;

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

/**
 * State-derived cash estimate for one work order. Purpose: spend authority must
 * compare what the order will actually cost (fuel, wear and paid operator
 * hours), not an area proxy that ignores either side. Owner: engine/workforce.
 * Sync: uses the same diesel burn quote (no delivery fee or tier), wear rate
 * and operator wage the settlement paths (`postWorkOrderCosts`, Night
 * payroll) charge.
 * Returns undefined when the order carries no usable rate so callers fall back
 * to the published area proxy.
 */
export function estimatedWorkOrderCostCents(
  state: FarmState,
  order: Pick<
    WorkOrderState,
    'acres' | 'areaRateAcH' | 'operation' | 'machineId' | 'operatorId'
  >,
  operatorId?: string | null,
): number | undefined {
  const rate = order.areaRateAcH;
  if (!Number.isFinite(rate) || rate <= 0) return undefined;
  const acres = Number.isFinite(order.acres) ? Math.max(0, order.acres) : 0;
  if (acres <= 0) return undefined;
  const hours = acres / rate;
  if (!Number.isFinite(hours) || hours <= 0) return undefined;
  const dieselCentsPerL = dieselQuoteCentsPerL({
    supplyShocks: state.supplyShocks,
    market: state.market,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
  });
  const litres = hours * ORDER_ESTIMATE_FUEL_L_PER_HOUR;
  const fuelCents = Math.max(
    1,
    Math.round(litres * fuelBurnPriceCentsPerL(dieselCentsPerL)),
  );
  const wearCents = Math.round(hours * ORDER_ESTIMATE_WEAR_CENTS_PER_HOUR);
  const operator =
    operatorId === undefined || operatorId === null
      ? order.operatorId
      : operatorId;
  const worker =
    operator === undefined || operator === null
      ? undefined
      : workerById(state, operator);
  const labourCents = Math.round(hours * (worker?.hourlyWageCents ?? 0));
  const total = fuelCents + wearCents + labourCents;
  return Number.isFinite(total) && total > 0 ? total : undefined;
}

/**
 * Delegated spend basis for one order: the state-derived estimate when the
 * order's geometry supports one, otherwise the published acre proxy.
 */
export function delegatedJobCostCentsForOrder(
  state: FarmState,
  order: Pick<
    WorkOrderState,
    'acres' | 'areaRateAcH' | 'operation' | 'machineId' | 'operatorId'
  >,
  operatorId?: string | null,
): number {
  return delegatedJobCostCents(
    order.acres,
    estimatedWorkOrderCostCents(state, order, operatorId),
  );
}

/** Bounds on standing duty and completion records. */
export const MAX_STANDING_DUTIES = 16;
export const MAX_DUTY_COMPLETIONS = 64;
export const MAX_DUTY_INTERVAL_DAYS = 30;

/**
 * Minimum skill for each care task on the standing-duty and husbandry paths.
 * Purpose: the published 0.5 specialty floor and lower routine-care bar gate
 * the operator actually doing livestock work, not just the specialty label.
 * Owner: engine/workforce.ts. Sync: keys are `CareTask` values; a missing entry
 * defaults to the 0.3 general-care floor.
 */
export const SKILL_REQUIRED_FOR_CARE_TASK: Readonly<
  Partial<Record<CareTask | 'flower_cut', number>>
> = {
  vaccinate: 0.5,
  deworm: 0.5,
  foot_trim: 0.5,
  shear: 0.5,
  vet: 0.5,
  flower_cut: 0.6,
};

/** General-care skill floor applied when a task has no published higher bar. */
export const GENERAL_CARE_MIN_SKILL = 0.3;

/**
 * Earned production specialty required for health-sensitive care tasks.
 * Purpose: a stockperson qualification carries a real advantage on invasive
 * and inspection work instead of being cosmetic on the duty path.
 * Owner: engine/workforce.ts. Sync: values must stay `WORKER_SPECIALTIES` keys.
 */
export const SPECIALTY_FOR_CARE_TASK: Readonly<
  Partial<Record<CareTask | 'flower_cut', string>>
> = {
  vaccinate: 'stockperson',
  deworm: 'stockperson',
  foot_trim: 'stockperson',
  vet: 'stockperson',
  inspect: 'stockperson',
  shear: 'stockperson',
  flower_cut: 'flower_cutter',
};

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

/**
 * One spray standing duty: a hand reserved on a day cadence for crop
 * protection. Purpose: a spray hand can be rostered without pretending the
 * care-task ledger performed an application. Owner: engine/workforce; sync:
 * the interval is in crop-year days and the stamp uses absolute day ordinals.
 */
export interface SprayStandingDutyRecord {
  readonly id: string;
  readonly fieldId?: string | undefined;
  readonly assignees: readonly string[];
  readonly intervalDays: number;
  readonly lastDoneYearIndex: number;
  readonly lastDoneDay: number;
  /** Completed rounds; rotates the assignee list deterministically. */
  readonly roundCount?: number;
}

/** Optional spray-specific standing-duty seam. */
export interface SprayStandingDutiesState {
  readonly duties: readonly SprayStandingDutyRecord[];
}

/** Augmentation: rosters are optional and canonically omitted. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly standingDuties?: StandingDutiesState;
    readonly sprayStandingDuties?: SprayStandingDutiesState;
  }
}

/** Result of a workforce action. */
export type WorkforceResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly id: string;
        readonly costCents: number;
        readonly careScope?: 'herd' | 'reservation_only';
      };
    }
  | {
      readonly ok: false;
      readonly state: FarmState;
      readonly code: string;
      readonly data?: {
        readonly costCents?: number;
        readonly passProbability?: number;
        readonly attempts?: number;
        readonly nextAttemptDay?: number;
        readonly nextAttemptYearIndex?: number;
        readonly certification?: string;
        readonly enablingTool?: string;
        readonly workerId?: string;
        readonly field?: string;
        readonly reason?: string;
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

/**
 * Squad id for an operator: the real id of the supervising foreman. A hand joins
 * its manager's squad, and the owner or a non-worker operator is in the owner squad.
 */
export function squadIdForOperator(
  state: FarmState,
  operatorId: string | null | undefined,
): string {
  if (
    operatorId === null ||
    operatorId === undefined ||
    operatorId === 'W-owner' ||
    operatorId === 'CONTRACTOR'
  ) {
    return 'W-owner';
  }
  const worker = workerById(state, operatorId);
  if (worker === undefined) return 'W-owner';
  if (worker.role === 'foreman') return worker.id;
  const managerId = state.workerSeams?.find(
    (seam) => seam.workerId === operatorId,
  )?.managerId;
  if (managerId !== undefined) {
    const manager = workerById(state, managerId);
    if (
      manager !== undefined &&
      manager.employed &&
      manager.role === 'foreman'
    ) {
      return manager.id;
    }
  }
  return 'W-owner';
}

/**
 * Single authority for the equipment-operation safety certificate gate (CD-02).
 * Purpose: a matching machine-operator specialty alone must not qualify a hand
 * for till/plant/harvest/roll/construct work; `equipment_training` is earned via
 * `attemptCertification` and is checked through `evaluateWorkSafety`. Spray,
 * milking and CDL haul/transport keep their own published gates and are left to
 * those authorities. State-derived and deterministic: only the worker's stored
 * certifications decide the verdict. Owner: engine/workforce.ts. Sync: dispatch
 * (`operatorQualifiedForOperation`) and work-order activation must call this
 * same helper so both surfaces agree.
 */
export function equipmentOperationSafetyGate(
  state: FarmState,
  workerId: string,
  operation: string,
):
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly code:
        | 'NOT_CERTIFIED'
        | 'REGULATORY_BLOCK'
        | 'WORKER_NOT_EMPLOYED';
      readonly data: Readonly<Record<string, unknown>>;
    } {
  const worker = workerById(state, workerId);
  if (worker === undefined || !worker.employed) {
    return {
      ok: false,
      code: 'WORKER_NOT_EMPLOYED',
      data: { workerId, operation },
    };
  }
  if (
    operation === 'spray' ||
    operation === 'milking' ||
    operation === 'haul' ||
    operation === 'transport_machine'
  ) {
    return { ok: true };
  }
  const gate = evaluateWorkSafety({
    task: 'equipment_operation',
    certifications: SAFETY_CERTIFICATIONS.filter((cert) =>
      (worker.certifications ?? []).includes(cert),
    ),
  });
  if (gate.code === 'OK') return { ok: true };
  return {
    ok: false,
    code:
      gate.code === 'REGULATORY_BLOCK' ? 'REGULATORY_BLOCK' : 'NOT_CERTIFIED',
    data: {
      workerId,
      operation,
      required: 'equipment_training',
      enablingTool: 'manage_workforce',
      reasons: gate.reasons,
    },
  };
}

/**
 * Reason a named hand cannot perform one care task, or undefined when eligible.
 * Purpose: one authority for skill, specialty and availability so rostering,
 * manual rounds and the Night rotation cannot disagree about qualifications.
 * Owner: engine/workforce.ts. Sync: skill and specialty come from the published
 * care-task maps; availability comes from `workerAvailable`.
 */
function careTaskBlocker(
  state: FarmState,
  task: CareTask,
  workerId: string,
): { readonly code: string; readonly enablingTool: string } | undefined {
  const worker = workerById(state, workerId);
  if (worker === undefined) {
    return { code: 'UNKNOWN_WORKER', enablingTool: 'hire_worker' };
  }
  if (
    worker.skill <
    (SKILL_REQUIRED_FOR_CARE_TASK[task] ?? GENERAL_CARE_MIN_SKILL)
  ) {
    return { code: 'SKILL_TOO_LOW', enablingTool: 'train_worker' };
  }
  const needed = SPECIALTY_FOR_CARE_TASK[task];
  if (needed !== undefined) {
    const assigned = state.workerSeams?.find(
      (seam) => seam.workerId === workerId,
    )?.specialty;
    if (assigned !== needed) {
      return { code: 'SPECIALTY_REQUIRED', enablingTool: 'manage_workforce' };
    }
  }
  if (!workerAvailable(worker, CARE_TASK_SPECS[task].hours)) {
    return { code: 'OPERATOR_EXHAUSTED', enablingTool: 'rest_worker' };
  }
  return undefined;
}

/** Builds a collision-free completion id against the current completion set. */
function nextDutyCompletionId(
  clock: SimClock,
  dutyId: string,
  completions: readonly { readonly id: string }[],
): string {
  return uniqueNoticeId(
    `DUTYLOG-${clock.yearIndex}-${clock.day}-${dutyId}`,
    completions,
  );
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
  if (new Set(assignees).size !== assignees.length) {
    return {
      ok: false,
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'assignees',
        reason: 'duplicate assignee ids are not allowed',
        workerId: assignees.find(
          (assigneeId, index) => assignees.indexOf(assigneeId) !== index,
        ),
      },
    };
  }
  for (const id of assignees) {
    const blocker = careTaskBlocker(state, task, id);
    if (blocker !== undefined) {
      return {
        ok: false,
        state,
        code: blocker.code,
        data: { enablingTool: blocker.enablingTool, workerId: id },
      };
    }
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
    data: {
      id,
      costCents: 0,
      careScope: herdId === undefined ? 'reservation_only' : 'herd',
    },
  };
}

/**
 * Books a spray standing duty for qualified hands on a fixed day cadence.
 * Purpose: reserve crop-protection labour without running the care-task ledger;
 * activation consults the same stamp so a rostered hand cannot double-book.
 * Owner: engine/workforce. Sync: specialty and skill come from the published
 * `WORKER_SPECIALTIES` floor; ids are unique per field.
 */
export function setSprayStandingDuty(
  state: FarmState,
  assignees: readonly string[],
  intervalDays: number,
  clock: SimClock,
  fieldId?: string,
): WorkforceResult {
  if (assignees.length === 0) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  if (new Set(assignees).size !== assignees.length) {
    return {
      ok: false,
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'assignees',
        reason: 'duplicate assignee ids are not allowed',
        workerId: assignees.find(
          (assigneeId, index) => assignees.indexOf(assigneeId) !== index,
        ),
      },
    };
  }
  if (
    !Number.isFinite(intervalDays) ||
    intervalDays < 1 ||
    intervalDays > MAX_DUTY_INTERVAL_DAYS
  ) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  if (
    fieldId !== undefined &&
    !state.fields.some((field) => field.id === fieldId)
  ) {
    return { ok: false, state, code: 'UNKNOWN_ID' };
  }
  const sprayHours = TASK_KIND_SPECS.spray.baseHours;
  for (const workerId of assignees) {
    const worker = workerById(state, workerId);
    if (worker === undefined) {
      return { ok: false, state, code: 'UNKNOWN_WORKER' };
    }
    if (
      worker.skill < WORKER_SPECIALTIES.spray_hand.minSkill ||
      state.workerSeams?.find((seam) => seam.workerId === workerId)
        ?.specialty !== 'spray_hand'
    ) {
      return {
        ok: false,
        state,
        code: 'SPECIALTY_REQUIRED',
        data: { enablingTool: 'manage_workforce', workerId },
      };
    }
    if (
      !workerAvailable(worker, sprayHours) ||
      !workerWithinDailyShiftCap(state, worker, sprayHours)
    ) {
      return {
        ok: false,
        state,
        code: 'OPERATOR_EXHAUSTED',
        data: { enablingTool: 'rest_worker', workerId },
      };
    }
  }
  const current = state.extendedSystems?.sprayStandingDuties;
  const duties = current === undefined ? [] : [...current.duties];
  const id = `SPRAY-DUTY-${fieldId ?? 'farm'}`;
  const record: SprayStandingDutyRecord = {
    id,
    ...(fieldId === undefined ? {} : { fieldId }),
    assignees: [...assignees],
    intervalDays: Math.floor(intervalDays),
    lastDoneYearIndex: clock.yearIndex,
    lastDoneDay: clock.day,
  };
  const existing = duties.findIndex((duty) => duty.id === id);
  if (existing >= 0) duties[existing] = record;
  else {
    if (duties.length >= MAX_STANDING_DUTIES) {
      return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
    }
    duties.push(record);
  }
  return {
    ok: true,
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        sprayStandingDuties: { duties },
      },
    },
    data: { id, costCents: 0 },
  };
}

/**
 * True while a hired hand is reserved by a spray standing duty.
 * Purpose: one predicate for activation and the scheduler so a rostered spray
 * hand cannot bind a second order in the same duty window.
 */
export function workerCommittedToSprayDuty(
  state: FarmState,
  workerId: string,
): boolean {
  const duties = state.extendedSystems?.sprayStandingDuties?.duties ?? [];
  const now = state.clock.yearIndex * 365 + state.clock.day;
  return duties.some(
    (duty) =>
      duty.assignees.includes(workerId) &&
      now - (duty.lastDoneYearIndex * 365 + duty.lastDoneDay) <
        duty.intervalDays,
  );
}

/**
 * Records a duty care task with the same feed/water guards as the manual
 * husbandry path: feed needs a real kg ration lot (credited against it), water
 * needs an operating water_system.
 */
function guardedDutyCareTask(
  state: FarmState,
  herdId: string,
  task: CareTask,
  clock: SimClock,
):
  | { readonly ok: true; readonly state: FarmState }
  | {
      readonly ok: false;
      readonly code: string;
      readonly enablingTool: string;
    } {
  if (task === 'feed') {
    const feedLot = state.inventory.find(
      (lot) =>
        lot.unit === 'kg' && lot.quantity > 0 && isRationProduct(lot.productId),
    );
    if (feedLot === undefined) {
      return { ok: false, code: 'PREREQUISITE', enablingTool: 'order_input' };
    }
    const recorded = recordCareTask(state, herdId, task, clock);
    return {
      ok: true,
      state: creditCareReserves(recorded, herdId, task, {
        inventoryLotId: feedLot.id,
      }),
    };
  }
  if (task === 'water') {
    const waterSystem = state.structures.find(
      (structure) => structure.id === 'water_system',
    );
    if (waterSystem === undefined) {
      return {
        ok: false,
        code: 'PREREQUISITE',
        enablingTool: 'repair_infrastructure_asset',
      };
    }
    const recorded = recordCareTask(state, herdId, task, clock);
    return {
      ok: true,
      state: creditCareReserves(recorded, herdId, task, {}),
    };
  }
  return { ok: true, state: recordCareTask(state, herdId, task, clock) };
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
  const blocker = careTaskBlocker(state, duty.task, workerId);
  if (blocker !== undefined) {
    return {
      ok: false,
      state,
      code: blocker.code,
      data: { enablingTool: blocker.enablingTool, workerId },
    };
  }
  const spec = CARE_TASK_SPECS[duty.task];
  // A manual round obeys the same duty window as the Night pass: once this
  // duty has a live completion inside its interval, a repeat must not charge
  // again, append a duplicate completion or inflate the worker's duty hours.
  const nowOrdinal = clock.yearIndex * 365 + clock.day;
  const completedInWindow = (current?.completions ?? []).some(
    (completion) =>
      completion.dutyId === duty.id &&
      completion.status !== 'no_show' &&
      nowOrdinal - (completion.yearIndex * 365 + completion.day) <
        duty.intervalDays,
  );
  if (completedInWindow) {
    return {
      ok: false,
      state,
      code: 'NOT_DUE',
      data: { enablingTool: 'manage_workforce', workerId },
    };
  }
  const worker = workerById(state, workerId);
  if (
    worker === undefined ||
    !workerWithinDailyShiftCap(state, worker, spec.hours)
  ) {
    return {
      ok: false,
      state,
      code: 'OPERATOR_EXHAUSTED',
      data: { enablingTool: 'advance_one_day', workerId },
    };
  }
  if (state.finance.cashCents < spec.costCents) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const guarded =
    duty.herdId === undefined
      ? null
      : guardedDutyCareTask(state, duty.herdId, duty.task, clock);
  if (guarded !== null && !guarded.ok) {
    return {
      ok: false,
      state,
      code: guarded.code,
      data: { enablingTool: guarded.enablingTool, workerId },
    };
  }
  // The husbandry ledger already claimed this task this tick: no second
  // charge and no duplicate completion for the same work.
  if (guarded !== null && guarded.state === state) {
    return {
      ok: false,
      state,
      code: 'NOT_DUE',
      data: { enablingTool: 'manage_workforce', workerId },
    };
  }
  const next = pay(
    guarded === null ? state : guarded.state,
    clock,
    spec.costCents,
    `${spec.label} (duty ${duty.id})`,
    CARE_EXPENSE_ACCOUNTS[duty.task],
  );
  const id = nextDutyCompletionId(clock, duty.id, current?.completions ?? []);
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
    data: {
      id,
      costCents: spec.costCents,
      careScope: duty.herdId === undefined ? 'reservation_only' : 'herd',
    },
  };
}

/**
 * Night pass materializing due duties with seeded attendance. Uncovered
 * duties never stamp the care ledger, so the existing neglect checks see
 * the gap instead of a silent success.
 */
/**
 * Night attendance for spray rosters: the duty window advances and a missed
 * round docks reliability and morale, but no crop chemistry is applied.
 */
export function advanceSprayStandingDuties(
  state: FarmState,
  seed: string,
): FarmState {
  const roster = state.extendedSystems?.sprayStandingDuties;
  if (roster === undefined || roster.duties.length === 0) return state;
  const now = state.clock.yearIndex * 365 + state.clock.day;
  let next = state;
  const duties = roster.duties.map((duty, index) => {
    const last = duty.lastDoneYearIndex * 365 + duty.lastDoneDay;
    if (now - last < duty.intervalDays) return duty;
    const round = Math.max(0, Math.floor(duty.roundCount ?? 0));
    const workerId = duty.assignees[round % duty.assignees.length];
    if (workerId === undefined) return duty;
    const status = rollTaskAttendance({
      seed,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      workerId,
      taskSeq: index + 1,
      noShowProb: noShowProbFor(next, workerId),
    });
    if (status === 'no_show' || status === 'late') {
      const seam = next.workerSeams?.find(
        (entry) => entry.workerId === workerId,
      );
      next = upsertWorkerSeam(next, {
        workerId,
        ...(seam ?? {}),
        incidentCount: (seam?.incidentCount ?? 0) + 1,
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
          ...next.labour,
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
                }
              : worker,
          ),
          wagesPayableCents: next.labour?.wagesPayableCents ?? 0,
        },
        notices: [
          ...next.notices,
          {
            id: uniqueNoticeId(
              `NOTICE-SPRAY-DUTY-${status.toUpperCase()}-${state.clock.yearIndex}-${state.clock.day}-${workerId}`,
              next.notices,
            ),
            day: state.clock.day,
            yearIndex: state.clock.yearIndex,
            phase: state.clock.phase,
            code: status === 'no_show' ? 'DUTY_NO_SHOW' : 'DUTY_LATE',
            message: `spray duty ${status} for ${workerId}; reliability and morale reduced`,
          },
        ],
      };
    }
    return {
      ...duty,
      ...(status === 'no_show'
        ? {}
        : {
            lastDoneYearIndex: state.clock.yearIndex,
            lastDoneDay: state.clock.day,
          }),
      roundCount: round + 1,
    };
  });
  return {
    ...next,
    extendedSystems: {
      ...next.extendedSystems,
      sprayStandingDuties: { duties },
    },
  };
}

export function advanceStandingDuties(
  state: FarmState,
  seed: string,
): FarmState {
  const withSprayDuties = advanceSprayStandingDuties(state, seed);
  const current = standingDutiesFor(withSprayDuties);
  if (current === undefined || current.duties.length === 0) {
    return withSprayDuties;
  }
  const now = state.clock.yearIndex * 365 + state.clock.day;
  let next = withSprayDuties;
  const duties = [...current.duties];
  let completions = [...current.completions];
  for (let index = 0; index < duties.length; index += 1) {
    const duty = duties[index];
    if (duty === undefined) continue;
    const last = duty.lastDoneYearIndex * 365 + duty.lastDoneDay;
    if (now - last < duty.intervalDays) continue;
    // Rotate on this duty's own completion history, not the global list: an
    // unrelated duty's round must not shift who is due on this roster.
    const dutyCompletionCount = completions.filter(
      (completion) => completion.dutyId === duty.id,
    ).length;
    const workerId =
      duty.assignees[dutyCompletionCount % duty.assignees.length] ??
      duty.assignees[0];
    if (workerId === undefined) continue;
    const blocker = careTaskBlocker(next, duty.task, workerId);
    if (blocker !== undefined) {
      next = {
        ...next,
        notices: [
          ...next.notices,
          {
            id: uniqueNoticeId(
              `NOTICE-DUTY-UNAVAILABLE-${state.clock.yearIndex}-${state.clock.day}-${workerId}-${duty.id}`,
              next.notices,
            ),
            day: state.clock.day,
            yearIndex: state.clock.yearIndex,
            phase: state.clock.phase,
            code: 'DUTY_UNAVAILABLE',
            message: `${duty.task} duty skipped for ${workerId}: ${blocker.code} (${blocker.enablingTool})`,
          },
        ],
      };
      completions = [
        ...completions,
        {
          id: nextDutyCompletionId(state.clock, duty.id, completions),
          dutyId: duty.id,
          workerId,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          status: 'no_show' as const,
        },
      ].slice(-MAX_DUTY_COMPLETIONS);
      continue;
    }
    const status = rollTaskAttendance({
      seed,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      workerId,
      taskSeq: index + 1,
      noShowProb: noShowProbFor(state, workerId),
    });
    if (status !== 'no_show' && duty.herdId !== undefined) {
      const guarded = guardedDutyCareTask(
        next,
        duty.herdId,
        duty.task,
        state.clock,
      );
      if (guarded.ok) {
        next = guarded.state;
      } else {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: uniqueNoticeId(
                `NOTICE-DUTY-PREREQUISITE-${state.clock.yearIndex}-${state.clock.day}-${workerId}-${duty.id}`,
                next.notices,
              ),
              day: state.clock.day,
              yearIndex: state.clock.yearIndex,
              phase: state.clock.phase,
              code: 'DUTY_UNAVAILABLE',
              message: `${duty.task} duty skipped for ${workerId}: ${guarded.code} (${guarded.enablingTool})`,
            },
          ],
        };
      }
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
          ...next.labour,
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
        id: nextDutyCompletionId(state.clock, duty.id, completions),
        dutyId: duty.id,
        workerId,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        status,
      },
    ].slice(-MAX_DUTY_COMPLETIONS);
    if (status !== 'no_show') {
      duties[index] = {
        ...duty,
        lastDoneYearIndex: state.clock.yearIndex,
        lastDoneDay: state.clock.day,
      };
    }
  }
  return withStandingDuties(next, { duties, completions });
}

/** Standing duties overdue by their interval, with the next enabling tool. */
export function standingDutyAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool: string;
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
      enablingTool: 'manage_workforce',
    }));
}

/**
 * Sets (or clears) a worker's per-job spending authority. Any employed hand can
 * hold one: the delegation gate fails closed on both the manager and the bound
 * hand, so a normal operator needs a bounded limit before work can be delegated.
 * Passing `null`/`undefined` removes the stored `spendLimitCents`, returning the
 * gate to its fail-closed state.
 */
export function setSpendLimit(
  state: FarmState,
  workerId: string,
  limitCents: number | null | undefined,
): WorkforceResult {
  const worker = workerById(state, workerId);
  if (worker === undefined) return { ok: false, state, code: 'UNKNOWN_WORKER' };
  if (workerId !== 'W-owner' && !worker.employed)
    return { ok: false, state, code: 'WORKER_NOT_EMPLOYED' };
  if (limitCents === null || limitCents === undefined) {
    const existing = state.workerSeams ?? [];
    if (!existing.some((entry) => entry.workerId === workerId)) {
      return { ok: true, state, data: { id: workerId, costCents: 0 } };
    }
    const workerSeams = existing.map((entry) => {
      if (entry.workerId !== workerId) return entry;
      const { spendLimitCents: _cleared, ...rest } = entry;
      void _cleared;
      return rest;
    });
    return {
      ok: true,
      state: { ...state, workerSeams },
      data: { id: workerId, costCents: 0 },
    };
  }
  if (!Number.isFinite(limitCents) || limitCents < 0) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  if (limitCents > MAX_SPEND_AUTHORITY_CENTS) {
    return { ok: false, state, code: 'AUTHORITY_EXCEEDED' };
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

/**
 * Daily crew hours requested by rostered standing duties before any cap.
 * Purpose: publish the raw claim alongside the capped reserve so an agent can
 * see when booked duties exceed what the assignees can actually cover.
 */
export function dutyHoursRequestedForState(state: FarmState): number {
  const duties = state.extendedSystems?.standingDuties?.duties ?? [];
  const total = duties.reduce((sum, duty) => {
    const hours = CARE_TASK_SPECS[duty.task]?.hours ?? 0;
    const interval = Math.max(1, duty.intervalDays);
    return sum + (hours * new Set(duty.assignees).size) / interval;
  }, 0);
  return Number.isFinite(total) ? Math.round(total * 1000) / 1000 : 0;
}

/**
 * Daily crew hours committed to rostered standing duties, capped at each
 * assignee's daily shift capacity. Purpose: a roster is a real capacity claim,
 * so capacity readouts must show the hours it will consume before the agent
 * books more work. Owner: engine/workforce.ts. Sync: derived from
 * `CARE_TASK_SPECS[task].hours`, unique assignees and interval, capped at
 * `shiftHours × 1.5` per hand; an empty roster reserves nothing.
 */
export function dutyHoursReservedForState(state: FarmState): number {
  const duties = state.extendedSystems?.standingDuties?.duties ?? [];
  const claimedByWorker = new Map<string, number>();
  for (const duty of duties) {
    const hours = CARE_TASK_SPECS[duty.task]?.hours ?? 0;
    const interval = Math.max(1, duty.intervalDays);
    const share = hours / interval;
    for (const workerId of new Set(duty.assignees)) {
      claimedByWorker.set(
        workerId,
        (claimedByWorker.get(workerId) ?? 0) + share,
      );
    }
  }
  let total = 0;
  for (const [workerId, claimed] of claimedByWorker) {
    const worker = workerById(state, workerId);
    const cap =
      worker === undefined ? claimed : Math.max(0, worker.shiftHours) * 1.5;
    total += Math.min(claimed, cap);
  }
  return Number.isFinite(total) ? Math.round(total * 1000) / 1000 : 0;
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Labor]]
/** Hours one worker actually completed on standing duties on a given day. */
export function dutyHoursForWorkerOnDay(
  state: FarmState,
  workerId: string,
  yearIndex: number,
  day: number,
): number {
  const roster = state.extendedSystems?.standingDuties;
  if (roster === undefined) return 0;
  const total = roster.completions
    .filter(
      (entry) =>
        entry.workerId === workerId &&
        entry.yearIndex === yearIndex &&
        entry.day === day &&
        entry.status !== 'no_show',
    )
    .reduce((sum, entry) => {
      const duty = roster.duties.find(
        (candidate) => candidate.id === entry.dutyId,
      );
      return (
        sum +
        (duty === undefined ? 0 : (CARE_TASK_SPECS[duty.task]?.hours ?? 0))
      );
    }, 0);
  return Number.isFinite(total) ? Math.round(total * 1000) / 1000 : 0;
}

/** True when a delegated job's cash cost fits the worker's authority. */
export function withinSpendAuthority(
  state: FarmState,
  workerId: string,
  acres: number,
  estimatedCostCents?: number,
): boolean {
  // The owner supervises the farm and is not bound by a delegate seam.
  if (workerId === 'W-owner') return true;
  const limit = state.workerSeams?.find(
    (item) => item.workerId === workerId,
  )?.spendLimitCents;
  // An absent seam means no delegated authority: the approval gate is
  // fail-closed until a bounded limit is set through `setSpendLimit`.
  if (limit === undefined || limit <= 0) return false;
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
  if (!worker.employed)
    return { ok: false, state, code: 'WORKER_NOT_EMPLOYED' };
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

export function certExamPassProbability(
  certification: string,
  skill: number,
): number {
  const floor =
    certification === 'sprayer_applicator' || certification === 'wps_handler'
      ? WORKER_SPECIALTIES.spray_hand.minSkill
      : certification === 'livestock_safety' ||
          certification === 'vet_assistant'
        ? WORKER_SPECIALTIES.stockperson.minSkill
        : WORKER_SPECIALTIES.machine_operator.minSkill;
  const normalizedSkill = Number.isFinite(skill) ? Math.max(0, skill) : 0;
  return CERT_EXAM_BASE_PASS_PROB * Math.min(1, normalizedSkill / floor);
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
  if (!worker.employed) {
    return { ok: false, state, code: 'WORKER_NOT_EMPLOYED' };
  }
  if (!(CERT_EXAM_IDS as readonly string[]).includes(certification)) {
    return { ok: false, state, code: 'UNKNOWN_PRODUCT' };
  }
  if (worker.certifications?.includes(certification as 'sprayer_applicator')) {
    return { ok: false, state, code: 'ALREADY_CONTAINED' };
  }
  const seamBefore = state.workerSeams?.find(
    (seam) => seam.workerId === workerId,
  );
  const attempts = seamBefore?.certAttempts ?? 0;
  if (attempts >= MAX_CERT_ATTEMPTS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  // The published retry cooldown is a real gate: a failed exam stamps the
  // next legal day on the worker seam, so an early retry is refused before any
  // fee is charged. Absolute-day ordinals keep the rule across year boundaries.
  if (seamBefore?.nextAttemptDay !== undefined) {
    const nextYearIndex =
      seamBefore.nextAttemptYearIndex ?? state.clock.yearIndex;
    const nextOrdinal = nextYearIndex * 365 + seamBefore.nextAttemptDay;
    const nowOrdinal = clock.yearIndex * 365 + clock.day;
    if (nowOrdinal < nextOrdinal) {
      return {
        ok: false,
        state,
        code: 'CERT_RETRY_COOLDOWN',
        data: {
          workerId,
          certification,
          attempts,
          nextAttemptDay: seamBefore.nextAttemptDay,
          nextAttemptYearIndex: nextYearIndex,
        },
      };
    }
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
  const passProbability = certExamPassProbability(certification, worker.skill);
  const passed = bernoulli(
    passProbability,
    seed,
    'labour.cert',
    clock.day,
    `${certification}:${workerId}`,
    attempts,
  );
  if (!passed) {
    // Absolute-day arithmetic: a retry near year end must roll into the next
    // crop year instead of storing an impossible day (>365).
    const nextAttemptOrdinal =
      clock.yearIndex * 365 + clock.day + CERT_RETRY_COOLDOWN_DAYS;
    const nextAttemptYearIndex = Math.floor((nextAttemptOrdinal - 1) / 365);
    const nextAttemptDay = nextAttemptOrdinal - nextAttemptYearIndex * 365;
    const cooldownState = upsertWorkerSeam(counted, {
      workerId,
      ...(seam ?? {}),
      certAttempts: attempts + 1,
      nextAttemptDay,
      nextAttemptYearIndex,
    });
    return {
      ok: false,
      state: cooldownState,
      code: 'CERT_EXAM_FAILED',
      data: {
        costCents: CERT_EXAM_COST_CENTS,
        passProbability,
        attempts: attempts + 1,
        nextAttemptDay,
        nextAttemptYearIndex,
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

/** Paid, seeded exam credentials a hired hand can earn. */
export const CERT_EXAM_IDS = [
  'sprayer_applicator',
  'wps_handler',
  'cdl',
  'equipment_training',
  'livestock_safety',
  'vet_assistant',
] as const;

/**
 * Skill/performance/fatigue multiplier applied to skill-sensitive settlement.
 * When `operation` is supplied, a matching production specialty lifts the
 * factor inside the published [0.9..1.1] band.
 */
export function workerSkillFactor(
  state: FarmState,
  workerId: string | null,
  operation?: WorkOrderState['operation'],
  cropId?: string,
): number {
  if (workerId === null) return 1;
  const worker = workerById(state, workerId);
  if (worker === undefined) return 1;
  const seam = state.workerSeams?.find((item) => item.workerId === workerId);
  const performance = seam?.performanceScore ?? 0.85;
  const skillBonus = Math.min(0.1, Math.max(0, worker.skill - 0.5) * 0.1);
  // A matched production specialty lifts the quality of the operation it
  // covers, bounded so the published [0.9..1.1] band still holds.
  const requiredSpecialty =
    operation === undefined
      ? undefined
      : requiredSpecialtyForOperation(operation, cropId);
  const specialtyBonus =
    requiredSpecialty !== undefined && seam?.specialty === requiredSpecialty
      ? SPECIALTY_SKILL_FACTOR_BONUS
      : 0;
  // A tired hand grades the same standing crop worse than a rested one. The
  // debit starts at the published exhaustion-warning band and is capped so a
  // fully fatigued operator still settles a positive lot value.
  const fatigueDebit = Math.min(0.2, Math.max(0, worker.fatigue - 50) / 200);
  // A still-ramping hand grades work below a fully trained one; the onboarding
  // hours multiplier carries the same ramp window used by chores and crew
  // capacity, so the drag is visible in settlement too.
  const onboardingFactor = onboardingHoursFactorForWorker(
    worker,
    onboardingPhaseForDay(state.clock.day),
    state.clock,
  );
  const base = Math.min(
    1.1,
    0.9 + performance * 0.1 + skillBonus + specialtyBonus,
  );
  return (
    Math.round(((base * (1 - fatigueDebit)) / onboardingFactor) * 1000) / 1000
  );
}

/** One contractor service's crew pool for the readout week. */
export interface CrewPoolServiceStatus {
  readonly service: ContractorService;
  readonly label: string;
  readonly poolCrewDays: number;
  readonly bookedCrewDays: number;
  readonly remainingCapacityPct: number;
  readonly availableCrewDays: number;
  readonly quotedRateCents: number;
  readonly peakWeek: number;
}

/** How the engine pools crew capacity across contractor services. */
export interface CrewPoolStatus {
  readonly weekIndex: number;
  readonly yearIndex: number;
  /** `split` when each service draws its own pool; `shared` when one serves both. */
  readonly configuration: 'shared' | 'split';
  readonly basis: string;
  readonly plantAndDrillSharePool: boolean;
  readonly plantPoolCrewDays: number;
  readonly drillPoolCrewDays: number;
  readonly cancellationPct: number;
  readonly services: readonly CrewPoolServiceStatus[];
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Contractor capacity]]
/**
 * Reads the crew pool configuration for the current market week from the engine's
 * per-service pool table and seeded weekly quote, never a UI assumption.
 */
export function crewPoolStatus(state: FarmState, seed: string): CrewPoolStatus {
  const weekIndex = Math.max(0, Math.floor((state.clock.day - 1) / 7));
  const yearIndex = state.clock.yearIndex;
  const services = CONTRACTOR_SERVICE_IDS.map((service) => {
    const quote = contractorWeekQuote(seed, service, weekIndex, yearIndex);
    const context = contractorContext(state, service, weekIndex, yearIndex);
    return {
      service,
      label: CONTRACTOR_SERVICE_LABELS[service],
      poolCrewDays: quote.poolCrewDays,
      bookedCrewDays: quote.bookedCrewDays + (context.bookedCrewDays ?? 0),
      remainingCapacityPct: contractorAdjustedRemainingPct(quote, context),
      availableCrewDays: contractorAvailableCrewDays(quote, context),
      quotedRateCents: contractorPriceRateCents(quote, context),
      peakWeek: PEAK_WEEK[service],
    };
  });
  const plant = services.find((row) => row.service === 'plant');
  const drill = services.find((row) => row.service === 'drill');
  // A shared pool would be one entry drawn once for both services. The
  // capacity model keeps a base entry per service and keys the seeded draw on
  // the service id, so separate entries mean separate pools.
  const sharePool =
    BASE_POOL_CREW_DAYS.plant === BASE_POOL_CREW_DAYS.drill &&
    plant?.poolCrewDays === drill?.poolCrewDays;
  return {
    weekIndex,
    yearIndex,
    configuration: sharePool ? 'shared' : 'split',
    basis:
      'contractor capacity is one seeded weekly crew-day pool per service; ' +
      'contractorPoolCrewDays keys the draw on the service id',
    plantAndDrillSharePool: sharePool,
    plantPoolCrewDays: plant?.poolCrewDays ?? 0,
    drillPoolCrewDays: drill?.poolCrewDays ?? 0,
    cancellationPct: CONTRACTOR_CANCELLATION_PCT,
    services,
  };
}

/** Current cached work-window state plus the outdoor gate the scheduler applies. */
export interface WorkWindowLabourStatus {
  readonly tracked: boolean;
  readonly day: number;
  readonly yearIndex: number;
  readonly smokeIndex: number;
  readonly lightningWindow: boolean;
  readonly restartDelayHours: number;
  readonly gate: {
    readonly code: string;
    readonly enablingTool: string;
    readonly day: number;
    readonly restartDelayHours: number;
  };
}

/**
 * Publishes the engine's current work window for labour reads from the Night-cached
 * seam, so labour status never re-derives weather.
 */
export function workWindowLabourStatus(
  state: FarmState,
): WorkWindowLabourStatus {
  const today = state.extendedSystems?.workWindow?.today;
  const observed = observedWorkWindow(state);
  return {
    tracked: today !== undefined,
    day: today?.day ?? state.clock.day,
    yearIndex: today?.yearIndex ?? state.clock.yearIndex,
    smokeIndex: observed.smokeIndex,
    lightningWindow: observed.lightningWindow,
    restartDelayHours: observed.restartDelayHours,
    gate: workWindowGate(state, 'outdoor'),
  };
}

/** Persisted contractor booking disclosed as recorded-only to labour reads. */
export interface RecordedOnlyContractorBooking {
  readonly bookingId: string;
  readonly service: string;
  readonly fieldId: string | null;
  readonly acres: number | null;
  readonly weekIndex: number | null;
  readonly lockedCostCents: number | null;
  readonly effectKind: 'recorded_only';
}

/**
 * Lists contractor bookings persisted as recorded-only: a haul crew hire books
 * capacity and cost but moves no grain and writes no field effect.
 */
export function recordedOnlyContractorBookingsForState(
  state: FarmState,
): readonly RecordedOnlyContractorBooking[] {
  return state.scheduled
    .filter(
      (item) =>
        item.kind === 'contractor_booking' &&
        item.effectKind === 'recorded_only',
    )
    .map((item) => ({
      bookingId: item.id,
      service: item.productId ?? '',
      fieldId: item.supplierId ?? null,
      acres: item.acres ?? null,
      weekIndex: item.weekIndex ?? null,
      lockedCostCents: item.amountCents ?? null,
      effectKind: 'recorded_only' as const,
    }));
}
