/** Coordinates work-order planning, capacity checks, and scheduled execution. */
import type { EquipmentCatalog } from '../../catalog/equipment.ts';
import type { GrainHandlingCatalog } from '../../catalog/grain-handling.ts';
import type { CropCatalog } from '../../catalog/schemas.ts';
import { absoluteRunDay } from '../../core/calendar.ts';
import { compareCodeUnits } from '../../core/canonical.ts';
import { errorMessage } from '../../core/errors.ts';
import { runNightAutomations } from '../automation.ts';
import { recordCompletedWorkOrder } from '../operations-log.ts';
import type { SimClock } from '../clock.ts';
import { applyCropWorkOrderCompletion } from '../crop-completion.ts';
import { applyFieldOperationCompletion } from '../crop-operations.ts';
import { applyZoneDECommit, isZoneDEOp } from '../crop-zone-commit.ts';
import { applyEffects, type Effect } from '../effects.ts';
import { infrastructureBlocksField } from '../infrastructure-assets.ts';
import { workerAvailable } from '../labor.ts';
import {
  applyMachineWear,
  DIESEL_PRICE_CENTS_PER_L,
  FUEL_DELIVERY_FEE_CENTS_PER_L,
  fuelBulkDiscountRate,
  type MachineWeatherContext,
  machineGrounded,
  machineWorkRateFactor,
  weatherWearMultiplier,
} from '../machinery.ts';
import { workOrderFuelBurnL } from '../machinery-system.ts';
import {
  absoluteDueDay,
  activateWorkOrder,
  advanceWorkOrder,
  boundMachineIds,
  boundOperatorIds,
  cancelWorkOrder,
  commitZone,
  failWorkOrder,
  isOverdue,
  newlyCompletedZones,
  pauseWorkOrder,
  preemptForHigherPriority,
  queueWorkOrder,
  reserveWorkOrder,
  resumeWorkOrder,
  selectNextQueuedOrder,
  sortWorkOrders,
  type WorkOrderState,
} from '../scheduler/work-orders.ts';
import {
  machineCapabilityVerdict,
  type MachineCapabilityCatalog,
} from './machine-capability.ts';
import { notifyZoneCommits } from '../spatial/parallel/rollup-cache.ts';
import { assertStateInvariants } from '../state/invariants.ts';
import type { FarmState } from '../state/types.ts';
import { supplyShockPriceMultiplier } from '../supply-shocks.ts';
import { systemSeed } from '../system-seed.ts';
import {
  cdlGateForHaul,
  FARM_CDL_EXEMPT_MILES,
  haulDistanceKmForDest,
} from '../task-assignments.ts';
import type { TickSystem } from '../tick.ts';
import { tillagePolicyFor } from '../tillage-policy.ts';
import { dailyWeather } from '../weather.ts';
import {
  isOwnerUnavailable,
  ownerCapacityMultiplier,
  slipRate,
  workOrderSlipRate,
} from '../wellbeing-system.ts';
import { type WorkerSpecialtyId, withinSpendAuthority } from '../workforce.ts';
import {
  availableCrewHours,
  type CapacityResources,
  capacityResourcesForState,
  DEFAULT_CAPACITY_RESOURCES,
  phaseCapacity,
  reservePhaseShareHours,
  resolveOverheadReserveHours,
  schedulableCrewSlots,
} from './capacity.ts';
import {
  AUTO_CANCEL_PAUSED_DAYS,
  applyResumeCancel,
  autoResumeDecision,
  autoResumePlan,
  createResumeTelemetry,
  isPaused,
  isStale,
  nightlyOperatorRelease,
  type ObservedConditions,
  OVERDUE_BUMP_CAP,
  overdueCancelDue,
  overdueDays,
  pausedDays,
  reassignStaleMachine,
  recordIdlePausedHours,
  recordResume,
  releaseStaleMachine,
  resumeWindowOpen,
} from './carry-over.ts';
import { applyZoneCompletion, isZoneCommittableOp } from './zone-commit.ts';

/**
 * Converts a crop-settlement fault into terminal-safe bookkeeping.
 *
 * A completed order is terminal: `complete -> failed` is not a legal state
 * transition, so the reason is persisted on the order instead. One notice per
 * order id is emitted, so a repeated sweep cannot duplicate it or throw.
 */
function failCropSettlement(
  state: FarmState,
  order: WorkOrderState,
  clock: SimClock,
  reason: string,
): FarmState {
  const noticeId = `NOTICE-CROP-SETTLEMENT-${order.id}`;
  const workOrders = state.workOrders.map((candidate) => {
    if (candidate.id !== order.id) return candidate;
    if (candidate.status === 'complete') {
      if (candidate.settlementFailedReason === reason) return candidate;
      return { ...candidate, settlementFailedReason: reason };
    }
    return failWorkOrder(candidate, reason);
  });
  const notices = state.notices.some((notice) => notice.id === noticeId)
    ? state.notices
    : [
        ...state.notices,
        {
          id: noticeId,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'CROP_SETTLEMENT_FAILED',
          message: `Work order ${order.id} could not settle: ${reason}`,
        },
      ];
  return { ...state, workOrders, notices };
}

/** Structured scheduler result exchanged between index callers. */
export interface SchedulerResult {
  readonly state: FarmState;
  readonly effects: readonly Effect[];
  readonly progressed: readonly {
    readonly order: WorkOrderState;
    readonly hours: number;
    readonly machineId: string | null;
  }[];
  readonly completedMachineIds: readonly string[];
}

/** Certification a hired hand must hold to run spray work (booking rule). */
export const SPRAY_REQUIRED_CERTIFICATION = 'sprayer_applicator';

/** Minimum skill a hired hand must have to run haul/transport work (booking rule). */
export const HAUL_MIN_SKILL = 0.5;

/** WPS handling cert a hired hand must hold to run spray work (booking rule). */
export const WPS_REQUIRED_CERTIFICATION = 'wps_handler';

/**
 * Slip applied to productive hours from owner/worker fatigue state.
 *
 * The owner uses the published `workOrderSlipRate` (fatigue, sleep debt,
 * stress over today's hours); hired hands use the base `slipRate` on
 * fatigue. Zero when no wellbeing/worker state is present, so the
 * standard and no-op paths are bit-identical. Hero schedules slow down
 * here instead of running at nameplate rate.
 */
export function slipForOperator(
  state: FarmState,
  operatorId: string | null,
  hoursWorked: number,
): number {
  if (operatorId === null) return 0;
  const hours =
    Number.isFinite(hoursWorked) && hoursWorked >= 0 ? hoursWorked : 0;
  if (operatorId === 'W-owner') {
    const wellbeing = state.extendedSystems?.wellbeing;
    if (wellbeing === undefined) return 0;
    return workOrderSlipRate(
      {
        fatigue: wellbeing.fatigue,
        sleepDebt: wellbeing.sleepDebt ?? 0,
        stress: wellbeing.stress,
        health: wellbeing.health ?? 100,
        consecutiveWorkDays: wellbeing.consecutiveWorkDays ?? 0,
      },
      hours,
    );
  }
  const worker = state.labour?.workers.find(
    (candidate) => candidate.id === operatorId,
  );
  if (worker === undefined) return 0;
  return slipRate(worker.fatigue, 0);
}

// @lat: [[scheduler#Work scheduling#Scheduling loop]]
/** Minimum hired-hand skill for ordinary field work (below the 0.3 floor). */
export const FIELD_WORK_MIN_SKILL = 0.5;

/** Specialty an earned production specialty must match for an operation. */
const SPECIALTY_FOR_OPERATION: Partial<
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
};

/**
 * True when the operator may run the operation (mirrors booking gates).
 *
 * Every hired hand must be rested, skilled for the work, carry the assigned
 * production specialty when one is set, and stay within spend authority.
 * Spray additionally needs both applicator certs; haul/transport needs the
 * skill floor and a CDL past the farm exemption radius. The owner remains
 * exempt from hired-hand certifications but not from fatigue or injury.
 */
export function operatorQualifiedForOperation(
  state: FarmState,
  operatorId: string,
  operation: WorkOrderState['operation'],
  order?: WorkOrderState,
): boolean {
  // An injured or exhausted owner cannot be booked, dispatched or resumed.
  if (operatorId === 'W-owner') {
    if (
      isOwnerUnavailable(
        state.extendedSystems?.ownerInjury,
        state.extendedSystems?.ownerLifecycle,
      )
    ) {
      return false;
    }
    return (state.extendedSystems?.wellbeing?.fatigue ?? 0) < 90;
  }
  const worker = state.labour?.workers.find(
    (candidate) => candidate.id === operatorId,
  );
  if (worker === undefined || !worker.employed) return false;
  // Fatigue and injury revoke an existing binding as well as a new one.
  if (!workerAvailable(worker, worker.shiftHours)) return false;
  if (worker.skill < FIELD_WORK_MIN_SKILL) return false;
  const seam = state.workerSeams?.find(
    (entry) => entry.workerId === operatorId,
  );
  const requiredSpecialty = SPECIALTY_FOR_OPERATION[operation];
  if (
    seam?.specialty !== undefined &&
    requiredSpecialty !== undefined &&
    seam.specialty !== requiredSpecialty
  ) {
    return false;
  }
  if (
    order !== undefined &&
    !withinSpendAuthority(state, operatorId, order.acres)
  ) {
    return false;
  }
  const certifications = worker.certifications ?? [];
  if (operation === 'spray') {
    return (
      certifications.includes(SPRAY_REQUIRED_CERTIFICATION) &&
      certifications.includes(WPS_REQUIRED_CERTIFICATION)
    );
  }
  if (operation === 'haul' || operation === 'transport_machine') {
    if (worker.skill < HAUL_MIN_SKILL) return false;
    const dest =
      order?.effectData?.kind === 'haul_grain' ? order.effectData.dest : null;
    const exemptMiles = seam?.cdlExemptMiles ?? FARM_CDL_EXEMPT_MILES;
    return (
      cdlGateForHaul({
        distanceKm: haulDistanceKmForDest(dest ?? 'elevator'),
        exemptMiles,
        certifications,
      }).code === 'OK'
    );
  }
  return true;
}

/** True for operations that consume a truck slot. */
export function isHaulOperation(
  operation: WorkOrderState['operation'],
): boolean {
  return operation === 'haul' || operation === 'transport_machine';
}

/** Counts haul/transport orders holding a truck slot (active + held pauses). */
export function boundTruckSlots(orders: readonly WorkOrderState[]): number {
  return orders.filter(
    (order) =>
      isHaulOperation(order.operation) &&
      (order.status === 'active' ||
        order.status === 'reserved' ||
        order.status === 'paused_weather' ||
        order.status === 'paused_operator' ||
        order.status === 'paused_zone_blocked'),
  ).length;
}

/**
 * Engine-derived field conditions used to re-validate resume gates.
 *
 * Soil readings come from the order's field and wind/rain from the seeded
 * weather generator. Never from tool arguments: a caller must not be able to
 * fabricate conditions that clear an order's gates.
 */
export function observedConditionsForOrder(
  state: FarmState,
  order: WorkOrderState,
  clock: SimClock,
  seed = 'farmbench',
): ObservedConditions {
  const soil = state.fields.find((field) => field.id === order.fieldId)?.soil;
  const today = dailyWeather(seed, clock.day);
  let rainNextTicks = 0;
  for (let offset = 1; offset <= 7; offset += 1) {
    const day = ((clock.day + offset - 1) % 365) + 1;
    rainNextTicks += dailyWeather(seed, day).precipMm;
  }
  return {
    soilTempC: Number.isFinite(soil?.temperatureC)
      ? (soil?.temperatureC as number)
      : 10,
    soilMoistureMm: Number.isFinite(soil?.waterMm)
      ? (soil?.waterMm as number)
      : 0,
    windMps: today.windMs,
    rainNextTicks,
  };
}

/** True when an operator opted into working an untrafficable field. */
function trafficOverrideFor(order: WorkOrderState): boolean {
  return (
    order.trafficOverride === true || order.effectData?.trafficOverride === true
  );
}

/** Advances active work orders against available field hours and pauses on trafficability. */
export function runScheduler(
  state: FarmState,
  fieldHours: number,
  completedClock: SimClock = state.clock,
  resources: CapacityResources = DEFAULT_CAPACITY_RESOURCES,
  crops?: CropCatalog,
  seed = 'farmbench',
  equipment?: EquipmentCatalog,
): SchedulerResult {
  if (!Number.isFinite(fieldHours) || fieldHours < 0) {
    throw new RangeError('field hours must be non-negative');
  }
  if (
    !Number.isSafeInteger(resources.crew) ||
    !Number.isSafeInteger(resources.machines) ||
    resources.crew < 0 ||
    resources.machines < 0
  ) {
    throw new RangeError('work-order resources must be non-negative integers');
  }

  const effectiveResources = capacityResourcesForState(state, resources);
  const effects: Effect[] = [];
  // Index assets once per pass; the loop below otherwise scans fields and
  // machines for every order (O(orders x assets)).
  const fieldById = new Map(
    state.fields.map((field) => [field.id, field] as const),
  );
  const machineById = new Map(
    state.machinery.machines.map(
      (machine) => [machine.machineId, machine] as const,
    ),
  );
  const prePausedById = new Map(
    state.workOrders
      .filter(
        (order) =>
          order.status === 'paused_weather' ||
          order.status === 'paused_operator' ||
          order.status === 'paused_zone_blocked',
      )
      .map((order) => [order.id, order] as const),
  );
  const orders = resumeWeatherPausedOrders(
    state,
    fieldHours,
    completedClock,
    effectiveResources,
    seed,
    crops,
    equipment,
  );
  // Resume telemetry: every paused order that came back to active through
  // the resume above is recorded; a tick with no resumes writes nothing.
  const resumedOrders = orders.filter((order) => {
    const before = prePausedById.get(order.id);
    return (
      order.status === 'active' &&
      before !== undefined &&
      before.status !== 'active'
    );
  });
  const byId = new Map(orders.map((order) => [order.id, order]));
  const active = sortWorkOrders(
    orders.filter((order) => order.status === 'active'),
  );
  const paused: string[] = [];
  const progressed: {
    order: WorkOrderState;
    hours: number;
    machineId: string | null;
  }[] = [];
  const completedMachineIds: string[] = [];
  // REALISM (work-order coverage): per-zone field effects accumulate here as zones
  // complete during the advance loop. Legacy orders never touch it, so
  // `standard` behaviour is bit-identical.
  let zoneFieldState: FarmState | null = null;
  const nonActiveOrders = orders.filter((order) => order.status !== 'active');
  // Single-source reserve: the same derived reserve the capacity tool reports
  // bounds dispatch here. `schedulableCrewSlots` holds one slot back while the
  // reserve is positive; `availableCrewHours` collapses dispatch entirely if
  // no productive crew hours survive the reserve. Reporting and dispatch can
  // no longer disagree about how many operators may be bound.
  const reserveHours = resolveOverheadReserveHours(state, effectiveResources);
  const schedulableCrew = schedulableCrewSlots(
    effectiveResources.crew,
    reserveHours,
  );
  const crewHoursBudget = availableCrewHours(
    phaseCapacity(completedClock, effectiveResources),
    reserveHours,
  );
  const bookingCrewSlots = crewHoursBudget > 0 ? schedulableCrew : 0;
  let availableSlots = Math.max(
    0,
    Math.min(
      effectiveResources.machines - boundMachineIds(nonActiveOrders).length,
      bookingCrewSlots - boundOperatorIds(nonActiveOrders).length,
    ),
  );

  for (const order of active) {
    if (availableSlots === 0) {
      byId.set(order.id, queueWorkOrder(order, 'phase_capacity'));
      continue;
    }
    availableSlots -= 1;

    const boundOperator = order.operatorId;
    const knownOperator =
      boundOperator === 'W-owner' ||
      (boundOperator !== null &&
        (state.labour?.workers.some((worker) => worker.id === boundOperator) ??
          false));
    // Fatigue is re-checked every tick for an already-bound operator. A hand
    // who crossed the exhaustion cutoff mid-order pauses with zero progress
    // instead of settling the whole order at nameplate rate.
    let operatorExhausted = false;
    if (boundOperator === 'W-owner') {
      operatorExhausted =
        (state.extendedSystems?.wellbeing?.fatigue ?? 0) >= 90;
    } else {
      const boundWorker =
        boundOperator === null
          ? undefined
          : state.labour?.workers.find((worker) => worker.id === boundOperator);
      operatorExhausted =
        boundWorker !== undefined && boundWorker.fatigue >= 90;
    }
    if (operatorExhausted) {
      const pausedOrder = pauseWorkOrder(
        order,
        'operator',
        'operator_exhausted',
        completedClock.day,
        completedClock.yearIndex,
      );
      byId.set(order.id, pausedOrder);
      paused.push(order.id);
      effects.push({
        type: 'emit',
        code: 'WORK_ORDER_PAUSED',
        message: `${order.id} paused: operator_exhausted`,
      });
      continue;
    }
    if (
      knownOperator &&
      boundOperator !== null &&
      !operatorQualifiedForOperation(
        state,
        boundOperator,
        order.operation,
        order,
      )
    ) {
      const ownerInjured =
        boundOperator === 'W-owner' &&
        isOwnerUnavailable(
          state.extendedSystems?.ownerInjury,
          state.extendedSystems?.ownerLifecycle,
        );
      const reason = ownerInjured
        ? 'paused_owner_injury'
        : 'operator no longer qualified';
      const pausedOrder = pauseWorkOrder(
        order,
        'operator',
        reason,
        completedClock.day,
        completedClock.yearIndex,
      );
      byId.set(order.id, pausedOrder);
      paused.push(order.id);
      effects.push({
        type: 'emit',
        code: ownerInjured ? 'PAUSED_OWNER_INJURY' : 'WORK_ORDER_PAUSED',
        message: `${order.id} paused: ${reason}`,
      });
      continue;
    }

    const field = fieldById.get(order.fieldId);
    if (
      field === undefined ||
      (!field.trafficable && !trafficOverrideFor(order)) ||
      infrastructureBlocksField(state, order.fieldId)
    ) {
      const pausedOrder = pauseWorkOrder(
        order,
        'weather',
        field === undefined ? 'unknown field' : 'field not trafficable',
        completedClock.day,
        completedClock.yearIndex,
      );
      byId.set(order.id, pausedOrder);
      paused.push(order.id);
      continue;
    }

    const machine =
      order.machineId === null ? undefined : machineById.get(order.machineId);
    if (
      machine === undefined ||
      machine.condition <= 0 ||
      machine.outOfService === true
    ) {
      const pausedOrder = pauseWorkOrder(
        order,
        'operator',
        machine === undefined
          ? 'assigned machine unavailable'
          : 'machine breakdown',
        completedClock.day,
        completedClock.yearIndex,
      );
      byId.set(order.id, pausedOrder);
      paused.push(order.id);
      continue;
    }
    const hours = fieldHours;
    if (hours === 0) {
      continue;
    }
    // Slip coupling: fatigue/sleep/stress shave productive hours off the
    // nameplate rate, so hero schedules slow down instead of running free.
    const slip = slipForOperator(state, order.operatorId, hours);
    const ownerFactor =
      order.operatorId === 'W-owner'
        ? ownerCapacityMultiplier(state.extendedSystems?.ownerInjury)
        : 1;
    const productiveHours =
      hours *
      machineWorkRateFactor(machine.condition) *
      (1 - slip) *
      ownerFactor;
    // Route the mask-cap fallback note into the live effect stream: the
    // documented `WORK_ORDER_MASK_RUN_CAP` fallback is otherwise invisible
    // because only tests passed the `onNote` sink.
    const advanced = {
      ...advanceWorkOrder(
        order,
        productiveHours,
        completedClock.ticks,
        (message) => {
          effects.push({
            type: 'emit',
            code: 'WORK_ORDER_MASK_FALLBACK',
            message,
          });
        },
      ),
      lastProgressHours: hours,
    };
    // REALISM (work-order coverage): zone-complete commits fire in zone order as the
    // advance crosses each boundary. Commit bits make replay idempotent;
    // done runs are never rewritten by pause/resume.
    let committed: WorkOrderState = advanced;
    let committedZones = 0;
    if (advanced.zones !== undefined) {
      for (const zoneId of newlyCompletedZones(order, advanced)) {
        const base: FarmState = zoneFieldState ?? {
          ...state,
          workOrders: [...state.workOrders],
        };
        const result = applyZoneCompletion(
          base,
          committed,
          zoneId,
          completedClock,
        );
        zoneFieldState = result.state;
        committed = commitZone(committed, zoneId);
        committedZones += 1;
        byId.set(order.id, committed);
        if (result.event !== null) {
          effects.push(result.event);
        }
        // REALISM (D): D/E commit call sites — plant/fertilize/spray/harvest/
        // irrigate/terminate apply exactly one zone's agronomy here, idempotent
        // via commit bits. C-owned ops no-op; `standard` never has zones.
        const deBase: FarmState = zoneFieldState ?? {
          ...state,
          workOrders: [...state.workOrders],
        };
        zoneFieldState = applyZoneDECommit(
          deBase,
          committed,
          zoneId,
          completedClock,
          crops,
        );
      }
      // §H/H1 roll-up cache hookup (memo-only): a zone commit dirties the
      // cached zone means so the next scouting / soil-test / observation
      // read recomputes once, then hits. No math change; `standard` (no
      // zones) never reaches this branch.
      notifyZoneCommits(committedZones);
    }
    byId.set(order.id, committed);
    progressed.push({ order: committed, hours, machineId: order.machineId });
    if (committed.status === 'complete' && order.machineId !== null) {
      completedMachineIds.push(order.machineId);
    }

    if (committed.status === 'complete') {
      effects.push({
        type: 'emit',
        code: 'WORK_ORDER_COMPLETE',
        message: `${order.id} complete`,
      });
    }
  }

  const updatedOrders = orders.map((order) => byId.get(order.id) ?? order);
  let workingOrders = updatedOrders;
  if (fieldHours > 0) {
    const truckSlots = effectiveResources.trucks ?? 1;
    const machineIds = state.machinery.machines
      .filter(
        (machine) => machine.condition > 0 && machine.outOfService !== true,
      )
      .map((machine) => machine.machineId)
      .sort(compareCodeUnits);
    const capabilityCatalog: MachineCapabilityCatalog | undefined =
      equipment === undefined
        ? undefined
        : {
            machines: equipment.machines,
            ...(crops === undefined ? {} : { crops }),
          };
    const capableMachineIds = (candidateOrder: WorkOrderState): string[] =>
      machineIds.filter((id) => {
        const machine = machineById.get(id);
        return (
          machine !== undefined &&
          machineCapabilityVerdict(
            state,
            candidateOrder,
            machine,
            capabilityCatalog,
          ).ok
        );
      });
    const operatorIds = availableOperatorIds(state, fieldHours);
    let pendingQueued = workingOrders.filter(
      (order) => order.status === 'queued',
    );

    while (pendingQueued.length > 0) {
      const order = selectNextQueuedOrder(pendingQueued, completedClock.ticks);
      if (order === null) break;
      pendingQueued = pendingQueued.filter(
        (candidate) => candidate.id !== order.id,
      );
      const field = fieldById.get(order.fieldId);
      if (
        field === undefined ||
        (!field.trafficable && !trafficOverrideFor(order)) ||
        infrastructureBlocksField(state, order.fieldId)
      ) {
        continue;
      }
      // Truck slots: haul/transport work only dispatches while a truck slot
      // is free; without trucks the order stays queued instead of
      // progressing on a phantom fleet.
      if (
        isHaulOperation(order.operation) &&
        boundTruckSlots(workingOrders) >= truckSlots
      ) {
        continue;
      }

      let usedMachineIds = new Set(boundMachineIds(workingOrders));
      let usedOperatorIds = new Set(boundOperatorIds(workingOrders));
      let remainingSlots = availableSlotsFor(
        effectiveResources,
        usedMachineIds.size,
        usedOperatorIds.size,
        bookingCrewSlots,
      );
      let machineId = capableMachineIds(order).find(
        (candidate) => !usedMachineIds.has(candidate),
      );
      // Skills dispatch: the booking NOT_CERTIFIED/INSUFFICIENT_SKILL gates
      // apply to auto-dispatch too, so unqualified hands queue instead of
      // progressing. A delegated operator takes precedence when still
      // available and qualified; otherwise the scheduler picks the next hand.
      const preferredOperator =
        order.operatorId !== null &&
        order.operatorId !== undefined &&
        !usedOperatorIds.has(order.operatorId) &&
        operatorQualifiedForOperation(
          state,
          order.operatorId,
          order.operation,
          order,
        )
          ? order.operatorId
          : undefined;
      let operatorId =
        preferredOperator ??
        operatorIds.find(
          (candidate) =>
            !usedOperatorIds.has(candidate) &&
            operatorQualifiedForOperation(
              state,
              candidate,
              order.operation,
              order,
            ),
        );

      if (
        remainingSlots === 0 ||
        machineId === undefined ||
        operatorId === undefined
      ) {
        const preempted = preemptQueuedOrder(
          workingOrders,
          order,
          completedClock.day,
          completedClock.yearIndex,
        );
        if (preempted !== null) {
          workingOrders = preempted.orders;
          for (const preemptedId of preempted.preemptedIds) {
            const replacement = workingOrders.find(
              (candidate) => candidate.id === preemptedId,
            );
            if (replacement !== undefined) byId.set(preemptedId, replacement);
          }
          usedMachineIds = new Set(boundMachineIds(workingOrders));
          usedOperatorIds = new Set(boundOperatorIds(workingOrders));
          remainingSlots = availableSlotsFor(
            effectiveResources,
            usedMachineIds.size,
            usedOperatorIds.size,
            bookingCrewSlots,
          );
          machineId = capableMachineIds(order).find(
            (candidate) => !usedMachineIds.has(candidate),
          );
          operatorId =
            preferredOperator !== undefined &&
            !usedOperatorIds.has(preferredOperator) &&
            operatorQualifiedForOperation(
              state,
              preferredOperator,
              order.operation,
              order,
            )
              ? preferredOperator
              : operatorIds.find(
                  (candidate) =>
                    !usedOperatorIds.has(candidate) &&
                    operatorQualifiedForOperation(
                      state,
                      candidate,
                      order.operation,
                      order,
                    ),
                );
        }
      }

      if (
        remainingSlots === 0 ||
        machineId === undefined ||
        operatorId === undefined
      ) {
        continue;
      }
      if (
        preferredOperator === undefined &&
        order.operatorId !== null &&
        order.operatorId !== undefined &&
        operatorId !== order.operatorId
      ) {
        effects.push({
          type: 'emit',
          code: 'WORK_ORDER_REASSIGNED',
          message: `${order.id}: delegated operator ${order.operatorId} unavailable, assigned ${operatorId}`,
        });
      }
      const reserved = reserveWorkOrder(order, machineId, operatorId);
      const activated = activateWorkOrder(reserved, completedClock.ticks);
      byId.set(order.id, activated);
      workingOrders = workingOrders.map((candidate) =>
        candidate.id === order.id ? activated : candidate,
      );
    }
  }

  const nextOrders = workingOrders.map((order) => byId.get(order.id) ?? order);
  // Zone commits already updated field scalars; carry those fields forward so
  // per-zone effects are not lost when the work-order list is reconciled.
  let next: FarmState =
    zoneFieldState === null
      ? { ...state, workOrders: nextOrders }
      : { ...zoneFieldState, workOrders: nextOrders };

  if (resumedOrders.length > 0) {
    let telemetry =
      next.extendedSystems?.resumeTelemetry ?? createResumeTelemetry();
    for (const resumed of resumedOrders) {
      telemetry = recordResume(telemetry, resumed);
    }
    next = {
      ...next,
      extendedSystems: { ...next.extendedSystems, resumeTelemetry: telemetry },
    };
  }

  if (effects.length > 0) {
    next = applyEffects(next, effects);
  }
  assertStateInvariants(next);
  return { state: next, effects, progressed, completedMachineIds };
}

/** Free crew/machine slots after existing bindings and the overhead reserve. */
function availableSlotsFor(
  resources: CapacityResources,
  usedMachines: number,
  usedOperators: number,
  crewSlots = resources.crew,
): number {
  return Math.max(
    0,
    Math.min(resources.machines - usedMachines, crewSlots - usedOperators),
  );
}

/**
 * Releases an active lower-priority order when a queued order cannot dispatch.
 * The caller retries the queue after the machine/operator bindings are freed.
 */
function preemptQueuedOrder(
  orders: readonly WorkOrderState[],
  incoming: WorkOrderState,
  currentDay: number,
  currentYearIndex: number,
): {
  readonly orders: WorkOrderState[];
  readonly preemptedIds: string[];
} | null {
  const candidates = orders
    .filter(
      (order) =>
        order.status === 'active' &&
        order.machineId !== null &&
        order.priority < incoming.priority,
    )
    .sort(
      (left, right) =>
        left.priority - right.priority || compareCodeUnits(left.id, right.id),
    );
  for (const candidate of candidates) {
    const result = preemptForHigherPriority(
      orders,
      {
        id: incoming.id,
        priority: incoming.priority,
        machineId: candidate.machineId,
      },
      currentDay,
      currentYearIndex,
    );
    if (result.preemptedIds.length > 0) {
      return result;
    }
  }
  return null;
}

/** Reactivates work orders paused by weather when conditions permit. */
function resumeWeatherPausedOrders(
  state: FarmState,
  fieldHours: number,
  completedClock: SimClock,
  resources: CapacityResources,
  seed: string,
  crops?: CropCatalog,
  equipment?: EquipmentCatalog,
): WorkOrderState[] {
  const orders = [...state.workOrders];
  const capabilityCatalog: MachineCapabilityCatalog | undefined =
    equipment === undefined
      ? undefined
      : {
          machines: equipment.machines,
          ...(crops === undefined ? {} : { crops }),
        };
  if (fieldHours === 0 || state.pausedOrderCarryover?.enabled === false) {
    return orders;
  }

  const usedMachineIds = new Set(boundMachineIds(orders));
  if (usedMachineIds.size > resources.machines) {
    return orders;
  }
  const usedOperatorIds = new Set(boundOperatorIds(orders));
  let availableCrew = Math.max(0, resources.crew - usedOperatorIds.size);
  const operatorIds = availableOperatorIds(state, fieldHours);
  const byId = new Map(orders.map((order) => [order.id, order]));
  const truckSlots = resources.trucks ?? 1;
  let boundTrucks = boundTruckSlots(orders);

  // Binding handover: stale pauses that lost their machine (hold expiry or
  // preemption) claim a free compatible machine first, so the resume below
  // can actually proceed instead of skipping them forever.
  for (const order of sortWorkOrders(
    orders.filter(
      (candidate) =>
        (candidate.status === 'paused_weather' ||
          candidate.status === 'paused_zone_blocked') &&
        candidate.machineId === null &&
        isStale(candidate, completedClock.day, completedClock.yearIndex),
    ),
  )) {
    const freeMachineId = state.machinery.machines
      .filter(
        (machine) =>
          machine.condition > 0 &&
          machine.outOfService !== true &&
          !usedMachineIds.has(machine.machineId) &&
          machineCapabilityVerdict(
            state,
            order,
            machine,
            capabilityCatalog,
          ).ok,
      )
      .map((machine) => machine.machineId)
      .sort(compareCodeUnits)[0];
    if (freeMachineId === undefined) break;
    byId.set(
      order.id,
      reassignStaleMachine(
        order,
        freeMachineId,
        completedClock.day,
        completedClock.yearIndex,
      ),
    );
    usedMachineIds.add(freeMachineId);
  }

  // REALISM (work-order coverage): zone-blocked orders auto-resume like weather pauses:
  // same machine-held, operator-released, trafficability-gated path, so done
  // zones are never redone after a wet-spot pause.
  for (const order of sortWorkOrders(
    orders
      .map((candidate) => byId.get(candidate.id) ?? candidate)
      .filter(
        (candidate) =>
          candidate.status === 'paused_weather' ||
          candidate.status === 'paused_zone_blocked',
      ),
  )) {
    if (availableCrew === 0) {
      break;
    }
    if (order.machineId === null) {
      continue;
    }
    // Truck slots gate hauls on resume too: no free truck, no resume.
    if (isHaulOperation(order.operation) && boundTrucks >= truckSlots) {
      continue;
    }
    const field = state.fields.find(
      (candidate) => candidate.id === order.fieldId,
    );
    const machine = state.machinery.machines.find(
      (candidate) => candidate.machineId === order.machineId,
    );
    // Skills dispatch: resume needs a free operator who is also qualified
    // for the operation (mirrors the booking gates).
    const operatorId = operatorIds.find(
      (candidate) =>
        !usedOperatorIds.has(candidate) &&
        operatorQualifiedForOperation(state, candidate, order.operation, order),
    );
    if (
      field === undefined ||
      (!field.trafficable && !trafficOverrideFor(order)) ||
      infrastructureBlocksField(state, order.fieldId) ||
      machine === undefined ||
      machine.condition <= 0 ||
      machine.outOfService === true ||
      operatorId === undefined
    ) {
      continue;
    }
    // Re-validate against the order's own resume gates before every
    // automatic resume. Engine-derived observations cannot be supplied or
    // spoofed by the caller, so an unmet gate holds the order here.
    const decision = autoResumeDecision(order, {
      currentDay: completedClock.day,
      currentYearIndex: completedClock.yearIndex,
      windowOpen: resumeWindowOpen(
        order,
        completedClock.day,
        completedClock.yearIndex,
      ),
      operatorAvailable: true,
      observed: observedConditionsForOrder(state, order, completedClock, seed),
    });
    if (decision.action !== 'resume') continue;

    byId.set(
      order.id,
      resumeWorkOrder(order, operatorId, completedClock.ticks),
    );
    usedOperatorIds.add(operatorId);
    if (isHaulOperation(order.operation)) boundTrucks += 1;
    availableCrew -= 1;
  }

  // Repaired-machine recovery: an operator pause raised by a breakdown resumes
  // once its machine is serviceable again and the bound operator is still
  // available and unclaimed by another order. The operator slot is already
  // held by this order, so resuming never re-binds a busy slot. The observation
  // recovery alert remains for stalls this pass cannot clear.
  for (const order of sortWorkOrders(
    orders
      .map((candidate) => byId.get(candidate.id) ?? candidate)
      .filter(
        (candidate) =>
          candidate.status === 'paused_operator' &&
          candidate.pausedReason === 'machine breakdown' &&
          candidate.machineId !== null,
      ),
  )) {
    const field = state.fields.find(
      (candidate) => candidate.id === order.fieldId,
    );
    const machine = state.machinery.machines.find(
      (candidate) => candidate.machineId === order.machineId,
    );
    if (
      field === undefined ||
      (!field.trafficable && !trafficOverrideFor(order)) ||
      infrastructureBlocksField(state, order.fieldId) ||
      machine === undefined ||
      machine.condition <= 0 ||
      machine.outOfService === true ||
      machineGrounded(machine)
    ) {
      continue;
    }
    const otherBoundOperators = boundOperatorIds(
      orders.filter((candidate) => candidate.id !== order.id),
    );
    const heldOperator = order.operatorId;
    const operatorId =
      heldOperator !== null && !otherBoundOperators.includes(heldOperator)
        ? heldOperator
        : operatorIds.find(
            (candidate) =>
              !otherBoundOperators.includes(candidate) &&
              !usedOperatorIds.has(candidate) &&
              operatorQualifiedForOperation(
                state,
                candidate,
                order.operation,
                order,
              ),
          );
    if (
      operatorId === undefined ||
      !operatorIds.includes(operatorId) ||
      !operatorQualifiedForOperation(state, operatorId, order.operation, order)
    ) {
      continue;
    }
    // The repaired-machine path is the one operator pause that may resume
    // automatically, but it still obeys TTL, window and resume gates.
    const decision = autoResumeDecision(order, {
      currentDay: completedClock.day,
      currentYearIndex: completedClock.yearIndex,
      windowOpen: resumeWindowOpen(
        order,
        completedClock.day,
        completedClock.yearIndex,
      ),
      operatorAvailable: true,
      allowOperatorResume: true,
      observed: observedConditionsForOrder(state, order, completedClock, seed),
    });
    if (decision.action !== 'resume') continue;
    byId.set(
      order.id,
      resumeWorkOrder(order, operatorId, completedClock.ticks),
    );
    if (heldOperator === null) {
      usedOperatorIds.add(operatorId);
    }
  }

  return orders.map((order) => byId.get(order.id) ?? order);
}

/** Returns the operators who are free to take on a scheduled task. */
function availableOperatorIds(state: FarmState, fieldHours: number): string[] {
  return [
    ...new Set([
      'W-owner',
      ...(state.labour?.workers
        .filter((worker) => workerAvailable(worker, fieldHours))
        .map((worker) => worker.id)
        .sort(compareCodeUnits) ?? []),
    ]),
  ];
}

/** Soil/weather context that prices a forced pass through the shared mud helpers. */
function forcedWorkWeatherContext(
  state: FarmState,
  order: WorkOrderState,
): MachineWeatherContext {
  const soil = state.fields.find(
    (candidate) => candidate.id === order.fieldId,
  )?.soil;
  const water =
    soil !== undefined &&
    Number.isFinite(soil.waterMm) &&
    Number.isFinite(soil.fieldCapacityMm) &&
    soil.fieldCapacityMm > 0
      ? Math.max(0, Math.min(1, soil.waterMm / soil.fieldCapacityMm))
      : undefined;
  return {
    trafficOverride: true,
    ...(water === undefined ? {} : { waterFraction: water }),
    ...(soil?.temperatureC === undefined || !Number.isFinite(soil.temperatureC)
      ? {}
      : { temperatureC: soil.temperatureC }),
  };
}

/** Delivered-diesel price per litre, including the delivery fee and bulk tier. */
function deliveredFuelPriceCentsPerL(litres: number): number {
  const discount = fuelBulkDiscountRate(Math.max(0, litres));
  return (
    (DIESEL_PRICE_CENTS_PER_L + FUEL_DELIVERY_FEE_CENTS_PER_L) * (1 - discount)
  );
}

/** Posts actual burn litres at the delivered price, plus wear, for an order. */
export function postWorkOrderCosts(
  state: FarmState,
  order: WorkOrderState,
  burnLitres: number,
  wearHoursValue: number,
  postingClock: SimClock = state.clock,
): FarmState {
  const fuelMultiplier = supplyShockPriceMultiplier(
    state.supplyShocks?.records,
    'fuel',
    'diesel',
  );
  const fuelCents = Math.max(
    1,
    Math.round(
      burnLitres * deliveredFuelPriceCentsPerL(burnLitres) * fuelMultiplier,
    ),
  );
  const wearCents = Math.max(0, Math.round(wearHoursValue * 100));
  const total = fuelCents + wearCents;
  const entries: {
    accountId: string;
    direction: 'debit' | 'credit';
    amountCents: number;
  }[] = [{ accountId: 'fuel', direction: 'debit', amountCents: fuelCents }];
  if (wearCents > 0) {
    entries.push({
      accountId: 'repairs',
      direction: 'debit' as const,
      amountCents: wearCents,
    });
  }
  entries.push({
    accountId: 'cash',
    direction: 'credit' as const,
    amountCents: total,
  });
  return applyEffects(
    state,
    [{ type: 'post', memo: `${order.id} costs`, entries }],
    postingClock,
  );
}

/**
 * Applies a night resume plan so re-validation changes state, not just
 * telemetry. Cancellations book their sunk cost; resumes rebind a free,
 * qualified operator to an order that still holds its machine. Holds and
 * entries with no free operator are left for the next Night/tick.
 */
function applyResumeDecisionPlan(
  state: FarmState,
  plan: readonly {
    readonly order: WorkOrderState;
    readonly decision: ReturnType<typeof autoResumeDecision>;
  }[],
  clock: SimClock,
): { readonly state: FarmState; readonly resumed: readonly WorkOrderState[] } {
  let next = state;
  const resumed: WorkOrderState[] = [];
  for (const { order, decision } of plan) {
    if (decision.action === 'cancel') {
      next = applyResumeCancel(
        next,
        order,
        decision.reason,
        clock,
        decision.sunkCostCents,
      );
      continue;
    }
    if (decision.action !== 'resume' || order.machineId === null) continue;
    const used = new Set(
      boundOperatorIds(
        next.workOrders.filter((candidate) => candidate.id !== order.id),
      ),
    );
    const operatorIds = availableOperatorIds(next, 1);
    const operatorId = operatorIds.find(
      (candidate) =>
        !used.has(candidate) &&
        operatorQualifiedForOperation(next, candidate, order.operation, order),
    );
    if (operatorId === undefined) continue;
    const active = resumeWorkOrder(order, operatorId, clock.ticks);
    next = {
      ...next,
      workOrders: next.workOrders.map((candidate) =>
        candidate.id === order.id ? active : candidate,
      ),
    };
    resumed.push(active);
  }
  return { state: next, resumed };
}

/** Structured scheduler system options exchanged between index callers. */
export interface SchedulerSystemOptions {
  readonly resources: CapacityResources;
  readonly crops?: CropCatalog;
  readonly grainHandling?: GrainHandlingCatalog;
  readonly equipment?: EquipmentCatalog;
}

/** Builds a tick system that advances work orders and posts completion fuel costs. */
export function createSchedulerSystem(
  options: SchedulerSystemOptions,
): TickSystem {
  return {
    name: 'scheduler',
    run: (state, context) => {
      const completedClock = context.completedClock;
      // Live resources (machines, crew, trucks and reserve) are derived once
      // from state so the tick's capacity snapshot, the reserve hold and the
      // scheduler dispatch all agree with `get_action_capacity`.
      const resources = capacityResourcesForState(state, options.resources);
      const capacity = phaseCapacity(completedClock, resources);
      const automation =
        completedClock.phase === 'night'
          ? runNightAutomations(
              state,
              completedClock,
              typeof context.seed === 'string' ? context.seed : undefined,
            )
          : { state, executions: [] as const };
      let working = automation.state;
      if (automation.executions.length > 0) {
        working = {
          ...working,
          notices: [
            ...working.notices,
            ...automation.executions.map((execution, index) => ({
              id: `NOTICE-AUTO-${completedClock.yearIndex}-${completedClock.day}-${index}`,
              day: completedClock.day,
              yearIndex: completedClock.yearIndex,
              phase: completedClock.phase,
              code: 'AUTOMATION_EXECUTED',
              message: `Night rule ${execution.ruleId} (${execution.kind}): ${execution.reason}`,
            })),
          ],
        };
      }
      if (
        completedClock.phase === 'night' &&
        state.pausedOrderCarryover?.enabled !== false
      ) {
        const notices = [...working.notices];
        let idleWhilePausedHours = 0;
        const ownerUnavailable = isOwnerUnavailable(
          state.extendedSystems?.ownerInjury,
          state.extendedSystems?.ownerLifecycle,
        );
        const workOrders = working.workOrders.map((order) => {
          let carried = order;
          const ownerPaused =
            carried.status === 'paused_operator' &&
            carried.pausedReason === 'paused_owner_injury';
          // The pause TTL applies to every paused status and uses absolute
          // run days, so a pause that spans the year boundary still expires.
          if (
            isPaused(carried) &&
            carried.pausedDay !== null &&
            pausedDays(carried, completedClock.day, completedClock.yearIndex) >=
              AUTO_CANCEL_PAUSED_DAYS &&
            !(ownerPaused && ownerUnavailable)
          ) {
            carried = cancelWorkOrder(carried, 'stale_paused_order');
            notices.push({
              id: `NOTICE-STALE-PAUSED-${carried.id}-${completedClock.yearIndex}-${completedClock.day}`,
              day: completedClock.day,
              yearIndex: completedClock.yearIndex,
              phase: completedClock.phase,
              code: 'STALE_PAUSED_ORDER',
              message: `${carried.id} auto-cancelled after ${pausedDays(carried, completedClock.day, completedClock.yearIndex)} paused days`,
            });
          }
          if (ownerPaused && carried.status === 'paused_operator') {
            carried = ownerUnavailable
              ? {
                  ...carried,
                  pausedDay: completedClock.day,
                  pausedYearIndex: completedClock.yearIndex,
                }
              : { ...carried, pausedReason: 'owner recovered' };
          }
          carried = nightlyOperatorRelease(carried);
          carried = releaseStaleMachine(
            carried,
            completedClock.day,
            completedClock.yearIndex,
          );
          // Anchor a dated order's due year the first Night it is observed
          // overdue. The stored year keeps the absolute-day math correct
          // across the crop-year boundary.
          const due = absoluteDueDay(carried);
          if (
            carried.dueDay !== null &&
            carried.dueYearIndex == null &&
            due !== null &&
            absoluteRunDay(completedClock.yearIndex, completedClock.day) >= due
          ) {
            carried = { ...carried, dueYearIndex: completedClock.yearIndex };
          }
          if (isPaused(carried) && carried.machineId !== null) {
            idleWhilePausedHours += capacity.windowHours;
          }
          // Overdue policy: an overdue order emits a notice every night and
          // gets +1 priority per night until the bump budget
          // (`OVERDUE_BUMP_CAP`) is spent — a visibility boost, not a
          // runaway. Past `OVERDUE_AUTO_CANCEL_DAYS` days overdue the
          // order auto-cancels with `overdue_window_closed` (same
          // sunk-cost-free style as the stale-pause cancel above), so
          // stalled work closes instead of pinning queue head forever.
          if (
            isOverdue(carried, completedClock.day, completedClock.yearIndex)
          ) {
            if (
              overdueCancelDue(
                carried,
                completedClock.day,
                completedClock.yearIndex,
              )
            ) {
              carried = cancelWorkOrder(carried, 'overdue_window_closed');
              notices.push({
                id: `NOTICE-OVERDUE-${carried.id}-${completedClock.yearIndex}-${completedClock.day}`,
                day: completedClock.day,
                yearIndex: completedClock.yearIndex,
                phase: completedClock.phase,
                code: 'OVERDUE_ORDER',
                message: `${carried.id} overdue ${overdueDays(carried, completedClock.day, completedClock.yearIndex)} days; auto-cancelled`,
              });
            } else {
              const bumps = carried.overdueBumps ?? 0;
              if (bumps < OVERDUE_BUMP_CAP) {
                carried = {
                  ...carried,
                  priority: carried.priority + 1,
                  overdueBumps: bumps + 1,
                };
              }
              notices.push({
                id: `NOTICE-OVERDUE-${carried.id}-${completedClock.yearIndex}-${completedClock.day}`,
                day: completedClock.day,
                yearIndex: completedClock.yearIndex,
                phase: completedClock.phase,
                code: 'OVERDUE_ORDER',
                message:
                  bumps < OVERDUE_BUMP_CAP
                    ? `${carried.id} is overdue; priority raised`
                    : `${carried.id} is overdue; bump budget spent, priority held`,
              });
            }
          }
          return carried;
        });
        working = { ...working, workOrders, notices };
        const resumableOperators = availableOperatorIds(
          working,
          capacity.windowHours,
        );
        const nightSeed =
          typeof context.seed === 'string' ? context.seed : 'farmbench';
        // Real window state and engine-derived observations feed the decision;
        // no hardcoded `windowOpen: true` and no caller-supplied conditions.
        const resumePlan = autoResumePlan(workOrders, (order) => ({
          currentDay: completedClock.day,
          currentYearIndex: completedClock.yearIndex,
          windowOpen: resumeWindowOpen(
            order,
            completedClock.day,
            completedClock.yearIndex,
          ),
          operatorAvailable:
            resumableOperators.length > 0 &&
            !(order.operatorId === 'W-owner' && ownerUnavailable),
          observed: observedConditionsForOrder(
            working,
            order,
            completedClock,
            nightSeed,
          ),
        }));
        const applied = applyResumeDecisionPlan(
          working,
          resumePlan,
          completedClock,
        );
        working = applied.state;
        const plannedResumes = resumePlan.filter(
          (entry) => entry.decision.action === 'resume',
        ).length;
        if (
          idleWhilePausedHours > 0 ||
          plannedResumes > 0 ||
          applied.resumed.length > 0
        ) {
          let telemetry =
            working.extendedSystems?.resumeTelemetry ?? createResumeTelemetry();
          if (idleWhilePausedHours > 0) {
            telemetry = recordIdlePausedHours(telemetry, idleWhilePausedHours);
          }
          for (const resumed of applied.resumed) {
            telemetry = recordResume(telemetry, resumed);
          }
          if (plannedResumes > 0) {
            telemetry = { ...telemetry, plannedResumes };
          }
          working = {
            ...working,
            extendedSystems: {
              ...working.extendedSystems,
              resumeTelemetry: telemetry,
            },
          };
        }
      }
      // The published daily reserve is applied on the default path too: the
      // same figure the capacity tool reports is apportioned to this phase
      // and held back from dispatch field hours.
      const reserveHours = resolveOverheadReserveHours(state, resources);
      const dispatchHours = Math.max(
        0,
        capacity.fieldHours -
          reservePhaseShareHours(reserveHours, capacity.windowHours),
      );
      const result = runScheduler(
        working,
        dispatchHours,
        completedClock,
        resources,
        options.crops,
        typeof context.seed === 'string' ? context.seed : 'farmbench',
        options.equipment,
      );
      let next = result.state;
      for (const progressed of result.progressed) {
        if (progressed.order.status === 'complete') {
          next = recordCompletedWorkOrder(next, progressed.order);
        }
      }
      for (const progressed of result.progressed) {
        const order = progressed.order;
        const tillField =
          order.operation === 'till'
            ? next.fields.find((field) => field.id === order.fieldId)
            : undefined;
        const tillageFactor =
          tillField === undefined
            ? 1
            : tillagePolicyFor(tillField).fuelMultiplier;
        const weather = trafficOverrideFor(order)
          ? forcedWorkWeatherContext(next, order)
          : undefined;
        const burnLitres =
          workOrderFuelBurnL({
            state: next,
            machineId: order.machineId,
            operation: order.operation,
            hours: progressed.hours,
            clock: completedClock,
            fieldId: order.fieldId,
            seed: typeof context.seed === 'string' ? context.seed : 'farmbench',
            trafficOverride: trafficOverrideFor(order),
          }) * tillageFactor;
        const wear =
          progressed.hours * tillageFactor * weatherWearMultiplier(weather);
        next = postWorkOrderCosts(
          next,
          order,
          burnLitres,
          wear,
          completedClock,
        );
      }
      for (const machineId of result.completedMachineIds) {
        const machine = next.machinery.machines.find(
          (candidate) => candidate.machineId === machineId,
        );
        const completedProgress = result.progressed.find(
          (progress) =>
            progress.machineId === machineId &&
            progress.order.status === 'complete',
        );
        if (machine !== undefined && completedProgress !== undefined) {
          const wornMachine = applyMachineWear(machine, {
            hours: completedProgress.hours,
            wearFactor: 0.5,
          });
          next = {
            ...next,
            machinery: {
              machines: next.machinery.machines.map((machine) =>
                machine.machineId === machineId ? wornMachine : machine,
              ),
            },
          };
        }
      }
      for (const progressed of result.progressed) {
        // REALISM (work-order coverage): zoned C-owned ops (till/mulch/roll/weed/...) were
        // already applied per zone via idempotent commits during the advance
        // loop; re-applying the whole-field completion would double-count.
        // Legacy orders and D/E-gated ops still use the completion hooks.
        if (
          progressed.order.status === 'complete' &&
          !(
            progressed.order.zones !== undefined &&
            isZoneCommittableOp(progressed.order.operation)
          )
        ) {
          next = applyFieldOperationCompletion(
            next,
            progressed.order,
            completedClock,
            systemSeed(context),
          );
        }
        // REALISM (D): zoned D/E ops (plant/fertilize/spray/harvest/irrigate/
        // terminate) already applied per zone at ZONE_COMPLETE; the legacy
        // whole-field completion would double-apply, so it is skipped on
        // zoned fields. Unzoned D/E orders on zoned fields fan out here —
        // one rate, per-zone E outcomes (route-and-price). `standard` untouched.
        const deField = next.fields.find(
          (candidate) => candidate.id === progressed.order.fieldId,
        );
        const deZoned =
          next.runConfig?.rulesetId === 'realism_v1' &&
          deField?.zones !== undefined &&
          deField.zones.length > 0;
        const deGated =
          progressed.order.status === 'complete' &&
          progressed.order.effectData !== undefined &&
          isZoneDEOp(progressed.order.operation);
        if (deGated && deZoned && progressed.order.zones === undefined) {
          const seed =
            typeof context.seed === 'string' ? context.seed : undefined;
          for (const zone of deField?.zones ?? []) {
            next = applyZoneDECommit(
              next,
              progressed.order,
              zone.id,
              completedClock,
              options.crops,
              seed,
            );
          }
        }
        if (
          progressed.order.status === 'complete' &&
          progressed.order.effectData !== undefined &&
          !(deGated && deZoned)
        ) {
          if (options.crops === undefined) {
            next = failCropSettlement(
              next,
              progressed.order,
              completedClock,
              'crop catalog is required to settle this work order',
            );
          } else {
            try {
              next = applyCropWorkOrderCompletion(
                next,
                progressed.order,
                options.crops,
                completedClock,
                options.grainHandling,
                typeof context.seed === 'string' ? context.seed : undefined,
              );
            } catch (error) {
              next = failCropSettlement(
                next,
                progressed.order,
                completedClock,
                errorMessage(error),
              );
            }
          }
        }
      }
      return next;
    },
  };
}
