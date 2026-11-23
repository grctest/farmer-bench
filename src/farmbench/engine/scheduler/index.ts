/** Coordinates work-order planning, capacity checks, and scheduled execution. */
import type { GrainHandlingCatalog } from '../../catalog/grain-handling.ts';
import type { CropCatalog } from '../../catalog/schemas.ts';
import { compareCodeUnits } from '../../core/canonical.ts';
import { errorMessage } from '../../core/errors.ts';
import { runNightAutomations } from '../automation.ts';
import type { SimClock } from '../clock.ts';
import { applyCropWorkOrderCompletion } from '../crop-completion.ts';
import { applyFieldOperationCompletion } from '../crop-operations.ts';
import { applyZoneDECommit, isZoneDEOp } from '../crop-zone-commit.ts';
import { applyEffects, type Effect } from '../effects.ts';
import { infrastructureBlocksField } from '../infrastructure-assets.ts';
import { workerAvailable } from '../labor.ts';
import {
  applyMachineWear,
  type MachineWeatherContext,
  machineGrounded,
  machineWorkRateFactor,
  terrainFuelUplift,
  weatherWearMultiplier,
} from '../machinery.ts';
import {
  activateWorkOrder,
  advanceWorkOrder,
  boundMachineIds,
  boundOperatorIds,
  cancelWorkOrder,
  commitZone,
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
import {
  isOwnerUnavailable,
  ownerCapacityMultiplier,
  slipRate,
  workOrderSlipRate,
} from '../wellbeing-system.ts';
import {
  type CapacityResources,
  capacityResourcesForState,
  DEFAULT_CAPACITY_RESOURCES,
  phaseCapacity,
  reservePhaseShareHours,
} from './capacity.ts';
import {
  AUTO_CANCEL_PAUSED_DAYS,
  autoResumePlan,
  createResumeTelemetry,
  isPaused,
  isStale,
  nightlyOperatorRelease,
  OVERDUE_BUMP_CAP,
  overdueCancelDue,
  overdueDays,
  reassignStaleMachine,
  recordIdlePausedHours,
  recordResume,
  releaseStaleMachine,
} from './carry-over.ts';
import { applyZoneCompletion, isZoneCommittableOp } from './zone-commit.ts';

/** Converts a crop-settlement fault into a failed order and an agent-visible notice. */
function failCropSettlement(
  state: FarmState,
  order: WorkOrderState,
  clock: SimClock,
  reason: string,
): FarmState {
  return {
    ...state,
    workOrders: state.workOrders.map((candidate) =>
      candidate.id === order.id
        ? {
            ...candidate,
            status: 'failed' as const,
            machineId: null,
            operatorId: null,
            pausedReason: reason,
          }
        : candidate,
    ),
    notices: [
      ...state.notices,
      {
        id: `NOTICE-CROP-SETTLEMENT-${clock.yearIndex}-${clock.day}-${order.id}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'CROP_SETTLEMENT_FAILED',
        message: `Work order ${order.id} could not settle: ${reason}`,
      },
    ],
  };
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
/**
 * True when the operator may run the operation (mirrors booking gates).
 *
 * Spray needs both the applicator cert and WPS handling; haul/transport
 * needs the skill floor and, past the farm exemption radius, a CDL driver.
 * The optional order supplies the haul destination for the CDL check
 * (undated/no-effect orders resolve to the elevator default, exactly like
 * the booking gate). An injured owner is unqualified for everything.
 */
export function operatorQualifiedForOperation(
  state: FarmState,
  operatorId: string,
  operation: WorkOrderState['operation'],
  order?: WorkOrderState,
): boolean {
  // An injured owner cannot be booked, dispatched or resumed — mirrors the
  // OPERATOR_EXHAUSTED-style activation block.
  if (operatorId === 'W-owner') {
    return !isOwnerUnavailable(
      state.extendedSystems?.ownerInjury,
      state.extendedSystems?.ownerLifecycle,
    );
  }
  const worker = state.labour?.workers.find(
    (candidate) => candidate.id === operatorId,
  );
  if (worker === undefined || !worker.employed) return false;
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
    const exemptMiles =
      (state.workerSeams ?? []).find((entry) => entry.workerId === operatorId)
        ?.cdlExemptMiles ?? FARM_CDL_EXEMPT_MILES;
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
  // Reserve note: the overhead reserve is enforced once at booking
  // time in activate_work_order, which holds a crew slot back so booking at
  // 100% of nominal queues instead of silently succeeding. This auto-dispatch
  // path deliberately does not re-apply it: it only advances already-bound
  // active orders and promotes queued orders into physically free crew/machine
  // slots. Queued orders exist precisely because activation held them back,
  // and promotion happens as slots free — re-holding a slot here would strand
  // capacity without adding discipline.
  let availableSlots = Math.max(
    0,
    Math.min(
      effectiveResources.machines - boundMachineIds(nonActiveOrders).length,
      effectiveResources.crew - boundOperatorIds(nonActiveOrders).length,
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
    const advanced = {
      ...advanceWorkOrder(order, productiveHours, completedClock.ticks),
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
      );
      let machineId = machineIds.find(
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
          );
          machineId = machineIds.find(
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

/** Free crew/machine slots after existing bindings. */
function availableSlotsFor(
  resources: CapacityResources,
  usedMachines: number,
  usedOperators: number,
): number {
  return Math.max(
    0,
    Math.min(resources.machines - usedMachines, resources.crew - usedOperators),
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
): WorkOrderState[] {
  const orders = [...state.workOrders];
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
        isStale(candidate, completedClock.day),
    ),
  )) {
    const freeMachineId = state.machinery.machines
      .filter(
        (machine) =>
          machine.condition > 0 &&
          machine.outOfService !== true &&
          !usedMachineIds.has(machine.machineId),
      )
      .map((machine) => machine.machineId)
      .sort(compareCodeUnits)[0];
    if (freeMachineId === undefined) break;
    byId.set(
      order.id,
      reassignStaleMachine(order, freeMachineId, completedClock.day),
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

/** Posts fuel and wear for a completed or progressed work order. */
export function postWorkOrderCosts(
  state: FarmState,
  order: WorkOrderState,
  fuelLitresValue: number,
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
    Math.round(fuelLitresValue * 100 * fuelMultiplier),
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

/** Structured scheduler system options exchanged between index callers. */
export interface SchedulerSystemOptions {
  readonly resources: CapacityResources;
  readonly crops?: CropCatalog;
  readonly grainHandling?: GrainHandlingCatalog;
}

/** Builds a tick system that advances work orders and posts completion fuel costs. */
export function createSchedulerSystem(
  options: SchedulerSystemOptions,
): TickSystem {
  return {
    name: 'scheduler',
    run: (state, context) => {
      const completedClock = context.completedClock;
      const capacity = phaseCapacity(completedClock, options.resources);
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
          if (
            carried.status === 'paused_operator' &&
            carried.pausedDay !== null &&
            completedClock.day - carried.pausedDay >= AUTO_CANCEL_PAUSED_DAYS &&
            !(ownerPaused && ownerUnavailable)
          ) {
            carried = cancelWorkOrder(carried, 'stale_paused_order');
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
          carried = releaseStaleMachine(carried, completedClock.day);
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
          if (isOverdue(carried, completedClock.day)) {
            if (overdueCancelDue(carried, completedClock.day)) {
              carried = cancelWorkOrder(carried, 'overdue_window_closed');
              notices.push({
                id: `NOTICE-OVERDUE-${carried.id}-${completedClock.yearIndex}-${completedClock.day}`,
                day: completedClock.day,
                yearIndex: completedClock.yearIndex,
                phase: completedClock.phase,
                code: 'OVERDUE_ORDER',
                message: `${carried.id} overdue ${overdueDays(carried, completedClock.day)} days; auto-cancelled`,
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
        const resumePlan = autoResumePlan(workOrders, (order) => ({
          currentDay: completedClock.day,
          windowOpen: true,
          operatorAvailable:
            resumableOperators.length > 0 &&
            !(order.operatorId === 'W-owner' && ownerUnavailable),
        }));
        const plannedResumes = resumePlan.filter(
          (entry) => entry.decision.action === 'resume',
        ).length;
        if (idleWhilePausedHours > 0 || plannedResumes > 0) {
          let telemetry =
            working.extendedSystems?.resumeTelemetry ?? createResumeTelemetry();
          if (idleWhilePausedHours > 0) {
            telemetry = recordIdlePausedHours(telemetry, idleWhilePausedHours);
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
      // Overhead reserve in tick dispatch: booking already holds one crew
      // slot; auto-dispatch additionally holds the phase share of the
      // explicit daily reserve out of field hours, so less auto-progresses
      // by design. Only an explicit override reserves here — the default
      // path dispatches the full window.
      const explicitReserve = options.resources.overheadReserveHours ?? 0;
      const dispatchHours =
        explicitReserve > 0
          ? Math.max(
              0,
              capacity.fieldHours -
                reservePhaseShareHours(explicitReserve, capacity.windowHours),
            )
          : capacity.fieldHours;
      const result = runScheduler(
        working,
        dispatchHours,
        completedClock,
        options.resources,
        options.crops,
      );
      let next = result.state;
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
        const fuelLitresValue =
          progressed.hours *
          12 *
          tillageFactor *
          (1 + terrainFuelUplift(weather));
        const wear =
          progressed.hours * tillageFactor * weatherWearMultiplier(weather);
        next = postWorkOrderCosts(
          next,
          order,
          fuelLitresValue,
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
          deField?.zones !== undefined && deField.zones.length > 0;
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
