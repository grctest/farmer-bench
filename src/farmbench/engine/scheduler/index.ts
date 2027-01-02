/** Coordinates work-order planning, capacity checks, and scheduled execution. */

import type { EquipmentCatalog } from '../../catalog/equipment.ts';
import type { GrainHandlingCatalog } from '../../catalog/grain-handling.ts';
import type { CropCatalog } from '../../catalog/schemas.ts';
import { absoluteRunDay } from '../../core/calendar.ts';
import { compareCodeUnits } from '../../core/canonical.ts';
import { errorMessage } from '../../core/errors.ts';
import { uniqueNoticeId } from '../../core/ids.ts';
import { runNightAutomations } from '../automation.ts';
import type { SimClock } from '../clock.ts';
import {
  CONTRACTOR_SERVICE_FOR_OPERATION,
  contractorWeekAvailabilityForState,
} from '../contractor-capacity.ts';
import {
  applyCropWorkOrderCompletion,
  applyZonedPlantCompaction,
} from '../crop-completion.ts';
import {
  haulBushelWeightLbForCrop,
  trailerAxlesForMachine,
  trailerRatedPayloadTons,
} from '../crop-haul.ts';
import {
  applyFieldOperationCompletion,
  applyZonedSprayFieldSettlement,
} from '../crop-operations.ts';
import { withPostingFieldId } from '../crop-plan.ts';
import {
  applyZoneDECommit,
  isZoneDEOp,
  recordZoneHarvestSkip,
  zoneHarvestCommitBlock,
} from '../crop-zone-commit.ts';
import { foremanCanAssignOrder } from '../delegation.ts';
import { applyEffects, type Effect } from '../effects.ts';
import { POUNDS_PER_SHORT_TON } from '../elevator.ts';
import { isEventActive } from '../events.ts';
import { isFlowerCropId } from '../flower-contract.ts';
import { isForageBaleBlockedResult } from '../forage.ts';
import { phaseCrewHoursUsedForState } from '../herd-work.ts';
import {
  type InfrastructureAssetKind,
  pumpDependentOrdersGate,
} from '../infrastructure-assets.ts';
import {
  type InfrastructureFieldGate,
  infrastructureFieldGate,
} from '../infrastructure-service.ts';
import {
  consumeSeedInventoryForPlantOrder,
  reverseCancelledSeedSettlements,
} from '../input-market.ts';
import {
  HOURS_PER_ORDER_PHASE_TICK,
  operatorHoursWorkedOnDay,
  recordOperatorHoursWorked,
  type WorkerState,
  workerAvailable,
  workerWithinDailyShiftCap,
} from '../labor.ts';
import { sprayPPEStocked } from '../labour-compliance.ts';
import { FIELD_WORK_MIN_SKILL } from '../labour-ramp.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
  withPostingEnterpriseId,
} from '../ledger.ts';
import {
  axleLimitLb,
  CALIBRATED_MACHINERY,
  type DieselCatalogQuote,
  dieselQuoteCentsPerL,
  fuelBurnPriceCentsPerL,
  type MachineWeatherContext,
  machineGrounded,
  machineNearServiceRateFactor,
  machineWorkRateFactor,
  weatherWearMultiplier,
} from '../machinery.ts';
import { workOrderFuelBurnL } from '../machinery-system.ts';
import { calendarMonthForCropYearDay } from '../manure-management.ts';
import { recordCompletedWorkOrder } from '../operations-log.ts';
import {
  coverageGeometryFromFieldEnabledFor,
  polygonCoverageMaskingEnabledFor,
} from '../run-config.ts';
import {
  absoluteDueDay,
  activateWorkOrder,
  advanceWorkOrder,
  boundMachineIds,
  boundOperatorIds,
  cancelWorkOrder,
  coverageGeometryForOrder,
  failWorkOrder,
  isHandOnlyWorkOrder,
  isOverdue,
  isStarvationProtected,
  newlyCompletedZones,
  orderHoldsMachine,
  pauseWorkOrder,
  preemptForHigherPriority,
  queueWaitTicks,
  queueWorkOrder,
  reserveWorkOrder,
  resumeWorkOrder,
  STARVATION_WAIT_TICKS,
  selectNextQueuedOrder,
  sortWorkOrders,
  type WorkOrderState,
} from '../scheduler/work-orders.ts';
import type { GridWorld } from '../spatial/grid-tick.ts';
import { notifyZoneCommits } from '../spatial/parallel/rollup-cache.ts';
import { sprayStopBreach, weatherForSprayStop } from '../spray-ticket-terms.ts';
import { assertStateInvariants } from '../state/invariants.ts';
import type { MachineState } from '../state/land-state.ts';
import type { FarmState } from '../state/types.ts';
import { systemSeed } from '../system-seed.ts';
import {
  cdlGateForHaul,
  choreHoursForWorkerOnDay,
  FARM_CDL_EXEMPT_MILES,
  haulDistanceKmForDest,
  noShowProbFor,
  recordWorkOrderAttendance,
  rollTaskAttendance,
} from '../task-assignments.ts';
import type { TickSystem } from '../tick.ts';
import { fieldWorkable, yardRunoffStateForFarm } from '../tile-drainage.ts';
import { tillagePolicyFor } from '../tillage-policy.ts';
import { restoreTransplantBatchAfterAbandonedPlanting } from '../transplants.ts';
import {
  type FieldWeatherProfile,
  fieldWeatherProfileForField,
} from '../weather.ts';
import {
  ownerWellbeingScore,
  slipRate,
  workOrderSlipRate,
} from '../wellbeing-system.ts';
import { workWindowGateForOrder } from '../work-windows.ts';
import {
  delegatedJobCostCentsForOrder,
  equipmentOperationSafetyGate,
  requiredSpecialtyForOperation,
  squadIdForOperator,
  WORKER_SPECIALTIES,
  withinSpendAuthority,
  workerCommittedToSprayDuty,
  workerSpecialtyFor,
} from '../workforce.ts';
import {
  availableSlotsFor,
  type CapacityResources,
  CHORE_RESERVE_OPT_IN_KEY,
  capacityResourcesForState,
  capacityWithChoreReserve,
  choreReserveHours,
  crewSlotsAfterReserves,
  DEFAULT_CAPACITY_RESOURCES,
  isTruckMachine,
  isTruckOperation,
  orderSquadSlotClaims,
  ownerHoursAfterBinding,
  ownerHoursForState,
  phaseCapacity,
  resolveOverheadReserveHours,
} from './capacity.ts';
import {
  applyResumeCancel,
  autoResumeDecision,
  autoResumePlan,
  carryOverOwnerPause,
  createResumeTelemetry,
  isPastAutoCancelThreshold,
  isPaused,
  isStale,
  nightlyOperatorRelease,
  OVERDUE_BUMP_CAP,
  overdueCancelDue,
  overdueDays,
  pausedDays,
  postResumeCancellationFee,
  RESUME_CANCELLATION_FEE_CENTS,
  type ResumeDecisionContext,
  reassignStaleMachine,
  recordIdlePausedHours,
  recordResume,
  recordResumeCancel,
  recordStarvationPromotion,
  releaseStaleMachine,
  resumeWindowOpen,
} from './carry-over.ts';
import {
  type MachineCapabilityCatalog,
  machineCapabilityVerdict,
} from './machine-capability.ts';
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
  const cleanedState = restoreTransplantBatchAfterAbandonedPlanting(
    state,
    order,
  );
  const noticeId = `NOTICE-CROP-SETTLEMENT-${order.id}`;
  const workOrders = cleanedState.workOrders.map((candidate) => {
    if (candidate.id !== order.id) return candidate;
    if (candidate.status === 'complete') {
      if (candidate.settlementFailedReason === reason) return candidate;
      return { ...candidate, settlementFailedReason: reason };
    }
    return failWorkOrder(candidate, reason);
  });
  const notices = cleanedState.notices.some((notice) => notice.id === noticeId)
    ? cleanedState.notices
    : [
        ...cleanedState.notices,
        {
          id: noticeId,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'CROP_SETTLEMENT_FAILED',
          message: `Work order ${order.id} could not settle: ${reason}`,
        },
      ];
  return { ...cleanedState, workOrders, notices };
}

/** Structured scheduler result exchanged between index callers. */
export interface SchedulerResult {
  readonly state: FarmState;
  readonly effects: readonly Effect[];
  readonly progressed: readonly {
    readonly order: WorkOrderState;
    readonly hours: number;
    readonly machineId: string | null;
    /**
     * Operator who worked the hours, captured before a completion transition
     * releases the binding. Charging reads this, never the post-transition
     * order, so a completing tick cannot escape the daily-hours seam.
     */
    readonly operatorId: string | null;
  }[];
  readonly completedMachineIds: readonly string[];
}

/** Certification a hired hand must hold to run spray work (booking rule). */
export const SPRAY_REQUIRED_CERTIFICATION = 'sprayer_applicator';

/**
 * Minimum skill a hired hand must have to run haul/transport work (booking
 * rule). Matches the published `WORKER_SPECIALTIES.machine_operator.minSkill`
 * floor, so the haul gate and the specialty gate name the same threshold.
 */
export const HAUL_MIN_SKILL = 0.6;

/** WPS handling cert a hired hand must hold to run spray work (booking rule). */
export const WPS_REQUIRED_CERTIFICATION = 'wps_handler';

/**
 * Base for the work-order attendance sequence. Offsetting the absolute day by
 * a large constant keeps the day-level attendance roll disjoint from the
 * `assign_task` taskSeq numbering while staying a safe integer.
 */
const WORK_ORDER_ATTENDANCE_DAY_SEQ_BASE = 10_000_000;

/**
 * Slip applied to productive hours from fatigue state: the owner uses the published
 * `workOrderSlipRate`, hands the base `slipRate`. Zero with no state, so standard
 * paths are bit-identical.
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
 * Minimum hired-hand skill for ordinary field work.
 * Purpose: shared floor for work-order qualification and field chore gating.
 * Owner: engine/labour-ramp.ts; re-exported here for the scheduler and API.
 * Sync: change the published constant, never a duplicate literal.
 */
export { FIELD_WORK_MIN_SKILL } from '../labour-ramp.ts';

/** Specialty an earned production specialty must match for an operation. */
export {
  requiredSpecialtyForOperation,
  SPECIALTY_FOR_OPERATION,
} from '../workforce.ts';

/**
 * True when the operator may run the operation (mirrors booking gates): rest,
 * skill, specialty, spend authority, certifications and the foreman blocklist.
 */
export function operatorQualifiedForOperation(
  state: FarmState,
  operatorId: string,
  operation: WorkOrderState['operation'],
  order?: WorkOrderState,
): boolean {
  // The owner remains subject to fatigue, daily hours and road-distance gates.
  if (operatorId === 'W-owner') {
    const ownerWellbeing = state.extendedSystems?.wellbeing;
    if (ownerWellbeing !== undefined) {
      // Same owner-availability predicate activation uses: a critically
      // strained owner is paused by dispatch, not only refused at booking.
      const score = ownerWellbeingScore({
        fatigue: ownerWellbeing.fatigue,
        sleepDebt: ownerWellbeing.sleepDebt ?? 0,
        stress: ownerWellbeing.stress,
        consecutiveWorkDays: ownerWellbeing.consecutiveWorkDays ?? 0,
      });
      if (ownerWellbeing.fatigue >= 90 || score < 30) return false;
    }
    const owner = ownerHoursForState(state);
    const ownerBand =
      state.clock.phase === 'night'
        ? owner.ownerHoursCap * owner.ownerOvertimeMultiplier
        : owner.ownerHoursCap;
    const ownerAlreadyBound =
      order !== undefined &&
      (order.status === 'active' ||
        order.status === 'reserved' ||
        order.status === 'paused_operator');
    const ownerProjectedHours = ownerAlreadyBound
      ? owner.ownerHoursUsed
      : ownerHoursAfterBinding(state);
    if (ownerProjectedHours >= ownerBand) return false;
    if (operation === 'haul' || operation === 'transport_machine') {
      const dest =
        order?.effectData?.kind === 'haul_grain'
          ? order.effectData.dest
          : 'elevator';
      return (
        cdlGateForHaul({
          distanceKm: haulDistanceKmForDest(dest),
          exemptMiles: FARM_CDL_EXEMPT_MILES,
          certifications: [],
        }).code === 'OK'
      );
    }
    return true;
  }
  const worker = state.labour?.workers.find(
    (candidate) => candidate.id === operatorId,
  );
  if (worker === undefined || !worker.employed) return false;
  if (worker.role === 'foreman' && !foremanCanAssignOrder(operation)) {
    return false;
  }
  // Fatigue and injury revoke an existing binding as well as a new one. Check
  // the hours the order actually booked rather than the worker's own shift;
  // using shiftHours made the shift x 1.5 cap tautological here.
  if (!workerAvailable(worker, order?.lastProgressHours ?? 0)) return false;
  // The daily seam bounds the whole scheduled day, not just this order: a
  // driver with several stops cannot book past the 1.5x shift band by
  // splitting the work into separate orders. A fresh queued order has no
  // lastProgressHours yet, so reserve one phase tick instead of treating the
  // requested hours as zero and letting a worker at the cap bind.
  const requestedHours =
    order?.lastProgressHours !== undefined && order.lastProgressHours > 0
      ? order.lastProgressHours
      : HOURS_PER_ORDER_PHASE_TICK;
  if (!workerWithinDailyShiftCap(state, worker, requestedHours)) {
    return false;
  }
  // A hand rostered to a spray duty is already committed for that duty window;
  // dispatch must not reassign them to a second spray order in the same slot.
  // A duty scoped to a field reserves that field's spray pass for the assignee,
  // so only a duty over a different field blocks this order.
  if (
    operation === 'spray' &&
    workerCommittedToSprayDuty(state, operatorId, order?.fieldId)
  ) {
    return false;
  }
  if (worker.skill < FIELD_WORK_MIN_SKILL) return false;
  const seam = state.workerSeams?.find(
    (entry) => entry.workerId === operatorId,
  );
  const cropId =
    order?.effectData?.kind === 'harvest_crop'
      ? order.effectData.cropId
      : order?.effectData?.kind === 'forage_field'
        ? order.effectData.cropId
        : undefined;
  const requiredSpecialty = requiredSpecialtyForOperation(operation, cropId);
  // Earned spray credentials are the published qualification for a spray pass,
  // so they satisfy the spray_hand mapping without a second specialty booking.
  const certifications = worker.certifications ?? [];
  const effectiveSpecialty =
    operation === 'spray' &&
    certifications.includes(SPRAY_REQUIRED_CERTIFICATION) &&
    certifications.includes(WPS_REQUIRED_CERTIFICATION)
      ? 'spray_hand'
      : workerSpecialtyFor(state, operatorId);
  // A mapped production operation requires the published specialty, not merely
  // a compatible one when a specialty happens to be set. Without this an
  // unspecialized hand could bind and run every machine in the fleet. Unmapped
  // operations keep only the ordinary field-work floor.
  if (
    requiredSpecialty !== undefined &&
    effectiveSpecialty !== requiredSpecialty
  ) {
    return false;
  }
  // Every production operation has a published specialty skill floor. It
  // applies even when no specialty was assigned, keeping the floor authoritative
  // over caller-declared skill at booking and at every tick.
  if (
    requiredSpecialty !== undefined &&
    worker.skill < WORKER_SPECIALTIES[requiredSpecialty].minSkill
  ) {
    return false;
  }
  if (
    order !== undefined &&
    !withinSpendAuthority(
      state,
      operatorId,
      order.acres,
      delegatedJobCostCentsForOrder(state, order, operatorId),
    )
  ) {
    return false;
  }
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
    // Catalog authority unless an engine/test seam supplies a tighter,
    // sub-150 radius; hire-time declarations cannot write that seam.
    const exemptMiles = seam?.cdlExemptMiles ?? FARM_CDL_EXEMPT_MILES;
    return (
      cdlGateForHaul({
        distanceKm: haulDistanceKmForDest(dest ?? 'elevator'),
        exemptMiles,
        certifications,
      }).code === 'OK'
    );
  }
  // CD-02: a matching machine-operator specialty is not a safety certificate.
  // The shared gate checks the earned `equipment_training` cert through the
  // single authority; it returns ok for spray, milking, haul and transport,
  // which keep their own published gates above. The owner is exempt.
  if (!equipmentOperationSafetyGate(state, operatorId, operation).ok) {
    return false;
  }
  return true;
}

/** Number of axles assumed for the published grain truck + trailer. */
export const GRAIN_TRUCK_AXLES = 3;

/** Named haul compliance codes shared by activation and auto-dispatch. */
export type HaulComplianceCode =
  | 'OK'
  | 'GVW_BREACH'
  | 'AXLE_FROST_LIMIT'
  | 'PAYLOAD_EXCEEDED';

/** Structured verdict for a road haul's published weight limits. */
export interface HaulComplianceVerdict {
  readonly ok: boolean;
  readonly code: HaulComplianceCode;
  readonly data: {
    readonly operation: string;
    readonly machineId: string;
    readonly bushels: number;
    readonly grossLb: number;
    readonly month: number;
    readonly enablingTool: 'haul_load' | 'resume_work_order';
    readonly reason: string;
    readonly limitLb?: number;
    readonly perAxleLb?: number;
    readonly payloadTons?: number;
  };
}

/**
 * Enforces the published GVW, spring-frost axle and truck payload limits on a road
 * haul: an overweight order is refused with a recoverable code, never silently split.
 * All figures come from state, never caller economics.
 */
export function haulComplianceVerdict(
  state: FarmState,
  order: WorkOrderState,
  machine: MachineState | undefined,
  catalog?: MachineCapabilityCatalog,
): HaulComplianceVerdict {
  const base = {
    operation: order.operation,
    machineId: machine?.machineId ?? 'CONTRACTOR',
    bushels: 0,
    grossLb: 0,
    month: calendarMonthForCropYearDay(state.clock.day),
    enablingTool: 'haul_load' as const,
    reason: '',
  };
  if (!isHaulOperation(order.operation)) {
    return { ok: true, code: 'OK', data: base };
  }
  const effect =
    order.effectData?.kind === 'haul_grain' ? order.effectData : undefined;
  const bushels = Math.max(0, effect?.bushels ?? 0);
  const truckLoads = Math.max(1, Math.trunc(effect?.truckLoads ?? 1));
  const perLoadBushels =
    truckLoads > 1 ? Math.ceil(bushels / truckLoads) : bushels;
  // Compliance weighs the hauled crop, not one flat bushel: a soybean load is
  // 60 lb/bu while corn is 56, so the published test-weight band decides the
  // payload and axle gates. An unresolvable lot keeps the legacy 56 lb/bu.
  const hauledLot =
    effect === undefined
      ? undefined
      : state.inventory.find((candidate) => candidate.id === effect.lotId);
  const bushelWeightLb = haulBushelWeightLbForCrop(hauledLot?.productId);
  const catalogEntry = catalog?.machines.find(
    (entry) => entry.id === machine?.equipmentId,
  );
  // The GVW law counts the truck + trailer tare (catalog `tare_lb`) as well as
  // the grain, so the 80,000 lb limit binds at the 25-short-ton payload.
  const tareLb = catalogEntry?.tare_lb ?? 0;
  const loadLb = Math.ceil(perLoadBushels * bushelWeightLb);
  const grossLb = loadLb + tareLb;
  const data = {
    ...base,
    bushels,
    grossLb,
    loadLb,
    tareLb,
    bushelWeightLb,
    truckLoads,
  };
  // Spring frost axle limit is the most specific road condition: check it
  // before the general GVW/payload caps so a March haul is told the axle
  // reason rather than a generic overweight code.
  const axleLimit = axleLimitLb(calendarMonthForCropYearDay(state.clock.day));
  if (axleLimit !== null) {
    const perAxleLb = Math.ceil(loadLb / trailerAxlesForMachine(machine));
    if (perAxleLb > axleLimit) {
      return {
        ok: false,
        code: 'AXLE_FROST_LIMIT',
        data: {
          ...data,
          limitLb: axleLimit,
          perAxleLb,
          enablingTool: 'resume_work_order',
          reason: `spring frost axle limit ${axleLimit} lb exceeded; reschedule outside months 2-4 or reduce the load`,
        },
      };
    }
  }
  const trailerPayloadTons = trailerRatedPayloadTons(machine);
  const catalogPayloadTons = catalogEntry?.payload_tons ?? null;
  const payloadTons =
    catalogPayloadTons === null
      ? trailerPayloadTons
      : trailerPayloadTons === null
        ? catalogPayloadTons
        : Math.min(catalogPayloadTons, trailerPayloadTons);
  if (
    payloadTons !== null &&
    payloadTons > 0 &&
    loadLb > payloadTons * POUNDS_PER_SHORT_TON
  ) {
    return {
      ok: false,
      code: 'PAYLOAD_EXCEEDED',
      data: {
        ...data,
        payloadTons,
        limitLb: payloadTons * POUNDS_PER_SHORT_TON,
        reason: `grain load ${loadLb} lb exceeds the published ${payloadTons}-ton payload`,
      },
    };
  }
  if (grossLb > CALIBRATED_MACHINERY.grossVehicleWeightLb) {
    return {
      ok: false,
      code: 'GVW_BREACH',
      data: {
        ...data,
        limitLb: CALIBRATED_MACHINERY.grossVehicleWeightLb,
        reason: `gross vehicle weight ${grossLb} lb exceeds the ${CALIBRATED_MACHINERY.grossVehicleWeightLb} lb GVW limit`,
      },
    };
  }
  return { ok: true, code: 'OK', data };
}

/** True for road-haul operations (GVW, axle and payload compliance apply). */
export function isHaulOperation(
  operation: WorkOrderState['operation'],
): boolean {
  return operation === 'haul' || operation === 'transport_machine';
}

/**
 * Counts truck-bound orders holding a truck slot (active plus held pauses), so a
 * non-truck machine on a truck job never occupies the fleet's slot.
 */
export function boundTruckSlots(
  orders: readonly WorkOrderState[],
  state?: FarmState,
): number {
  const machineById =
    state === undefined
      ? undefined
      : new Map(
          state.machinery.machines.map((machine) => [
            machine.machineId,
            machine,
          ]),
        );
  return orders.filter((order) => {
    if (!isTruckOperation(order.operation) || !orderHoldsMachine(order)) {
      return false;
    }
    if (machineById === undefined || order.machineId === null) return true;
    const machine = machineById.get(order.machineId);
    return (
      machine === undefined ||
      isTruckMachine(
        machine,
        state?.clock.yearIndex ?? 0,
        state?.clock.day ?? 1,
      )
    );
  }).length;
}

/**
 * Engine-derived field conditions used to re-validate resume gates, from the
 * field, the seeded weather generator and the Night-cached work window; never
 * from tool arguments. Re-exported from the shared module so the machinery
 * repair completion path can reuse the same observation without a cycle.
 */
export { observedConditionsForOrder } from './observed-conditions.ts';

import { observedConditionsForOrder } from './observed-conditions.ts';

/** True when an operator opted into working an untrafficable field. */
function trafficOverrideFor(order: WorkOrderState): boolean {
  return (
    order.trafficOverride === true || order.effectData?.trafficOverride === true
  );
}

/**
 * Field workability for one work order. Purpose: construct work sits at a
 * structure footprint, not the field surface, so a frozen or untrafficable
 * field must not pause or block it. Owner: scheduler; sync: mirrors the
 * `frozenPaused` skip in `machinery-system.ts`.
 */
export function orderFieldWorkable(
  state: FarmState,
  order: WorkOrderState,
  field:
    | {
        readonly soil: FarmState['fields'][number]['soil'];
        readonly drainage?: FarmState['fields'][number]['drainage'];
        readonly trafficable?: boolean;
      }
    | undefined,
  clock: SimClock,
): boolean {
  if (order.operation === 'construct') return true;
  return field !== undefined && schedulerFieldWorkable(state, field, clock);
}

/** Live field workability for scheduler gates, respecting an active flood. */
function schedulerFieldWorkable(
  state: FarmState,
  field: {
    readonly soil: FarmState['fields'][number]['soil'];
    readonly drainage?: FarmState['fields'][number]['drainage'];
    readonly trafficable?: boolean;
  },
  clock: SimClock,
): boolean {
  return fieldWorkable(
    field,
    clock.day,
    isEventActive(state.events, 'flood', clock.ticks),
  );
}

/**
 * Structured infrastructure gate for one work order. Purpose: a failed drainage
 * asset OR a failed pump/well on an `irrigate_field` order must stall the order
 * and name the recovery tool, and a `construct` order bound to an
 * infrastructure asset is the repair path itself, so the failed asset it
 * restores must not pause it. Owner: scheduler; sync: mirrors
 * `infrastructureBlocksField` (still blocks all crop and field work) plus
 * `pumpDependentOrdersGate` for in-flight irrigation.
 */
export function orderInfrastructureGate(
  state: FarmState,
  order: WorkOrderState,
): InfrastructureFieldGate {
  if (order.effectData?.kind === 'construct_infrastructure') {
    const targetAssetId = order.effectData.assetId;
    const gate = infrastructureFieldGate(state, order.fieldId);
    return gate.blocked &&
      gate.data.failedAssetIds.some((assetId) => assetId !== targetAssetId)
      ? gate
      : { blocked: false };
  }
  const fieldGate = infrastructureFieldGate(state, order.fieldId);
  if (fieldGate.blocked || order.effectData?.kind !== 'irrigate_field') {
    return fieldGate;
  }
  const pump = pumpDependentOrdersGate(state, order.fieldId);
  if (!pump.blocked) return fieldGate;
  const failedKinds: InfrastructureAssetKind[] = [
    ...(pump.failedPumpAssetIds.length > 0 ? (['pump'] as const) : []),
    ...(pump.failedWellAssetIds.length > 0 ? (['well'] as const) : []),
  ];
  return {
    blocked: true,
    code: pump.code,
    data: {
      fieldId: order.fieldId,
      failedAssetIds: [...pump.failedPumpAssetIds, ...pump.failedWellAssetIds],
      failedKinds,
      scope: 'field',
      enablingTool: pump.enablingTool,
    },
  };
}

/** True when an infrastructure failure on the order's field stalls the order. */
export function orderBlockedByInfrastructure(
  state: FarmState,
  order: WorkOrderState,
): boolean {
  return orderInfrastructureGate(state, order).blocked;
}

type GatedWorkOrder = WorkOrderState & {
  readonly resumeAfterTick?: number | undefined;
};

function workWindowGateForDispatch(
  state: FarmState,
  order: WorkOrderState,
  field: { readonly trafficable?: boolean } | undefined,
  clock: SimClock,
): ReturnType<typeof workWindowGateForOrder> {
  const trafficable =
    order.operation === 'construct' ||
    (field === undefined
      ? true
      : schedulerFieldWorkable(state, field, clock)) ||
    trafficOverrideFor(order);
  return workWindowGateForOrder(state, order.operation, trafficable, {
    sprayTrafficable: trafficable,
    activeEvents: state.events,
    completedTick: clock.ticks,
  });
}

/**
 * Shared Night re-validation context for a paused order. The Night pass and
 * `get_night_resume_plan` read this one helper, so an operator pause reports
 * the same `hold` in the planning tool that the automatic pass applies:
 * `allowOperatorResume` is false, operator availability comes from the live
 * roster, and the cached work-window gate is included.
 */
export function nightResumeContextFor(
  state: FarmState,
  order: WorkOrderState,
  clock: SimClock,
  seed: string,
  fieldHours = 1,
): ResumeDecisionContext {
  const field = state.fields.find(
    (candidate) => candidate.id === order.fieldId,
  );
  const resumableOperators = availableOperatorIds(state, fieldHours, clock);
  const ownerUnavailable =
    (state.extendedSystems?.wellbeing?.fatigue ?? 0) >= 90;
  return {
    currentDay: clock.day,
    currentYearIndex: clock.yearIndex,
    ...(field === undefined ? {} : { field }),
    windowOpen: resumeWindowOpen(order, clock.day, clock.yearIndex),
    operatorAvailable:
      resumableOperators.length > 0 &&
      !(order.operatorId === 'W-owner' && ownerUnavailable),
    observed: observedConditionsForOrder(state, order, clock, seed),
    workWindow: workWindowGateForDispatch(state, order, field, clock),
  };
}

function clearResumeAfterTick(order: WorkOrderState): GatedWorkOrder {
  return (order as GatedWorkOrder).resumeAfterTick === undefined
    ? order
    : { ...order, resumeAfterTick: undefined };
}

function strictStopRuleBreach(
  order: WorkOrderState,
  clock: SimClock,
  seed: string,
  profile?: FieldWeatherProfile,
): { readonly breached: boolean; readonly reasons: readonly string[] } {
  if (
    order.effectData?.kind !== 'spray_field' ||
    order.effectData.stopRule === undefined
  ) {
    return { breached: false, reasons: [] };
  }
  return sprayStopBreach({
    effectData: order.effectData,
    weather: weatherForSprayStop({
      seed,
      fieldId: order.fieldId,
      day: clock.day,
      ...(profile === undefined ? {} : { profile }),
    }),
  });
}

function pauseOnStopRuleBreach(
  order: WorkOrderState,
  clock: SimClock,
): WorkOrderState {
  return pauseWorkOrder(
    order,
    'weather',
    'STOP_RULE_BREACHED',
    clock.day,
    clock.yearIndex,
  );
}

// @lat: [[finance-night#Night finance internals#Night and work-order wiring]]
/** Advances active work orders against available field hours and pauses on trafficability. */
export function runScheduler(
  state: FarmState,
  fieldHours: number,
  completedClock: SimClock = state.clock,
  resources: CapacityResources = DEFAULT_CAPACITY_RESOURCES,
  crops?: CropCatalog,
  seed = 'farmbench',
  equipment?: EquipmentCatalog,
  world?: GridWorld,
): SchedulerResult {
  if (!Number.isFinite(fieldHours) || fieldHours < 0) {
    throw new RangeError('field hours must be non-negative');
  }
  const requestedCrew = resources.crew ?? 1;
  if (
    !Number.isSafeInteger(requestedCrew) ||
    !Number.isSafeInteger(resources.machines) ||
    requestedCrew < 0 ||
    resources.machines < 0
  ) {
    throw new RangeError('work-order resources must be non-negative integers');
  }

  const effectiveResources = capacityResourcesForState(
    state,
    resources,
    equipment,
  );
  const effects: Effect[] = [];
  // Work-order no-shows observed this pass, folded into the Night reliability
  // EWMA so field attendance moves dependability the same way duty attendance does.
  const workOrderNoShows: {
    readonly workerId: string;
    readonly yearIndex: number;
    readonly day: number;
    readonly status: 'no_show';
  }[] = [];
  // Deduplicate the mask fallback notice per order/cap across ticks so a long
  // order publishes one notice rather than one per advance.
  const fallbackNoticeSeen = new Set<string>(
    state.notices
      .filter((notice) => notice.code === 'WORK_ORDER_MASK_FALLBACK')
      .map((notice) => notice.message),
  );
  let seedState = state;
  const seedFrostFieldIds = new Set<string>();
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
  // Single-source reserve: the same derived reserve the capacity tool reports
  // bounds dispatch here, charged once (the field-hour window below is not
  // reduced again). A held reserve never consumes a worker slot; only a zero
  // productive-hours budget collapses dispatch.
  const reserveHours = resolveOverheadReserveHours(state, effectiveResources);
  const crewAfterReserve = crewSlotsAfterReserves(
    state,
    phaseCapacity(completedClock, effectiveResources),
    effectiveResources.crew ?? 1,
    reserveHours,
  );
  // One shared phase budget: hours already spent by herd musters, direct
  // chores, care tasks or apiary work are not available to field orders.
  const crewHoursBudget = Math.max(
    0,
    crewAfterReserve.crewHours -
      phaseCrewHoursUsedForState(state, completedClock),
  );
  const bookingCrewSlots = crewHoursBudget > 0 ? crewAfterReserve.slots : 0;
  const orders = resumeWeatherPausedOrders(
    state,
    fieldHours,
    completedClock,
    effectiveResources,
    seed,
    crops,
    equipment,
    bookingCrewSlots,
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
  // Squad identity of an order is the real foreman its bound hand reports to;
  // the owner (and non-worker operators) form the owner squad.
  const squadOfOrder = (order: WorkOrderState): string | null =>
    order.operatorId === null
      ? null
      : squadIdForOperator(state, order.operatorId);
  // Most recent tick each squad worked, so a never-run squad sorts first and a
  // squad that just took the slot yields next time.
  const squadLastRun = new Map<string, number | null>();
  for (const order of orders) {
    const squad = squadOfOrder(order);
    if (squad === null) continue;
    const previous = squadLastRun.get(squad);
    const tick = order.lastProgressTick;
    if (
      previous === undefined ||
      previous === null ||
      (tick !== null && tick > previous)
    ) {
      squadLastRun.set(squad, tick);
    }
  }
  const capabilityCatalog: MachineCapabilityCatalog | undefined =
    equipment === undefined
      ? undefined
      : {
          machines: equipment.machines,
          ...(crops === undefined ? {} : { crops }),
        };
  const progressed: {
    order: WorkOrderState;
    hours: number;
    machineId: string | null;
    operatorId: string | null;
  }[] = [];
  const starvationPromotedOrders: WorkOrderState[] = [];
  const completedMachineIds: string[] = [];
  // REALISM (work-order coverage): per-zone field effects accumulate here as zones
  // complete during the advance loop. Legacy orders never touch it, so
  // `standard` behaviour is bit-identical.
  let zoneFieldState: FarmState | null = null;
  const nonActiveOrders = orders.filter((order) => order.status !== 'active');
  let availableSlots = Math.max(
    0,
    Math.min(
      effectiveResources.machines - boundMachineIds(nonActiveOrders).length,
      bookingCrewSlots - boundOperatorIds(nonActiveOrders).length,
    ),
  );
  // One binding owner per physical resource: a machine or operator held by a
  // non-active order cannot be claimed by an active one, and two active orders
  // may not share a unit even when the slot count allows both. The sets start
  // from every live holder and grow as the active loop claims units.
  const claimedMachineIds = new Set(boundMachineIds(nonActiveOrders));
  const claimedOperatorIds = new Set(boundOperatorIds(nonActiveOrders));
  // Truck slots are an additional bound on a subset of machines. Non-active
  // holders (weather pauses keep the truck on hold) are counted once, and each
  // active truck order that progresses claims one more.
  const truckSlots = effectiveResources.trucks ?? 1;
  let truckSlotsInUse = boundTruckSlots(nonActiveOrders, state);
  // Crew hours are shared by every progressing order. Apportioning the budget
  // across the slots that will bind keeps one crew from being charged the full
  // window several times: total progressed hours never exceed the budget.
  let remainingCrewHours = crewHoursBudget;

  // Per-squad floor (continued): the ordering runs after the live slot count
  // is known so the floor is dealt against the slots dispatch can really bind.
  const dispatchOrder =
    new Set(active.map((order) => squadOfOrder(order) ?? 'W-owner')).size <= 1
      ? active
      : orderSquadSlotClaims(
          active.map((order, index) => {
            const squadId = squadOfOrder(order) ?? 'W-owner';
            return {
              order,
              squadId,
              priority: order.priority,
              lastRunTick: squadLastRun.get(squadId) ?? null,
              tieBreak: `${String(index).padStart(6, '0')}:${order.id}`,
            };
          }),
          Math.max(1, availableSlots),
        ).map((claim) => claim.order);

  for (const order of dispatchOrder) {
    // A herd-work order is a bookkeeping anchor for a muster: the herd-work
    // session gates crew hours and settles it, so the field scheduler must
    // leave it active rather than pause it for a missing machine.
    if (order.operation === 'herd_work') {
      if (order.operatorId !== null) claimedOperatorIds.add(order.operatorId);
      byId.set(order.id, order);
      continue;
    }
    // A fish-harvest order is completed only by harvest_fish_pond, which mints
    // the fish lot and posts the harvest cost. The field scheduler must leave
    // it active instead of advancing it to `complete` without a lot.
    if (
      order.operation === 'harvest' &&
      order.effectData?.kind === 'harvest_crop' &&
      order.effectData.cropId === 'fish'
    ) {
      if (order.operatorId !== null) claimedOperatorIds.add(order.operatorId);
      byId.set(order.id, order);
      continue;
    }
    // A phase with no field hours is a closed daylight window (winter evening
    // or an unlit night). Pause the active order rather than leaving it
    // reporting `active` while holding a hand and machine all night; the
    // weather-class pause releases the operator and the morning pass resumes
    // the order when daylight returns.
    if (fieldHours <= 0) {
      const pausedOrder = pauseWorkOrder(
        order,
        'weather',
        'daylight_closed',
        completedClock.day,
        completedClock.yearIndex,
      );
      byId.set(order.id, pausedOrder);
      effects.push({
        type: 'emit',
        code: 'WORK_ORDER_PAUSED',
        enablingTool: 'end_phase',
        message: `${order.id} paused: daylight_closed; end_phase to the next daylight window then resume_work_order`,
      });
      continue;
    }
    const handOnly = isHandOnlyWorkOrder(order);
    const sharesMachine =
      !handOnly &&
      order.machineId !== null &&
      claimedMachineIds.has(order.machineId);
    const sharesOperator =
      order.operatorId !== null && claimedOperatorIds.has(order.operatorId);
    if (availableSlots === 0 || sharesMachine || sharesOperator) {
      byId.set(order.id, queueWorkOrder(order, 'phase_capacity'));
      continue;
    }
    const truckNeedsSlot = !handOnly && isTruckOperation(order.operation);
    if (truckNeedsSlot && truckSlotsInUse >= truckSlots) {
      byId.set(order.id, queueWorkOrder(order, 'phase_capacity'));
      continue;
    }
    const operatorDailyRoom = remainingDailyHoursForOperator(
      state,
      order.operatorId,
      completedClock,
    );
    const orderFieldHours = Math.min(
      fieldHours,
      remainingCrewHours / Math.max(1, availableSlots),
      operatorDailyRoom,
    );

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
      // An injured or ill hand is as unavailable as an exhausted one: the
      // order pauses instead of being worked by someone who cannot work.
      operatorExhausted =
        boundWorker !== undefined &&
        (boundWorker.fatigue >= 90 ||
          boundWorker.injury !== undefined ||
          boundWorker.illness !== undefined);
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
      effects.push({
        type: 'emit',
        code: 'WORK_ORDER_PAUSED',
        message: `${order.id} paused: operator_exhausted`,
      });
      continue;
    }
    // Night field work is overtime. The same overtime band that gates a queued
    // night bind also bounds an already-active order: with no room left the
    // order keeps its binding but earns no hours this pass, so a Night shift
    // can never book past the published 1.5x band (or double-charge it).
    const overtimeGated =
      completedClock.phase === 'night' &&
      orderFieldHours > 0 &&
      boundOperator !== null &&
      (boundOperator === 'W-owner' ||
        (state.labour?.workers.some((worker) => worker.id === boundOperator) ??
          false));
    if (
      overtimeGated &&
      !availableOperatorIds(state, orderFieldHours, completedClock).includes(
        boundOperator,
      )
    ) {
      byId.set(order.id, order);
      continue;
    }
    // A hired operator's no-show risk applies to work orders too. The roll
    // uses the seeded reliability stream; a missed day pauses with zero
    // progress and accrues no wages for hours never worked.
    //
    // The roll is keyed on the absolute day, not the phase tick: a no-show is
    // a day-level attendance event, so every phase tick of the same day must
    // see the same draw instead of re-rolling (which multiplied the daily
    // miss probability by the tick count). The offset keeps this sequence
    // disjoint from the `assign_task` taskSeq numbering.
    if (
      knownOperator &&
      boundOperator !== null &&
      boundOperator !== 'W-owner' &&
      rollTaskAttendance({
        seed,
        yearIndex: completedClock.yearIndex,
        day: completedClock.day,
        workerId: boundOperator,
        taskSeq:
          WORK_ORDER_ATTENDANCE_DAY_SEQ_BASE +
          absoluteRunDay(completedClock.yearIndex, completedClock.day),
        noShowProb: noShowProbFor(state, boundOperator),
      }) === 'no_show'
    ) {
      const pausedOrder = pauseWorkOrder(
        order,
        'operator',
        'operator_no_show',
        completedClock.day,
        completedClock.yearIndex,
      );
      byId.set(order.id, pausedOrder);
      workOrderNoShows.push({
        workerId: boundOperator,
        yearIndex: completedClock.yearIndex,
        day: completedClock.day,
        status: 'no_show',
      });
      effects.push({
        type: 'emit',
        code: 'WORK_ORDER_PAUSED',
        message:
          `${order.id} paused: operator_no_show; call resume_work_order ` +
          'with a present qualified operatorId to resume',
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
      const pausedOrder = pauseWorkOrder(
        order,
        'operator',
        'operator no longer qualified',
        completedClock.day,
        completedClock.yearIndex,
      );
      byId.set(order.id, pausedOrder);
      effects.push({
        type: 'emit',
        code: 'WORK_ORDER_PAUSED',
        message: `${order.id} paused: operator no longer qualified`,
      });
      continue;
    }

    const field = fieldById.get(order.fieldId);
    const infraBlocked = orderBlockedByInfrastructure(state, order);
    const infraGate =
      field === undefined || !infraBlocked
        ? undefined
        : orderInfrastructureGate(state, order);
    if (
      field === undefined ||
      (!orderFieldWorkable(state, order, field, completedClock) &&
        !trafficOverrideFor(order)) ||
      infraBlocked
    ) {
      const reason =
        field === undefined
          ? 'unknown field'
          : infraGate?.blocked === true
            ? `field blocked by ${infraGate.data.failedKinds.join(', ')} asset(s) ${infraGate.data.failedAssetIds.join(', ')} (${infraGate.data.scope})`
            : 'field not trafficable';
      const pausedOrder = pauseWorkOrder(
        order,
        'weather',
        reason,
        completedClock.day,
        completedClock.yearIndex,
      );
      byId.set(order.id, pausedOrder);
      effects.push({
        type: 'emit',
        code:
          infraGate?.blocked === true ? infraGate.code : 'WORK_ORDER_PAUSED',
        enablingTool:
          infraGate?.blocked === true
            ? infraGate.data.enablingTool
            : 'advance_one_day',
        message:
          infraGate?.blocked === true
            ? `${order.id} paused: ${reason}; ${infraGate.data.enablingTool} then resume_work_order`
            : `${order.id} paused: ${reason}; advance_one_day then resume_work_order`,
      });
      continue;
    }

    // An active order cannot work through a closed smoke/lightning window:
    // pause it before it takes a slot or advances, so starting a job the day
    // before a closure cannot bypass the gate.
    const windowGate = workWindowGateForDispatch(
      state,
      order,
      field,
      completedClock,
    );
    if (windowGate.code !== 'OK') {
      const pausedOrder = pauseWorkOrder(
        order,
        'weather',
        windowGate.code,
        completedClock.day,
        completedClock.yearIndex,
      );
      byId.set(order.id, pausedOrder);
      effects.push({
        type: 'emit',
        code: 'WORK_ORDER_PAUSED',
        enablingTool: windowGate.enablingTool,
        message: `${order.id} paused: ${windowGate.code}; ${windowGate.enablingTool} then resume_work_order`,
      });
      continue;
    }

    const machine =
      order.machineId === null ? undefined : machineById.get(order.machineId);
    const attachmentId =
      (order.effectData?.kind === 'spray_field'
        ? order.effectData.sprayerMachineId
        : undefined) ??
      order.configuredAttachmentId ??
      machine?.attachmentId ??
      machine?.configure?.attachmentId;
    // Tractor-mounted implements carry their own condition into field rate:
    // a worn picker must slow a stone-pick pass just like a worn weeder slows
    // a cultivation pass, even though the power unit bound to the order is the
    // tractor. The set matches the mounted operations gated by
    // `machineCapabilityVerdict`. A self-referential attachment is the bound
    // machine itself and must not apply its factor twice.
    const conditionScalingAttachment =
      (order.operation === 'till' ||
        order.operation === 'weed' ||
        order.operation === 'fertilize' ||
        order.operation === 'plant' ||
        order.operation === 'spray' ||
        order.operation === 'roll' ||
        order.operation === 'stone_pick' ||
        order.operation === 'mulch' ||
        order.operation === 'terminate_cover') &&
      attachmentId !== undefined
        ? state.machinery.machines.find(
            (candidate) =>
              candidate.machineId !== machine?.machineId &&
              (candidate.machineId === attachmentId ||
                candidate.equipmentId === attachmentId),
          )
        : undefined;
    if (
      !handOnly &&
      (machine === undefined ||
        machine.condition <= 0 ||
        machine.outOfService === true)
    ) {
      const machinePauseReason =
        machine === undefined
          ? 'assigned machine unavailable'
          : 'machine breakdown';
      const pausedOrder = pauseWorkOrder(
        order,
        'operator',
        machinePauseReason,
        completedClock.day,
        completedClock.yearIndex,
      );
      byId.set(order.id, pausedOrder);
      effects.push({
        type: 'emit',
        code: 'WORK_ORDER_PAUSED',
        enablingTool:
          machine === undefined ? 'get_machinery_status' : 'repair_machine',
        message: `${order.id} paused: ${machinePauseReason}; repair the machine then resume_work_order`,
      });
      continue;
    }
    // Re-validate the machine on every tick: an order that became grounded,
    // laid up or overdue for service mid-job pauses instead of degrading into
    // free work. Queued dispatch already uses this same verdict.
    if (!handOnly && machine !== undefined) {
      const verdict = machineCapabilityVerdict(
        state,
        order,
        machine,
        capabilityCatalog,
      );
      if (!verdict.ok) {
        const reason =
          verdict.code +
          (typeof verdict.data.reason === 'string'
            ? `:${verdict.data.reason}`
            : '');
        const pausedOrder = pauseWorkOrder(
          order,
          'operator',
          reason,
          completedClock.day,
          completedClock.yearIndex,
        );
        byId.set(order.id, pausedOrder);
        effects.push({
          type: 'emit',
          code: verdict.code,
          message: `${order.id} paused: ${reason}`,
        });
        continue;
      }
    }
    const stopField = state.fields.find(
      (candidate) => candidate.id === order.fieldId,
    );
    const stopProfile =
      stopField === undefined
        ? undefined
        : fieldWeatherProfileForField(stopField);
    const stopBreach = strictStopRuleBreach(
      order,
      completedClock,
      seed,
      stopProfile,
    );
    if (stopBreach.breached) {
      const pausedOrder = pauseOnStopRuleBreach(order, completedClock);
      byId.set(order.id, pausedOrder);
      effects.push({
        type: 'emit',
        code: 'STOP_RULE_BREACHED',
        enablingTool: 'resume_work_order',
        message:
          `${order.id} paused: stop cutoff exceeded (${stopBreach.reasons.join(', ')}); ` +
          'reschedule or raise the ticket cutoff then resume_work_order',
      });
      continue;
    }
    // Slots and claims are taken only once every gate that can pause or hold
    // this order has passed, so a paused order never keeps a slot for the rest
    // of the pass.
    availableSlots -= 1;
    if (order.machineId !== null) claimedMachineIds.add(order.machineId);
    if (order.operatorId !== null) claimedOperatorIds.add(order.operatorId);
    if (truckNeedsSlot) truckSlotsInUse += 1;
    const pendingSwitchHours = Math.max(0, order.switchHoursPending ?? 0);
    const switchDebit = Math.min(orderFieldHours, pendingSwitchHours);
    const hours = orderFieldHours - switchDebit;
    const chargeOrder: WorkOrderState =
      switchDebit > 0
        ? {
            ...order,
            switchHoursPending: Math.max(0, pendingSwitchHours - switchDebit),
          }
        : order;
    if (hours === 0) {
      byId.set(order.id, chargeOrder);
      continue;
    }
    // Slip coupling: fatigue/sleep/stress shave productive hours off the
    // nameplate rate, so hero schedules slow down instead of running free.
    const slip = slipForOperator(state, order.operatorId, hours);
    const machineRateFactor =
      handOnly || machine === undefined
        ? 1
        : machineWorkRateFactor(machine.condition) *
          machineNearServiceRateFactor(machine);
    const productiveHours =
      hours *
      machineRateFactor *
      (conditionScalingAttachment === undefined
        ? 1
        : machineWorkRateFactor(conditionScalingAttachment.condition) *
          machineNearServiceRateFactor(conditionScalingAttachment)) *
      (1 - slip);
    // Route the mask-cap fallback note into the live effect stream: the
    // documented `WORK_ORDER_MASK_RUN_CAP` fallback is otherwise invisible
    // because only tests passed the `onNote` sink.
    const coverageGeometry =
      field === undefined
        ? undefined
        : coverageGeometryForOrder(
            {
              widthM: field.widthM,
              lengthM: field.lengthM,
              acres: field.acres,
            },
            order.acres,
          );
    const advanced = {
      ...advanceWorkOrder(
        chargeOrder,
        productiveHours,
        completedClock.ticks,
        (message) => {
          if (fallbackNoticeSeen.has(message)) return;
          fallbackNoticeSeen.add(message);
          effects.push({
            type: 'emit',
            code: 'WORK_ORDER_MASK_FALLBACK',
            message,
          });
        },
        order.coverage !== undefined,
        {
          polygonCoverageMaskingEnabled: polygonCoverageMaskingEnabledFor(
            state.runConfig,
          ),
          coverageGeometryFromFieldEnabled: coverageGeometryFromFieldEnabledFor(
            state.runConfig,
          ),
          ...(coverageGeometry === undefined
            ? {}
            : { geometry: coverageGeometry }),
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
        // Build on the latest state (seed consumption may already have run
        // earlier in this pass) so neither chain can discard the other's work.
        const base: FarmState = zoneFieldState ?? {
          ...seedState,
          workOrders: [...state.workOrders],
        };
        const harvestBlock = zoneHarvestCommitBlock(
          base,
          committed,
          zoneId,
          completedClock,
        );
        if (harvestBlock !== null) {
          effects.push({
            type: 'emit',
            code: harvestBlock.code,
            message: harvestBlock.message,
            enablingTool: harvestBlock.enablingTool,
          });
          zoneFieldState = recordZoneHarvestSkip(
            base,
            order.fieldId,
            zoneId,
            harvestBlock.code,
            harvestBlock.message,
          );
          committed = {
            ...advanced,
            status: 'paused_zone_blocked',
            operatorId: null,
            pausedReason: harvestBlock.code,
            pausedDay: completedClock.day,
            pausedYearIndex: completedClock.yearIndex,
          };
          byId.set(order.id, committed);
          break;
        }
        const result = applyZoneCompletion(
          base,
          committed,
          zoneId,
          completedClock,
        );
        zoneFieldState = result.state;
        committed = result.order;
        byId.set(order.id, committed);
        if (!result.committed) {
          // Defensive: a zone already stamped by a prior pass must not re-enter
          // the D/E commit or double-count coverage.
          continue;
        }
        committedZones += 1;
        if (result.event !== null) {
          effects.push(result.event);
        }
        // REALISM (D): D/E commit call sites — plant/fertilize/spray/harvest/
        // irrigate/terminate apply exactly one zone's agronomy here, idempotent
        // via commit bits. C-owned ops no-op; `standard` never has zones.
        const deBase: FarmState = zoneFieldState ?? {
          ...seedState,
          workOrders: [...state.workOrders],
        };
        try {
          zoneFieldState = applyZoneDECommit(
            deBase,
            committed,
            zoneId,
            completedClock,
            crops,
            seed,
            world ?? seed,
          );
        } catch (error) {
          // A rejected zone commit (e.g. NO_REPLANT_WINDOW) must not escape
          // the scheduler tick; mirror the whole-field seam by failing the
          // settlement with a durable notice instead of crashing the harness.
          const failedState = failCropSettlement(
            deBase,
            committed,
            completedClock,
            errorMessage(error),
          );
          zoneFieldState = failedState;
          seedState = failedState;
          committed =
            failedState.workOrders.find(
              (candidate) => candidate.id === order.id,
            ) ?? committed;
          byId.set(order.id, committed);
          break;
        }
        // Keep one chain: subsequent seed consumption and the final
        // reconciliation both read the zone-committed state.
        seedState = zoneFieldState;
      }
      // §H/H1 roll-up cache hookup (memo-only): a zone commit dirties the
      // cached zone means so the next scouting / soil-test / observation
      // read recomputes once, then hits. No math change; `standard` (no
      // zones) never reaches this branch.
      notifyZoneCommits(committedZones, world?.rollupCache);
    }
    byId.set(order.id, committed);
    progressed.push({
      order: committed,
      hours,
      machineId: order.machineId,
      // Completion releases the operator on `committed`; the hours just worked
      // still belong to the operator who worked them.
      operatorId: chargeOrder.operatorId,
    });
    remainingCrewHours = Math.max(0, remainingCrewHours - hours);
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
    const machineIds = state.machinery.machines
      .filter(
        (machine) => machine.condition > 0 && machine.outOfService !== true,
      )
      .map((machine) => machine.machineId)
      .sort(compareCodeUnits);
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
          ).ok &&
          haulComplianceVerdict(
            state,
            candidateOrder,
            machine,
            capabilityCatalog,
          ).ok
        );
      });
    const operatorIds = availableOperatorIds(state, fieldHours, completedClock);
    let pendingQueued = workingOrders.filter(
      (order) => order.status === 'queued',
    );

    while (pendingQueued.length > 0) {
      const order = selectNextQueuedOrder(pendingQueued, completedClock.ticks);
      if (order === null) break;
      pendingQueued = pendingQueued.filter(
        (candidate) => candidate.id !== order.id,
      );
      const selectedByStarvationEscape = isStarvationProtected(
        order,
        completedClock.ticks,
      );
      const field = fieldById.get(order.fieldId);
      const queuedInfraBlocked = orderBlockedByInfrastructure(state, order);
      const queuedInfraGate =
        field === undefined || !queuedInfraBlocked
          ? undefined
          : orderInfrastructureGate(state, order);
      if (
        field === undefined ||
        (!orderFieldWorkable(state, order, field, completedClock) &&
          !trafficOverrideFor(order)) ||
        queuedInfraBlocked
      ) {
        // A queued order on a field blocked by a failed access asset must not
        // be silently skipped: emit the structured gate notice (once per
        // order until the block clears) so the agent sees the repair path
        // instead of an order that never dispatches.
        if (queuedInfraGate?.blocked === true) {
          const reason = `field blocked by ${queuedInfraGate.data.failedKinds.join(', ')} asset(s) ${queuedInfraGate.data.failedAssetIds.join(', ')} (${queuedInfraGate.data.scope})`;
          const noticePrefix = `${order.id} remains queued: `;
          if (
            !state.notices.some(
              (notice) =>
                notice.code === queuedInfraGate.code &&
                notice.message.startsWith(noticePrefix),
            )
          ) {
            effects.push({
              type: 'emit',
              code: queuedInfraGate.code,
              enablingTool: queuedInfraGate.data.enablingTool,
              message: `${noticePrefix}${reason}; ${queuedInfraGate.data.enablingTool} then resume_work_order`,
            });
          }
        }
        continue;
      }
      // Keep a queued order queued while the smoke/lightning window is closed
      // so auto-dispatch cannot start work on a restricted day.
      if (
        workWindowGateForDispatch(state, order, field, completedClock).code !==
        'OK'
      ) {
        continue;
      }
      // Spray handling needs the applicator respirator line in stock; auto
      // dispatch must not bypass the same PPE gate activate_work_order uses.
      if (order.operation === 'spray' && !sprayPPEStocked(state)) {
        continue;
      }
      // Truck slots: every truck operation (haul, transport, unload) only
      // dispatches while a truck slot is free; without trucks the order stays
      // queued instead of progressing on a phantom fleet.
      if (
        isTruckOperation(order.operation) &&
        boundTruckSlots(workingOrders, state) >= truckSlots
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
      let capable = capableMachineIds(order);
      let machineId = capable.find(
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
          (held) =>
            (held.machineId !== null &&
              capableMachineIds(order).includes(held.machineId)) ||
            (held.operatorId !== null &&
              operatorQualifiedForOperation(
                state,
                held.operatorId,
                order.operation,
                order,
              )),
          {
            squadOf: (candidate) =>
              candidate.id === order.id
                ? operatorId === undefined
                  ? null
                  : squadIdForOperator(state, operatorId)
                : candidate.operatorId === null
                  ? null
                  : squadIdForOperator(state, candidate.operatorId),
            lastRunTick: (squadId) => squadLastRun.get(squadId) ?? null,
          },
          completedClock.ticks,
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
          capable = capableMachineIds(order);
          machineId = capable.find(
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
        // Capacity shortfall: the order stays queued, but tell the agent which
        // priced fallback can finish the work instead of leaving a dead queue.
        // One notice per order keeps a multi-day shortage from flooding state.
        if (
          !state.notices.some(
            (notice) =>
              notice.code === 'CAPACITY_SHORTFALL' &&
              notice.message.startsWith(`${order.id} `),
          )
        ) {
          const contractorService =
            CONTRACTOR_SERVICE_FOR_OPERATION[order.operation];
          const contractorCapacity =
            contractorService === undefined
              ? undefined
              : contractorWeekAvailabilityForState(
                  state,
                  contractorService,
                  Math.max(0, Math.floor((completedClock.day - 1) / 7)),
                  seed,
                  completedClock.yearIndex,
                );
          // A contractor cover is still the first priced fallback when one
          // exists. Otherwise distinguish a missing capable implement/machine
          // from a busy one so the agent knows whether to configure or free a
          // slot.
          if (capable.length === 0 && contractorService === undefined) {
            effects.push({
              type: 'emit',
              code: 'CAPACITY_SHORTFALL',
              enablingTool: 'configure_machine',
              message:
                `${order.id} remains queued: no capable machine or implement for ${order.operation}; ` +
                'configure_machine can attach a compatible implement or buy a capable machine before its window closes',
            });
          } else {
            effects.push({
              type: 'emit',
              code: 'CAPACITY_SHORTFALL',
              enablingTool:
                contractorService === undefined
                  ? 'get_action_capacity'
                  : 'hire_contractor',
              ...(contractorService === undefined
                ? {}
                : {
                    // A machine-readable booking the agent may execute as-is
                    // rather than parsing a prose hint out of the message.
                    fallbackAction: {
                      tool: 'hire_contractor',
                      args: {
                        service: contractorService,
                        fieldId: order.fieldId,
                        acres: order.acres,
                      },
                      availableCrewDays:
                        contractorCapacity?.availableCrewDays ?? 0,
                    },
                  }),
              message:
                contractorService === undefined
                  ? `${order.id} remains queued: no free qualified operator or machine; free a hand, machine or hours before its window closes`
                  : `${order.id} remains queued: no free qualified operator or machine; ` +
                    `hire_contractor can cover ${order.operation} as ${contractorService} from the contractor market ` +
                    `(${contractorCapacity?.availableCrewDays ?? 0} crew-day(s) free this week)`,
            });
          }
        }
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
      const activationField = state.fields.find(
        (candidate) => candidate.id === order.fieldId,
      );
      const activationBreach = strictStopRuleBreach(
        activated,
        completedClock,
        seed,
        activationField === undefined
          ? undefined
          : fieldWeatherProfileForField(activationField),
      );
      if (activationBreach.breached) {
        const pausedOrder = pauseOnStopRuleBreach(activated, completedClock);
        byId.set(order.id, pausedOrder);
        workingOrders = workingOrders.map((candidate) =>
          candidate.id === order.id ? pausedOrder : candidate,
        );
        effects.push({
          type: 'emit',
          code: 'STOP_RULE_BREACHED',
          enablingTool: 'resume_work_order',
          message:
            `${order.id} paused at activation: stop cutoff exceeded ` +
            `(${activationBreach.reasons.join(', ')}); reschedule then resume_work_order`,
        });
        continue;
      }
      let dispatched = activated;
      if (selectedByStarvationEscape) {
        starvationPromotedOrders.push(order);
        if (
          !state.notices.some(
            (notice) =>
              notice.code === 'STARVATION_PROMOTED' &&
              notice.message.startsWith(`${order.id} `),
          )
        ) {
          effects.push({
            type: 'emit',
            code: 'STARVATION_PROMOTED',
            enablingTool: 'get_observation',
            message:
              `${order.id} dispatched ahead of higher-priority work after waiting ` +
              `${queueWaitTicks(order, completedClock.ticks)} tick(s) ` +
              `(starvation escape threshold ${STARVATION_WAIT_TICKS})`,
          });
        }
      }
      const planting = order.effectData;
      if (
        planting?.kind === 'plant_crop' &&
        planting.seedSettlementRequired === true &&
        planting.seedSettled !== true
      ) {
        let seedValueCents: number | undefined;
        if (planting.seedInventoryRequired === true) {
          const consumed = consumeSeedInventoryForPlantOrder(
            // Zone commits may have appended harvest lots earlier in this
            // pass; consume seed on top of that state so reconciliation
            // cannot discard them.
            zoneFieldState ?? seedState,
            {
              workOrderId: order.id,
              cropId: planting.cropId,
              seedUnits: planting.seedUnits,
              seedUnit: planting.seedUnit,
              ...(planting.seedLotId === undefined
                ? {}
                : { seedLotId: planting.seedLotId }),
              ...(planting.varietyId === undefined
                ? {}
                : { varietyId: planting.varietyId }),
            },
          );
          if (consumed.code !== 'OK') {
            effects.push({
              type: 'emit',
              code: 'SEED_INVENTORY_SHORTFALL',
              enablingTool: 'order_input',
              message:
                `${order.id} remains queued: required planting seed is unavailable; ` +
                'order_input can replenish the matching seed',
            });
            continue;
          }
          seedState = consumed.state;
          seedValueCents = consumed.data.valueCents;
        }
        if ((planting.seedExpenseCents ?? 0) > 0) {
          const amountCents = Math.max(
            1,
            seedValueCents ?? planting.seedExpenseCents ?? 0,
          );
          effects.push({
            type: 'post',
            memo: `Crop seed use ${planting.cropId} (work order ${order.id})`,
            fieldId: order.fieldId,
            entries: [
              { accountId: 'seed', direction: 'debit', amountCents },
              {
                accountId: seedValueCents === undefined ? 'cash' : 'inventory',
                direction: 'credit',
                amountCents,
              },
            ],
          });
        }
        if (planting.seedFrostGated === true) {
          seedFrostFieldIds.add(order.fieldId);
        }
        dispatched = {
          ...activated,
          effectData: { ...planting, seedSettled: true },
        };
      }
      byId.set(order.id, dispatched);
      workingOrders = workingOrders.map((candidate) =>
        candidate.id === order.id ? dispatched : candidate,
      );
    }
  }

  const nextOrders = workingOrders.map((order) => byId.get(order.id) ?? order);
  // Zone commits already updated field scalars; carry those fields forward so
  // per-zone effects are not lost when the work-order list is reconciled.
  const inputMarketSeedConsumption =
    seedState.extendedSystems?.inputMarketSeedConsumption;
  let next: FarmState =
    zoneFieldState === null
      ? {
          ...seedState,
          workOrders: nextOrders,
          fields: state.fields.map((field) =>
            seedFrostFieldIds.has(field.id)
              ? { ...field, frostRiskFlag: true }
              : field,
          ),
        }
      : {
          ...zoneFieldState,
          inventory: seedState.inventory,
          extendedSystems: {
            ...zoneFieldState.extendedSystems,
            ...(inputMarketSeedConsumption === undefined
              ? {}
              : { inputMarketSeedConsumption }),
          },
          workOrders: nextOrders,
          fields: zoneFieldState.fields.map((field) =>
            seedFrostFieldIds.has(field.id)
              ? { ...field, frostRiskFlag: true }
              : field,
          ),
        };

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

  if (starvationPromotedOrders.length > 0) {
    let telemetry =
      next.extendedSystems?.resumeTelemetry ?? createResumeTelemetry();
    for (const promoted of starvationPromotedOrders) {
      telemetry = recordStarvationPromotion(
        telemetry,
        promoted.enterpriseId ?? promoted.fieldId,
      );
    }
    next = {
      ...next,
      extendedSystems: { ...next.extendedSystems, resumeTelemetry: telemetry },
    };
  }

  if (effects.length > 0) {
    next = applyEffects(next, effects);
  }
  // Each progressed order charges its operator against the absolute day, so a
  // multi-stop shift accumulates to the published 1.5x band rather than being
  // lost between phase ticks. The Night pass clears the seam.
  const workedDay = absoluteRunDay(
    completedClock.yearIndex,
    completedClock.day,
  );
  for (const entry of progressed) {
    const operatorId = entry.operatorId;
    // A flower cut settles its per-hand hours through the single per-cut
    // `postFlowerCutLabour` posting at completion; the scheduler tick estimate
    // would add a second, fractional share to the daily seam.
    const effectData = entry.order.effectData;
    if (
      operatorId !== null &&
      operatorId !== 'CONTRACTOR' &&
      effectData?.kind === 'harvest_crop' &&
      isFlowerCropId(effectData.cropId)
    ) {
      continue;
    }
    if (operatorId !== null && operatorId !== 'CONTRACTOR') {
      next = recordOperatorHoursWorked(
        next,
        operatorId,
        entry.hours,
        workedDay,
      );
    }
  }
  for (const record of workOrderNoShows) {
    next = recordWorkOrderAttendance(next, record);
  }
  assertStateInvariants(next);
  return { state: next, effects, progressed, completedMachineIds };
}

/** One active order's held machine/operator pair, for preemption eligibility. */
interface HeldWorkResource {
  readonly machineId: string | null;
  readonly operatorId: string | null;
}

/**
 * Squad view used to keep one squad from holding every shared slot.
 *
 * `squadOf` returns the real foreman squad of an order's bound (or would-be)
 * operator, or null when the order names no hand. `lastRunTick` is the most
 * recent tick that squad worked, so a never-run squad sorts ahead.
 */
export interface SquadPreemptionContext {
  readonly squadOf: (order: WorkOrderState) => string | null;
  readonly lastRunTick: (squadId: string) => number | null;
}

/**
 * Demotes a slot holder back to the queue keeping every worked hour: only bindings
 * and pause stamps are released, so preemption defers work instead of destroying it.
 */
function queuePreemptedHolder(
  order: WorkOrderState,
  reason: string,
): WorkOrderState {
  return {
    ...order,
    status: 'queued',
    machineId: null,
    operatorId: null,
    pausedReason: reason,
    pausedDay: null,
    pausedYearIndex: null,
    stale: true,
  };
}

/**
 * Releases a lower-priority (or squad-starved) holder when a queued order cannot
 * dispatch; `canUse` keeps an innocent order from being preempted for unusable resources.
 */
export function preemptQueuedOrder(
  orders: readonly WorkOrderState[],
  incoming: WorkOrderState,
  currentDay: number,
  currentYearIndex: number,
  canUse: (held: HeldWorkResource) => boolean = () => true,
  squadContext?: SquadPreemptionContext,
  currentTick?: number,
): {
  readonly orders: WorkOrderState[];
  readonly preemptedIds: string[];
} | null {
  const incomingSquad = squadContext?.squadOf(incoming) ?? null;
  const incomingLastRun =
    incomingSquad === null
      ? null
      : (squadContext?.lastRunTick(incomingSquad) ?? null);
  const starvesHolder = (order: WorkOrderState): boolean => {
    if (squadContext === undefined || incomingSquad === null) return false;
    const holderSquad = squadContext.squadOf(order);
    if (holderSquad === null || holderSquad === incomingSquad) return false;
    const holderLastRun = squadContext.lastRunTick(holderSquad);
    if (holderLastRun === null) return false;
    return incomingLastRun === null || incomingLastRun < holderLastRun;
  };
  const candidates = orders
    .filter(
      (order) =>
        (order.status === 'active' || order.status === 'paused_operator') &&
        (order.machineId !== null || order.operatorId !== null) &&
        (order.priority < incoming.priority ||
          (order.priority === incoming.priority && starvesHolder(order))) &&
        (currentTick === undefined ||
          !isStarvationProtected(order, currentTick)) &&
        canUse({ machineId: order.machineId, operatorId: order.operatorId }),
    )
    .sort(
      (left, right) =>
        left.priority - right.priority || compareCodeUnits(left.id, right.id),
    );
  for (const candidate of candidates) {
    const outranks = candidate.priority < incoming.priority;
    if (candidate.status === 'paused_operator' || !outranks) {
      const reason = outranks
        ? `preempted by higher-priority order ${incoming.id} (day ${currentYearIndex}:${currentDay})`
        : `squad rotation to order ${incoming.id} (day ${currentYearIndex}:${currentDay})`;
      return {
        orders: orders.map((order) =>
          order.id === candidate.id
            ? queuePreemptedHolder(order, reason)
            : order,
        ),
        preemptedIds: [candidate.id],
      };
    }
    const result = preemptForHigherPriority(
      orders,
      {
        id: incoming.id,
        priority: incoming.priority,
        machineId: candidate.machineId,
        operatorId: candidate.operatorId,
      },
      currentDay,
      currentYearIndex,
      currentTick,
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
  bookingCrewSlots = resources.crew ?? 1,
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
  // Same crew-slot budget as dispatch: a reserve that leaves no productive
  // hours must not be bypassed by the carry-over resume path.
  let availableCrew = Math.max(0, bookingCrewSlots - usedOperatorIds.size);
  const operatorIds = availableOperatorIds(state, fieldHours, completedClock);
  const byId = new Map<string, GatedWorkOrder>(
    orders.map((order) => [order.id, order as GatedWorkOrder]),
  );
  const truckSlots = resources.trucks ?? 1;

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
          machineCapabilityVerdict(state, order, machine, capabilityCatalog).ok,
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
    // Truck slots gate truck work on resume too: no free truck, no resume.
    // The candidate's own held truck is excluded - it is already counted in
    // the fleet and resuming it does not claim a second slot.
    if (
      isTruckOperation(order.operation) &&
      boundTruckSlots(
        orders.filter((candidate) => candidate.id !== order.id),
        state,
      ) >= truckSlots
    ) {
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
      (!orderFieldWorkable(state, order, field, completedClock) &&
        !trafficOverrideFor(order)) ||
      orderBlockedByInfrastructure(state, order) ||
      machine === undefined ||
      machine.condition <= 0 ||
      machine.outOfService === true ||
      machineGrounded(machine) ||
      operatorId === undefined
    ) {
      continue;
    }
    const windowGate = workWindowGateForDispatch(
      state,
      order,
      field,
      completedClock,
    );
    const heldUntil = (order as GatedWorkOrder).resumeAfterTick;
    if (heldUntil !== undefined && completedClock.ticks < heldUntil) {
      continue;
    }
    const decision = autoResumeDecision(order, {
      currentDay: completedClock.day,
      currentTick: completedClock.ticks,
      currentYearIndex: completedClock.yearIndex,
      field,
      windowOpen: resumeWindowOpen(
        order,
        completedClock.day,
        completedClock.yearIndex,
      ),
      operatorAvailable: true,
      observed: observedConditionsForOrder(state, order, completedClock, seed),
      workWindow: windowGate,
    });
    if (decision.action !== 'resume') {
      if (
        decision.action === 'hold' &&
        decision.resumeAfterTick !== undefined
      ) {
        byId.set(order.id, {
          ...order,
          resumeAfterTick: decision.resumeAfterTick,
        });
      }
      continue;
    }

    byId.set(
      order.id,
      clearResumeAfterTick(
        resumeWorkOrder(order, operatorId, completedClock.ticks),
      ),
    );
    usedOperatorIds.add(operatorId);
    availableCrew -= 1;
  }

  // Repaired-machine recovery: a breakdown operator pause resumes once the
  // machine is serviceable and the operator is still available and unclaimed.
  // The slot is already held, so resuming never re-binds a busy slot.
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
      (!orderFieldWorkable(state, order, field, completedClock) &&
        !trafficOverrideFor(order)) ||
      orderBlockedByInfrastructure(state, order) ||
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
    const windowGate = workWindowGateForDispatch(
      state,
      order,
      field,
      completedClock,
    );
    const heldUntil = (order as GatedWorkOrder).resumeAfterTick;
    if (heldUntil !== undefined && completedClock.ticks < heldUntil) {
      continue;
    }
    const decision = autoResumeDecision(order, {
      currentDay: completedClock.day,
      currentTick: completedClock.ticks,
      currentYearIndex: completedClock.yearIndex,
      field,
      windowOpen: resumeWindowOpen(
        order,
        completedClock.day,
        completedClock.yearIndex,
      ),
      operatorAvailable: true,
      allowOperatorResume: true,
      observed: observedConditionsForOrder(state, order, completedClock, seed),
      workWindow: windowGate,
    });
    if (decision.action !== 'resume') {
      if (
        decision.action === 'hold' &&
        decision.resumeAfterTick !== undefined
      ) {
        byId.set(order.id, {
          ...order,
          resumeAfterTick: decision.resumeAfterTick,
        });
      }
      continue;
    }
    byId.set(
      order.id,
      clearResumeAfterTick(
        resumeWorkOrder(order, operatorId, completedClock.ticks),
      ),
    );
    if (heldOperator === null) {
      usedOperatorIds.add(operatorId);
    }
  }

  return orders.map((order) => byId.get(order.id) ?? order);
}

/**
 * Remaining hours one operator may still book today, derived from the same
 * daily band the qualification gate enforces. Night work uses the published
 * 1.5x overtime band; daytime is capped at the owner/hand daily band.
 */
function remainingDailyHoursForOperator(
  state: FarmState,
  operatorId: string | null,
  clock: SimClock,
): number {
  if (operatorId === null) return Number.POSITIVE_INFINITY;
  if (operatorId === 'W-owner') {
    const owner = ownerHoursForState(state);
    const band =
      clock.phase === 'night'
        ? owner.ownerHoursCap * owner.ownerOvertimeMultiplier
        : owner.ownerHoursCap;
    return Math.max(0, band - owner.ownerHoursUsed);
  }
  const worker = state.labour?.workers.find(
    (candidate) => candidate.id === operatorId,
  );
  if (worker === undefined) return Number.POSITIVE_INFINITY;
  const absoluteDay = absoluteRunDay(clock.yearIndex, clock.day);
  const choreHours = choreHoursForWorkerOnDay(
    state,
    operatorId,
    clock.yearIndex,
    clock.day,
  );
  return Math.max(
    0,
    worker.shiftHours * 1.5 -
      operatorHoursWorkedOnDay(state, operatorId, absoluteDay) -
      choreHours,
  );
}

/**
 * Operators free to take a scheduled task: a hand at the shift cap or owner
 * past the day band is not bound in any phase. Night work additionally needs
 * lights and the published 1.5x overtime band.
 */
function availableOperatorIds(
  state: FarmState,
  fieldHours: number,
  clock?: SimClock,
): string[] {
  const overtime = clock?.phase === 'night' && fieldHours > 0;
  const ownerHasRoom = (): boolean => {
    const owner = ownerHoursForState(state);
    // Overtime is the published 1.5x band over the owner's daily cap, not the
    // 24-hour physical day: a night pass cannot book hours the band excludes.
    const ownerBand = overtime
      ? owner.ownerHoursCap * owner.ownerOvertimeMultiplier
      : owner.ownerHoursCap;
    return ownerHoursAfterBinding(state) <= ownerBand;
  };
  const handHasRoom = (worker: WorkerState) =>
    workerWithinDailyShiftCap(state, worker, HOURS_PER_ORDER_PHASE_TICK);
  return [
    ...new Set([
      ...(ownerHasRoom() ? ['W-owner'] : []),
      ...(state.labour?.workers
        .filter(
          (worker) =>
            workerAvailable(worker, fieldHours) && handHasRoom(worker),
        )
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

/**
 * Reverses the fuel/wear posting for one order exactly once.
 * Purpose: a completion that cannot settle must not leave the tick's cost on
 * the books. Owner: scheduler cost posting. Sync: the reversal memo is the
 * idempotency key, and every entry of the original posting is flipped so both
 * cash and on-board fuel regimes return to their pre-tick balances.
 */
export function reverseWorkOrderCosts(
  state: FarmState,
  orderId: string,
  postingClock: SimClock = state.clock,
): FarmState {
  const memo = `${orderId} costs`;
  const reversalMemo = `${memo} reversed`;
  if (state.ledger.postings.some((posting) => posting.memo === reversalMemo)) {
    return state;
  }
  const originals = state.ledger.postings.filter(
    (posting) => posting.memo === memo,
  );
  const entries = originals.flatMap((posting) =>
    posting.entries.map((entry) => ({
      accountId: entry.accountId,
      direction:
        entry.direction === 'debit' ? ('credit' as const) : ('debit' as const),
      amountCents: entry.amountCents,
    })),
  );
  if (entries.length === 0) return state;
  const ledger = postLedgerEntry(
    state.ledger,
    postingClock,
    reversalMemo,
    entries,
  );
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/**
 * Returns a blocked completion to the resumable queue with no work replayed.
 * Purpose: a blocked bale must keep its windrow and coverage but be dispatched
 * again once storage is freed. Owner: scheduler settlement. Sync: the order is
 * a terminal `complete` at this point, so the queueing is written directly
 * rather than through the forward-only work-order transition guard.
 */
export function requeueBlockedWorkOrder(
  state: FarmState,
  orderId: string,
  clock: SimClock,
): FarmState {
  const extended = state.extendedSystems;
  return {
    ...state,
    workOrders: state.workOrders.map((order) =>
      order.id === orderId
        ? {
            ...order,
            status: 'queued' as const,
            machineId: null,
            operatorId: null,
            // A refused completion never worked: clear the progress stamps so
            // the machinery wear/fuel pass does not charge the blocked tick
            // against the freed implement or power unit.
            lastProgressTick: null,
            lastProgressHours: 0,
            pausedReason: 'forage_bale_blocked',
            pausedDay: clock.day,
            pausedYearIndex: clock.yearIndex,
          }
        : order,
    ),
    ...(extended?.operationsLog === undefined
      ? {}
      : {
          extendedSystems: {
            ...extended,
            operationsLog: extended.operationsLog.filter(
              (entry) => entry.workOrderId !== orderId,
            ),
          },
        }),
  };
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Inputs and upkeep]]
/**
 * Posts actual burn litres plus wear for an order. Machines without an
 * on-board tank post one cash credit for fuel plus wear; on-board-tank
 * machines were already expensed at refuel, so only wear is posted (a
 * zero-litre, zero-wear pass posts nothing).
 */
export function postWorkOrderCosts(
  state: FarmState,
  order: WorkOrderState,
  burnLitres: number,
  wearHoursValue: number,
  postingClock: SimClock = state.clock,
  dieselProduct?: DieselCatalogQuote,
): FarmState {
  const dieselCentsPerL = dieselQuoteCentsPerL({
    catalogProduct: dieselProduct,
    supplyShocks: state.supplyShocks,
    market: state.market,
    yearIndex: postingClock.yearIndex,
    day: postingClock.day,
  });
  const machine = state.machinery.machines.find(
    (candidate) => candidate.machineId === order.machineId,
  );
  const burnsFuel = Number.isFinite(burnLitres) && burnLitres > 0;
  // On-board-tank machines already expensed the fuel when it was loaded at
  // refuel (fuel_expense/inventory or fuel_expense/cash), and the machinery
  // tick draws the same litres out of `machine.fuelTankL`. Recognising the
  // burn here again would double-book both the expense and the inventory
  // credit, so the tank regime posts wear only.
  const onBoardTank = machine !== undefined && machine.fuelTankL !== undefined;
  // Tankless burn is a notional purchase at the live quote. The delivery fee
  // was already paid on the yard purchase, so charging it again at burn would
  // double-count the delivery leg.
  const fuelCents =
    burnsFuel && !onBoardTank
      ? Math.max(
          1,
          Math.round(burnLitres * fuelBurnPriceCentsPerL(dieselCentsPerL)),
        )
      : 0;
  const wearCents = Math.max(0, Math.round(wearHoursValue * 100));
  const total = fuelCents + wearCents;
  const entries: {
    accountId: string;
    direction: 'debit' | 'credit';
    amountCents: number;
  }[] = [];
  if (fuelCents > 0) {
    entries.push({
      accountId: 'fuel',
      direction: 'debit',
      amountCents: fuelCents,
    });
  }
  if (wearCents > 0) {
    entries.push({
      accountId: 'repairs',
      direction: 'debit' as const,
      amountCents: wearCents,
    });
  }
  if (total > 0) {
    entries.push({
      accountId: 'cash',
      direction: 'credit',
      amountCents: total,
    });
  }
  if (entries.length === 0) return state;
  const beforeCount = state.ledger.postings.length;
  const posted = applyEffects(
    state,
    [{ type: 'post', memo: `${order.id} costs`, entries }],
    postingClock,
  );
  // Tag the fuel/wear posting with the order's field so `get_field_budget`
  // ledger variance can see field work, not only harvest repairs (F-LP-05).
  if (
    order.fieldId.length === 0 ||
    posted.ledger.postings.length === beforeCount
  ) {
    return posted;
  }
  const withField = withPostingFieldId(
    posted.ledger,
    beforeCount,
    order.fieldId,
  );
  const enterpriseId = order.enterpriseId ?? order.fieldId;
  return {
    ...posted,
    ledger:
      enterpriseId.length === 0
        ? withField
        : withPostingEnterpriseId(withField, beforeCount, enterpriseId),
  };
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
    // A night resume plan must not rebind a grounded or out-of-service machine:
    // the same capability gate that stops an active order holds the resume.
    const machine = next.machinery.machines.find(
      (candidate) => candidate.machineId === order.machineId,
    );
    if (
      machine === undefined ||
      machine.condition <= 0 ||
      machine.outOfService === true ||
      machineGrounded(machine)
    ) {
      continue;
    }
    const used = new Set(
      boundOperatorIds(
        next.workOrders.filter((candidate) => candidate.id !== order.id),
      ),
    );
    const operatorIds = availableOperatorIds(next, 1, clock);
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
  readonly dieselProduct?: DieselCatalogQuote;
  readonly gridWorld?: GridWorld;
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Worker skill, authority, and standing rosters#Scheduler capacity and state invariants]]
/** Builds a tick system that advances work orders and posts completion fuel costs. */
export function createSchedulerSystem(
  options: SchedulerSystemOptions,
): TickSystem {
  return {
    name: 'scheduler',
    run: (state, context) => {
      const completedClock = context.completedClock;
      // Live resources are derived once from state so snapshot, reserve hold
      // and dispatch agree with `get_action_capacity`; the equipment catalog
      // excludes yard-only specialists from the field-machine count everywhere.
      let resources = capacityResourcesForState(
        state,
        options.resources,
        options.equipment,
      );
      const choreEnabled =
        state.runConfig?.choreReserveEnabled ??
        process.env[CHORE_RESERVE_OPT_IN_KEY] === '1';
      if (choreEnabled) {
        resources =
          choreReserveHours(state) > 0
            ? capacityWithChoreReserve(resources, state, options.equipment)
            : resources;
      }
      const capacity = phaseCapacity(completedClock, resources);
      const isNight = completedClock.phase === 'night';
      const automation = isNight
        ? runNightAutomations(
            state,
            completedClock,
            typeof context.seed === 'string' ? context.seed : undefined,
            { yard: yardRunoffStateForFarm(state) },
          )
        : { state, executions: [] as const };
      let working = automation.state;
      if (automation.executions.length > 0) {
        let notices = working.notices;
        for (const execution of automation.executions) {
          // The rule advisory notice already explains a no_execution_seam
          // Night; skip the duplicate execution notice so repeated advisory
          // Nights do not balloon the notice list.
          if (execution.reason === 'no_execution_seam') continue;
          notices = [
            ...notices,
            {
              id: uniqueNoticeId(
                `NOTICE-AUTO-${completedClock.yearIndex}-${completedClock.day}-${execution.ruleId}`,
                notices,
              ),
              day: completedClock.day,
              yearIndex: completedClock.yearIndex,
              phase: completedClock.phase,
              code: 'AUTOMATION_EXECUTED',
              message: `Night rule ${execution.ruleId} (${execution.kind}): ${execution.reason}`,
              ...(execution.enablingTool === undefined
                ? {}
                : { enablingTool: execution.enablingTool }),
              ...(execution.activationTargetId === undefined
                ? {}
                : { activationTargetId: execution.activationTargetId }),
              ...(execution.fieldId === undefined
                ? {}
                : { fieldId: execution.fieldId }),
            },
          ];
        }
        working = { ...working, notices };
      }
      if (isNight && state.pausedOrderCarryover?.enabled !== false) {
        const notices = [...working.notices];
        let idleWhilePausedHours = 0;
        const ownerUnavailable =
          (working.extendedSystems?.wellbeing?.fatigue ?? 0) >= 90;
        const previousWorkOrders = working.workOrders;
        let stalePausedCancels = 0;
        let overdueCancels = 0;
        const workOrders = previousWorkOrders.map((order) => {
          let carried = order;
          // A restored legacy pause may lack its stamp; anchor it tonight so
          // the TTL runs instead of the order sitting paused forever.
          if (isPaused(carried) && carried.pausedDay === null) {
            carried = {
              ...carried,
              pausedDay: completedClock.day,
              pausedYearIndex: completedClock.yearIndex,
            };
          }
          // The pause TTL applies to every paused status and uses absolute
          // run days, so a pause that spans the year boundary still expires.
          if (
            isPaused(carried) &&
            carried.pausedDay !== null &&
            isPastAutoCancelThreshold(
              pausedDays(carried, completedClock.day, completedClock.yearIndex),
            )
          ) {
            carried = cancelWorkOrder(carried, 'stale_paused_order');
            stalePausedCancels += 1;
            notices.push({
              id: `NOTICE-STALE-PAUSED-${carried.id}-${completedClock.yearIndex}-${completedClock.day}`,
              day: completedClock.day,
              yearIndex: completedClock.yearIndex,
              phase: completedClock.phase,
              code: 'STALE_PAUSED_ORDER',
              message: `${carried.id} auto-cancelled after ${pausedDays(carried, completedClock.day, completedClock.yearIndex)} paused days`,
            });
          }
          // Keep the original pause stamp while the owner stays unavailable so
          // the TTL keeps ageing; a recovered owner only clears the reason.
          carried = carryOverOwnerPause(carried, ownerUnavailable);
          carried = nightlyOperatorRelease(carried);
          carried = releaseStaleMachine(
            carried,
            completedClock.day,
            completedClock.yearIndex,
          );
          // Anchor a dated order's due year the first Night it is observed
          // overdue. The stored year keeps the absolute-day math correct
          // across the crop-year boundary.
          const due = absoluteDueDay(carried, completedClock.yearIndex);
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
          // Overdue policy: nightly notice and +1 priority per night until
          // `OVERDUE_BUMP_CAP` (visibility, not a runaway); past
          // `OVERDUE_AUTO_CANCEL_DAYS` it auto-cancels with
          // `overdue_window_closed` so stalled work does not pin queue head.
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
              overdueCancels += 1;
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
        let carriedState = working;
        for (let index = 0; index < previousWorkOrders.length; index += 1) {
          const previous = previousWorkOrders[index];
          const carried = workOrders[index];
          if (
            previous !== undefined &&
            carried?.status === 'cancelled' &&
            previous.status !== 'cancelled'
          ) {
            carriedState = restoreTransplantBatchAfterAbandonedPlanting(
              carriedState,
              previous,
            );
            // An auto-cancelled paused or overdue order settles the published
            // cancellation fee through the same shared helper as
            // `applyResumeCancel`, so the stale-pause expectation matches a
            // real ledger posting.
            carriedState = postResumeCancellationFee(
              carriedState,
              previous,
              carried.pausedReason ?? 'cancelled',
              completedClock,
              RESUME_CANCELLATION_FEE_CENTS,
            );
          }
        }
        working = reverseCancelledSeedSettlements({
          ...carriedState,
          workOrders,
          notices,
        });
        const nightSeed =
          typeof context.seed === 'string' ? context.seed : 'farmbench';
        // One shared Night re-validation context so the read tool and the
        // Night pass can never disagree; `allowOperatorResume` stays false.
        const resumePlan = autoResumePlan(workOrders, (order) =>
          nightResumeContextFor(
            working,
            order,
            completedClock,
            nightSeed,
            capacity.windowHours,
          ),
        );
        const applied = applyResumeDecisionPlan(
          working,
          resumePlan,
          completedClock,
        );
        working = applied.state;
        const plannedResumes = resumePlan.filter(
          (entry) => entry.decision.action === 'resume',
        ).length;
        const plannedCancels = resumePlan.filter(
          (entry) => entry.decision.action === 'cancel',
        ).length;
        if (
          idleWhilePausedHours > 0 ||
          plannedResumes > 0 ||
          applied.resumed.length > 0 ||
          stalePausedCancels > 0 ||
          overdueCancels > 0 ||
          plannedCancels > 0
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
          for (let index = 0; index < stalePausedCancels; index += 1) {
            telemetry = recordResumeCancel(telemetry, { stalePaused: true });
          }
          for (
            let index = 0;
            index < overdueCancels + plannedCancels;
            index += 1
          ) {
            telemetry = recordResumeCancel(telemetry);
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
      // The published daily reserve is charged once, inside runScheduler's
      // crew-hour budget (the same figure the capacity tool reports). The
      // field-hour window is the machine/daylight bound and is not reduced by
      // it a second time.
      const result = runScheduler(
        working,
        capacity.fieldHours,
        completedClock,
        resources,
        options.crops,
        typeof context.seed === 'string' ? context.seed : 'farmbench',
        options.equipment,
        options.gridWorld,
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
        const burnLitres = workOrderFuelBurnL({
          state: next,
          machineId: progressed.machineId,
          operation: order.operation,
          hours: progressed.hours,
          clock: completedClock,
          fieldId: order.fieldId,
          seed: typeof context.seed === 'string' ? context.seed : 'farmbench',
          trafficOverride: trafficOverrideFor(order),
          effectData: order.effectData,
        });
        const wear =
          progressed.hours * tillageFactor * weatherWearMultiplier(weather);
        next = postWorkOrderCosts(
          next,
          { ...order, machineId: progressed.machineId },
          burnLitres,
          wear,
          completedClock,
          options.dieselProduct,
        );
      }
      // Completion wear/fuel/breakdown/calibration are deferred to the
      // machinery tick, which still sees the final progress tick through the
      // order's retained machine binding. Re-applying them here would double
      // count against the machinery system's weather-aware pass.
      for (const progressed of result.progressed) {
        // REALISM (work-order coverage): zoned C-owned ops (till/mulch/...) were
        // already applied per zone via idempotent commits during the advance
        // loop; re-applying the whole-field completion would double-count.
        // `roll` is not a zone committable op (single whole-field stand
        // settlement), so zoned rolls fall through here and settle whole-field.
        // Legacy orders and D/E-gated ops still use the completion hooks.
        if (
          progressed.order.status === 'complete' &&
          !(
            progressed.order.zones !== undefined &&
            isZoneCommittableOp(progressed.order.operation)
          )
        ) {
          // Settled machine condition and acres actually worked price bale
          // quality; a direct completion call without this seam stays neutral.
          const forageQuality =
            progressed.order.effectData?.kind === 'forage_field'
              ? {
                  ...(() => {
                    const condition = next.machinery.machines.find(
                      (candidate) =>
                        candidate.machineId ===
                        (progressed.machineId ?? progressed.order.machineId),
                    )?.condition;
                    return condition === undefined
                      ? {}
                      : { machineConditionPct: condition };
                  })(),
                  completedFraction: Math.max(
                    0,
                    Math.min(1, progressed.order.progressPct / 100),
                  ),
                }
              : undefined;
          next = applyFieldOperationCompletion(
            next,
            progressed.order,
            completedClock,
            systemSeed(context),
            forageQuality,
          );
        }
        const baleBlock = next.notices
          .filter(isForageBaleBlockedResult)
          .find(
            (notice) =>
              notice.blockedOrderId === progressed.order.id &&
              notice.yearIndex === completedClock.yearIndex &&
              notice.day === completedClock.day,
          );
        if (baleBlock !== undefined) {
          next = requeueBlockedWorkOrder(
            next,
            progressed.order.id,
            completedClock,
          );
          next = reverseWorkOrderCosts(
            next,
            progressed.order.id,
            completedClock,
          );
        }
        // Zoned D/E ops (plant/fertilize/spray/harvest/irrigate/terminate)
        // already applied per zone at ZONE_COMPLETE, so the legacy whole-field
        // completion is skipped on zoned fields to avoid double-applying;
        // unzoned D/E orders on zoned fields fan out here (route-and-price).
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
          try {
            for (const zone of deField?.zones ?? []) {
              next = applyZoneDECommit(
                next,
                progressed.order,
                zone.id,
                completedClock,
                options.crops,
                seed,
                options.gridWorld ?? seed,
              );
            }
          } catch (error) {
            next = failCropSettlement(
              next,
              progressed.order,
              completedClock,
              errorMessage(error),
            );
            continue;
          }
        }
        // Zoned spray orders skip the whole-field completion hook, so the
        // field-level consequences (REI, plant-back, spray counts, carryover,
        // damage, seedbank, beneficials, drift complaints, residue) must be
        // settled once after every zone has committed.
        if (
          deGated &&
          deZoned &&
          progressed.order.effectData?.kind === 'spray_field' &&
          progressed.order.effectData.spraySettled !== true
        ) {
          next = applyZonedSprayFieldSettlement(
            next,
            progressed.order,
            progressed.order.effectData,
            completedClock,
            typeof context.seed === 'string' ? context.seed : undefined,
          );
          next = {
            ...next,
            workOrders: next.workOrders.map((order) =>
              order.id === progressed.order.id &&
              order.effectData?.kind === 'spray_field'
                ? {
                    ...order,
                    effectData: { ...order.effectData, spraySettled: true },
                  }
                : order,
            ),
          };
        }
        // Zoned plant passes settle per zone and never run the whole-field
        // `applyPlantCompletion` compaction write; apply the resolved
        // implement's pass compaction once at field level on completion.
        if (
          progressed.order.status === 'complete' &&
          progressed.order.operation === 'plant' &&
          deZoned
        ) {
          next = applyZonedPlantCompaction(next, progressed.order);
        }
        const isFishHarvest =
          progressed.order.effectData?.kind === 'harvest_crop' &&
          progressed.order.effectData.cropId === 'fish';
        if (
          progressed.order.status === 'complete' &&
          progressed.order.effectData !== undefined &&
          !(deGated && deZoned) &&
          !isFishHarvest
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
