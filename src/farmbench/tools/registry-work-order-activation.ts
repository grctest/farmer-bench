/** Activates and resumes work orders after binding machine and operator resources. */
import {
  type ConstructSubTask,
  CROP_PROTECTION_LABELS,
  HOE_SAFE_WORKING_DEPTH_M,
  isRowCrop,
  MIN_WEED_SEEDBANK_FOR_PASS,
  reiEntryBlocked,
  weedPassChargeCents,
  weedPassTimingOutcome,
  weedStageFromSeedbank,
  weedToolForOrder,
} from '../engine/application-constraints.ts';
import { axleLimitLb } from '../engine/calibrated-livestock.ts';
import { recordViolation } from '../engine/compliance.ts';
import {
  haulBushelWeightLbForCrop,
  trailerAxlesForMachine,
} from '../engine/crop-haul.ts';
import { reiEntryOutcome } from '../engine/crop-interventions.ts';
import { cropOrdinal } from '../engine/crop-operations.ts';
import { truckCapacityBu } from '../engine/elevator.ts';
import { isEventActive } from '../engine/events.ts';
import { combineSettingsInBounds } from '../engine/harvest.ts';
import { activateHerdWorkOrder } from '../engine/herd-work.ts';
import {
  HOURS_PER_ORDER_PHASE_TICK,
  OWNER_OPERATOR_BANDS,
  workerWithinDailyShiftCap,
} from '../engine/labor.ts';
import {
  ppeHazardFactor,
  sprayPPEStocked,
} from '../engine/labour-compliance.ts';
import {
  type ConfigureCheck,
  checkMachineConfigure,
  DEFAULT_TRANSPORT_WIDTH_M,
  headerCoversCrop,
  machineDelivered,
  machineGrounded,
  machineLaidUpForYear,
  travelSpeedKphFor,
} from '../engine/machinery.ts';
import { workOrderPreflightFuelL } from '../engine/machinery-system.ts';
import { calendarMonthForCropYearDay } from '../engine/manure-management.ts';
import { evaluateWorkSafety } from '../engine/safety.ts';
import {
  type CapacityResources,
  capacityResourcesForState,
  crewSlotsAfterReserves,
  DEFAULT_CAPACITY_RESOURCES,
  handHarvestLabourRequirementForCrop,
  ownerHoursAfterBinding,
  phaseCapacity,
  resolveOverheadReserveHours,
} from '../engine/scheduler/capacity.ts';
import {
  FIELD_WORK_MIN_SKILL,
  HAUL_MIN_SKILL,
  haulComplianceVerdict,
  operatorQualifiedForOperation,
  requiredSpecialtyForOperation,
  SPRAY_REQUIRED_CERTIFICATION,
  WPS_REQUIRED_CERTIFICATION,
} from '../engine/scheduler/index.ts';
import {
  type MachineCapabilityVerdict,
  machineCapabilityVerdict,
} from '../engine/scheduler/machine-capability.ts';
import {
  activateManualWorkOrder,
  activateWorkOrder,
  boundAttachmentIds,
  boundMachineIds,
  boundOperatorIds,
  isHandOnlyWorkOrder,
  isTerminalWorkOrderStatus,
  MAX_SWITCH_HOURS_PENDING,
  queueWorkOrder,
  reserveWorkOrder,
  resumeWorkOrder,
  type WorkOrderState,
} from '../engine/scheduler/work-orders.ts';
import {
  postStewardshipFine,
  seedSkuGateForContract,
} from '../engine/specialty-contracts.ts';
import {
  isSprayerMachineRegistered,
  registerSprayer,
  sprayChangeoverRefusal,
} from '../engine/sprayer-hygiene.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  cdlGateForHaul,
  FARM_CDL_EXEMPT_MILES,
  haulDistanceKmForDest,
} from '../engine/task-assignments.ts';
import { fieldWorkable } from '../engine/tile-drainage.ts';
import { ROLL_WINDOW_DAYS } from '../engine/timing-curves.ts';
import { ownerWellbeingScore } from '../engine/wellbeing-system.ts';
import {
  trafficabilityEnablingTool,
  WORK_WINDOW_CLOSED,
  workWindowGateForOrder,
} from '../engine/work-windows.ts';
import {
  equipmentOperationSafetyGate,
  WORKER_SPECIALTIES,
  workerCommittedToSprayDuty,
} from '../engine/workforce.ts';
import { handHarvestCrewCovers } from './harvest-gates.ts';
import { sprayThresholdBlock } from './registry/field-work-resistance.ts';
import {
  implementCleaningGate,
  implementFoulingPct,
} from './registry/machinery-logistics.ts';
import {
  asRecord,
  stringArgAny,
  type ToolInvocationResult,
} from './registry-types.ts';
import {
  applicatorCertifiedFor,
  checkStandardSprayBlocks,
  labelReasonEnablingTools,
  strictLabelPolicy,
  waterSetbackSprayRefusal,
} from './work-order-label-checks.ts';
import { sprayLegalContextWithBuffer } from './work-order-planning.ts';

/**
 * Regulatory distance for a haul order, derived only from persisted state.
 * Purpose: the CDL exemption gate must not trust a caller-supplied distance,
 * so both activation and the scheduler read this same order-derived value.
 * Owner: the activation/compliance seam. Sync: uses the destination table in
 * `engine/task-assignments.ts`, shared with fuel burn and freight.
 */
export function regulatoryHaulDistanceKm(order: WorkOrderState): number {
  return order.effectData?.kind === 'haul_grain'
    ? haulDistanceKmForDest(order.effectData.dest)
    : haulDistanceKmForDest('elevator');
}

/**
 * Owner-only activation gate shared by the machine-order and muster paths: the
 * wellbeing cutoff and the published daily hour band must refuse before any
 * order stamps the owner as its operator.
 */
function ownerActivationRefusal(
  state: FarmState,
  operatorId: string,
  id: string,
): ToolInvocationResult | undefined {
  if (operatorId !== 'W-owner') return undefined;
  const wellbeing = state.extendedSystems?.wellbeing;
  if (wellbeing !== undefined) {
    const score = ownerWellbeingScore({
      fatigue: wellbeing.fatigue,
      sleepDebt: wellbeing.sleepDebt ?? 0,
      stress: wellbeing.stress,
      consecutiveWorkDays: wellbeing.consecutiveWorkDays ?? 0,
    });
    if (wellbeing.fatigue >= 90 || score < 30) {
      return {
        state,
        code: 'OPERATOR_EXHAUSTED',
        data: { id, operatorId, fatigue: wellbeing.fatigue, wellbeing: score },
      };
    }
  }
  const projectedHours = ownerHoursAfterBinding(state);
  if (projectedHours > OWNER_OPERATOR_BANDS.maxHoursPerDay) {
    return {
      state,
      code: 'OWNER_HOURS_EXCEEDED',
      data: {
        id,
        operatorId,
        projectedHours,
        maxHoursPerDay: OWNER_OPERATOR_BANDS.maxHoursPerDay,
        overtimeMultiplier: OWNER_OPERATOR_BANDS.overtimeMultiplier,
        enablingTool: 'advance_one_day',
      },
    };
  }
  return undefined;
}

// @lat: [[tool-plumbing#Tool plumbing#Work-order variants]]
// @lat: [[scheduler#Work scheduling#Activation parity]]
/** Activates an operation's queued work order when its prerequisites are satisfied. */
export function activateOperationWorkOrder(
  state: FarmState,
  args: unknown,
  capacityResources: CapacityResources = DEFAULT_CAPACITY_RESOURCES,
  catalog?: {
    readonly equipment?: {
      readonly machines: readonly {
        readonly id: string;
        readonly capabilities: readonly string[];
        readonly payload_tons?: number | null;
        readonly required_power_hp?: number | null;
        /** Published working width; the hoe/spacing fit check reads it. */
        readonly working_width_m?: number | null;
        /** Published acres/hour; the activation rate recompute reads it. */
        readonly acres_per_hour?: number | null;
        /** Catalog equipment kind; `tillage`/`planter` carry a paid cleanout. */
        readonly kind?: string;
      }[];
    };
    readonly crops?: {
      readonly crops: readonly {
        readonly id: string;
        readonly base_price?: { readonly amount_cents: number } | null;
      }[];
    };
  },
  seed?: string,
): ToolInvocationResult {
  const input = asRecord(args);
  const effectiveResources = capacityResourcesForState(
    state,
    capacityResources,
    catalog?.equipment,
  );
  const id = stringArgAny(
    input,
    'id',
    'orderId',
    'order_id',
    'workOrderId',
    'work_order_id',
  );
  const index = state.workOrders.findIndex((order) => order.id === id);
  const order = state.workOrders[index];
  if (order === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { id } };
  }
  // A terminal order can never be activated again; answer with the status
  // refusal before any machine/operator/daylight gate can mask it.
  if (isTerminalWorkOrderStatus(order.status)) {
    return {
      state,
      code: 'LIMIT_REACHED',
      data: {
        id: order.id,
        status: order.status,
        reason: 'terminal work orders are immutable',
      },
    };
  }
  // Daylight is a binding gate, not only a progress budget. A phase with no
  // field hours (winter evening or unlit night) must not hand out an operator
  // and machine that cannot work until the next window opens.
  if (order.operation !== 'herd_work') {
    const phase = phaseCapacity(state.clock, effectiveResources);
    if (phase.fieldHours <= 0) {
      return {
        state,
        code: 'DAYLIGHT_WINDOW_CLOSED',
        data: {
          id: order.id,
          phase: state.clock.phase,
          daylightHours: phase.daylightHours,
          fieldHours: phase.fieldHours,
          nightLights: effectiveResources.nightLights === true,
          enablingTool: 'end_phase',
        },
      };
    }
  }
  // A muster order is settled by its herd-work session, so it binds an
  // operator only; the machine-centric preflight below does not apply. The
  // owner's fatigue, wellbeing and daily-hour gates still do: a muster is a
  // full work-order binding, not a bypass around them.
  if (order.operation === 'herd_work') {
    const operatorId =
      order.operatorId ??
      stringArgAny(input, 'operatorId', 'operator', 'operator_id');
    const resolvedOperator =
      operatorId === undefined || operatorId.length === 0
        ? 'W-owner'
        : operatorId;
    const ownerRefusal = ownerActivationRefusal(
      state,
      resolvedOperator,
      order.id,
    );
    if (ownerRefusal !== undefined) return ownerRefusal;
    const activated = activateHerdWorkOrder(state, order.id, operatorId ?? '');
    if (!activated.ok) {
      return {
        state,
        code: activated.code,
        data: { id: order.id, enablingTool: 'manage_herd_work' },
      };
    }
    return {
      state: activated.state,
      code: 'OK',
      data: {
        id: order.id,
        activationPath: 'manage_herd_work',
        workOrder: activated.state.workOrders.find(
          (candidate) => candidate.id === order.id,
        ),
      },
    };
  }

  // Deliberate hand work (hand weeding, owner flower cutting) binds an
  // operator only; no machine preflight or capability gate applies.
  if (isHandOnlyWorkOrder(order)) {
    const operatorId =
      order.operatorId ??
      stringArgAny(input, 'operatorId', 'operator', 'operator_id');
    if (operatorId.length === 0) {
      return { state, code: 'NO_OPERATOR', data: { id: order.id } };
    }
    const operatorExists =
      operatorId === 'W-owner' ||
      state.labour?.workers.some(
        (worker) => worker.id === operatorId && worker.employed,
      ) === true;
    if (!operatorExists) {
      return {
        state,
        code: 'NO_OPERATOR',
        data: { operatorId, enablingTool: 'manage_workforce' },
      };
    }
    if (
      !operatorQualifiedForOperation(state, operatorId, order.operation, order)
    ) {
      return {
        state,
        code: 'OPERATOR_EXHAUSTED',
        data: {
          operatorId,
          enablingTool:
            operatorId === 'W-owner' ? 'advance_one_day' : 'rest_worker',
        },
      };
    }
    const otherOrders = state.workOrders.filter(
      (candidate) => candidate.id !== order.id,
    );
    if (boundOperatorIds(otherOrders).includes(operatorId)) {
      return {
        state,
        code: 'QUEUED',
        data: { id: order.id, operatorId, queuedReason: 'resource_busy' },
      };
    }
    const activatable =
      order.status === 'proposed'
        ? queueWorkOrder(order, 'manual_activation')
        : order;
    const activated = activateManualWorkOrder(
      activatable,
      operatorId,
      state.clock.ticks,
    );
    return {
      state: {
        ...state,
        workOrders: state.workOrders.map((candidate) =>
          candidate.id === order.id ? activated : candidate,
        ),
      },
      code: 'OK',
      data: {
        id: order.id,
        activationPath: 'hand_labour',
        workOrder: activated,
      },
    };
  }

  // Hand-picked crops stay gated at activation: a queued harvest order cannot
  // start without a covering crew, closing the order-creation bypass (HL-03).
  if (
    order.operation === 'harvest' &&
    order.effectData?.kind === 'harvest_crop'
  ) {
    const requirement = handHarvestLabourRequirementForCrop(
      order.effectData.cropId,
      order.acres,
    );
    if (
      requirement !== null &&
      !handHarvestCrewCovers(
        state,
        order.effectData.cropId,
        state.clock.day,
        requirement.crewSize,
        order.acres,
        order.operatorId ??
          stringArgAny(input, 'operatorId', 'operator', 'operator_id'),
      )
    ) {
      return {
        state,
        code: 'HAND_HARVEST_CREW_REQUIRED',
        data: {
          id: order.id,
          cropId: order.effectData.cropId,
          handHarvestLabour: requirement,
          reason: 'HAND_HARVEST_CREW_REQUIRED',
          enablingTool: 'manage_harvest',
          crewEnablingTool: 'manage_harvest',
        },
      };
    }
  }
  const machineId =
    order.status === 'reserved'
      ? order.machineId
      : stringArgAny(input, 'machineId', 'machine_id');
  const operatorId =
    order.operatorId ??
    stringArgAny(input, 'operatorId', 'operator', 'operator_id');
  const refuse = (
    code: string,
    data: Record<string, unknown>,
  ): ToolInvocationResult => ({ state, code, data });
  const argRefusals = [
    [
      machineId === null || machineId.length === 0,
      'VALIDATION_ERROR',
      { field: 'machineId' },
    ],
    [operatorId === null || operatorId.length === 0, 'NO_OPERATOR', { id }],
    [
      // An active order is genuinely running; a queued order is explicitly
      // promotable through this activation path, so it must not masquerade as
      // already scheduled when the caller supplies a machine and operator.
      order.status === 'active' ||
        (order.status === 'reserved' && order.machineId !== null),
      'OK',
      { id, alreadyScheduled: true },
    ],
  ] as const;
  for (const [blocked, code, data] of argRefusals) {
    if (blocked) return refuse(code, data);
  }
  const machine = state.machinery.machines.find(
    (candidate) => candidate.machineId === machineId,
  );
  if (machine === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { machineId } };
  }
  const machineRefusals = [
    [
      machine.condition <= 0 || machine.outOfService === true,
      'MACHINE_OUT_OF_SERVICE',
      { machineId },
    ],
    [
      machineGrounded(machine),
      'MACHINE_OUT_OF_SERVICE',
      {
        machineId,
        reason: 'grounded_until_serviced',
        condition: machine.condition,
      },
    ],
    [
      !machineDelivered(machine, state.clock.yearIndex, state.clock.day),
      'MACHINE_NOT_DELIVERED',
      {
        machineId,
        availableDay: machine.availableDay ?? null,
        availableYearIndex: machine.availableYearIndex ?? null,
      },
    ],
  ] as const;
  for (const [blocked, code, data] of machineRefusals) {
    if (blocked) return refuse(code, data);
  }
  if (machineId === null || operatorId === null) {
    throw new TypeError(`activation preflight for ${order.id} did not resolve`);
  }
  // A roll pass after sowing only earns its crust-breaking leg inside the
  // published window. Refuse a late pass up front rather than charging fuel,
  // wear and attach time for a no-op; a pre-plant roll stays explicitly legal.
  if (order.operation === 'roll') {
    const field = state.fields.find(
      (candidate) => candidate.id === order.fieldId,
    );
    const stand = field?.cropStand;
    if (stand !== undefined) {
      const plantingOrdinal = cropOrdinal(
        stand.plantingYear,
        stand.plantingDay,
      );
      const currentOrdinal = cropOrdinal(
        state.clock.yearIndex,
        state.clock.day,
      );
      const daysAfterPlanting = currentOrdinal - plantingOrdinal;
      if (daysAfterPlanting < 0 || daysAfterPlanting > ROLL_WINDOW_DAYS) {
        return {
          state,
          code: 'ROLL_WINDOW_CLOSED',
          data: {
            id: order.id,
            fieldId: order.fieldId,
            daysAfterPlanting,
            windowStartDay: stand.plantingDay,
            windowEndDay: Math.min(365, stand.plantingDay + ROLL_WINDOW_DAYS),
            windowDays: ROLL_WINDOW_DAYS,
            enablingTool: 'manage_work_windows',
          },
        };
      }
    }
  }
  // Attach/change binding: optional attachmentId/headerId args
  // bind an implement or header to the power unit with power/header
  // validation. Switching at the field edge costs time (extra switch
  // distance on the order). Wrong combinations raise IMPLEMENT_INCOMPATIBLE.
  const binding = resolveMachineBinding(state, order, machine, input, catalog);
  if (!binding.ok) {
    return { state, code: binding.code, data: binding.data };
  }
  // Published catalog capacity is authoritative at activation: an order created
  // before its implement was bound (the generic `start_work_order` path) must
  // not run on the 6 m x 6 kph fallback when the resolved picker publishes
  // 3 ac/h. Recomputed once here; an order already carrying the published rate
  // is unchanged because the same catalog row is the one source.
  const publishedRateAcH = publishedCapacityRateAcH(
    catalog,
    order,
    machine,
    binding.attachmentEquipmentId,
  );
  // Sprayer hygiene is not opt-in: resolve the spray-capable machine actually
  // bound at activation (caller-stamped sprayer, bound implement, or a
  // self-propelled sprayer) and re-check its residue before the load runs.
  let resolvedSprayerId: string | undefined;
  if (order.operation === 'spray' && order.effectData?.kind === 'spray_field') {
    const candidateIds = [
      order.effectData.sprayerMachineId,
      binding.attachmentEquipmentId,
      machine.machineId,
    ].filter((id): id is string => typeof id === 'string' && id.length > 0);
    for (const candidateId of candidateIds) {
      const owned = state.machinery.machines.find(
        (candidate) =>
          candidate.machineId === candidateId ||
          candidate.equipmentId === candidateId,
      );
      const ownedRow = catalog?.equipment?.machines.find(
        (entry) => entry.id === owned?.equipmentId,
      );
      const isSprayer =
        ownedRow !== undefined
          ? ownedRow.kind === 'sprayer'
          : owned?.equipmentId?.includes('sprayer') === true;
      if (isSprayer && owned !== undefined) {
        resolvedSprayerId = owned.machineId;
        break;
      }
    }
    if (resolvedSprayerId === undefined) {
      return {
        state,
        code: 'SPRAYER_REQUIRED',
        data: {
          id: order.id,
          fieldId: order.fieldId,
          operation: order.operation,
          enablingTool: 'configure_machine',
        },
      };
    }
    const registered = isSprayerMachineRegistered(state, resolvedSprayerId)
      ? { ok: true as const, state }
      : registerSprayer(state, resolvedSprayerId, state.clock);
    if (registered.ok) {
      const refusal =
        order.effectData.uncleanOverride === true
          ? undefined
          : sprayChangeoverRefusal(
              registered.state,
              resolvedSprayerId,
              order.effectData.productId,
            );
      if (refusal !== undefined) {
        return {
          state,
          code: refusal.code,
          data: {
            id: order.id,
            fieldId: order.fieldId,
            productId: order.effectData.productId,
            sprayerMachineId: resolvedSprayerId,
            enablingTool: refusal.enablingTool,
          },
        };
      }
    }
  }
  const operatorExists =
    operatorId === 'W-owner' ||
    state.labour?.workers.some(
      (worker) => worker.id === operatorId && worker.employed,
    ) === true;
  if (!operatorExists) {
    return {
      state,
      code: 'NO_OPERATOR',
      data: { operatorId, enablingTool: 'manage_workforce' },
    };
  }
  const ownerRefusal = ownerActivationRefusal(state, operatorId, order.id);
  if (ownerRefusal !== undefined) return ownerRefusal;
  // Fatigue + onboarding + certification enforcement (owner exempt from certs).
  if (operatorId !== 'W-owner') {
    const worker = state.labour?.workers.find(
      (worker) => worker.id === operatorId,
    );
    if (worker !== undefined) {
      if (worker.fatigue >= 90) {
        return {
          state,
          code: 'OPERATOR_EXHAUSTED',
          data: {
            operatorId,
            fatigue: worker.fatigue,
            enablingTool: 'rest_worker',
          },
        };
      }
      // An injured hand cannot be booked — mirrors the assign_task injury
      // refusal and the workerAvailable dispatch filter, so booking cannot
      // put an injured worker on field work behind dispatch's back.
      if (worker.injury !== undefined || worker.illness !== undefined) {
        return {
          state,
          code: 'OPERATOR_EXHAUSTED',
          data: {
            operatorId,
            reason:
              worker.illness === undefined ? 'worker_injured' : 'worker_ill',
            enablingTool: 'rest_worker',
          },
        };
      }
      // Booking reserves one phase tick of the hand's day. The accumulated
      // hours from earlier progressed orders plus this reservation must stay
      // inside the published shift band; `advance_one_day` clears the seam at Night.
      if (
        !workerWithinDailyShiftCap(state, worker, HOURS_PER_ORDER_PHASE_TICK)
      ) {
        return {
          state,
          code: 'DAILY_HOURS_EXCEEDED',
          data: {
            operatorId,
            requestedHours: HOURS_PER_ORDER_PHASE_TICK,
            shiftHours: worker.shiftHours,
            dailyCapHours: worker.shiftHours * 1.5,
            enablingTool: 'advance_one_day',
          },
        };
      }
      if (order.operation === 'spray') {
        const certs = worker.certifications ?? [];
        if (!certs.includes('sprayer_applicator')) {
          return {
            state,
            code: 'NOT_CERTIFIED',
            data: { operatorId, required: 'sprayer_applicator' },
          };
        }
        // Pesticide-handling gate: spraying also moves pesticide, so the
        // shared safety gate must clear WPS handling. Mirrors the haul/CDL
        // gate below: any non-OK verdict is a REGULATORY_BLOCK. (Full
        // inspection scheduling stays a follow-up.)
        const gate = evaluateWorkSafety({
          task: 'pesticide_handling',
          certifications: certs.filter(
            (
              cert,
            ): cert is
              | 'sprayer_applicator'
              | 'cdl'
              | 'equipment_training'
              | 'wps_handler' =>
              cert === 'sprayer_applicator' ||
              cert === 'cdl' ||
              cert === 'equipment_training' ||
              cert === 'wps_handler',
          ),
        });
        if (gate.code !== 'OK') {
          return {
            state,
            code: 'REGULATORY_BLOCK',
            data: { id, operatorId, reasons: gate.reasons },
          };
        }
      }
      if (
        (order.operation === 'haul' ||
          order.operation === 'transport_machine') &&
        worker.skill < HAUL_MIN_SKILL
      ) {
        return {
          state,
          code: 'INSUFFICIENT_SKILL',
          data: { operatorId, skill: worker.skill, required: HAUL_MIN_SKILL },
        };
      }
    }
  }
  // A spray hand already rostered for the current duty window cannot bind a
  // second order; the code names the roster as the thing to change. A duty
  // scoped to this order's field reserves the pass for the assignee instead,
  // so the rostered hand is the one who runs it.
  if (
    order.operation === 'spray' &&
    workerCommittedToSprayDuty(state, operatorId, order.fieldId)
  ) {
    return {
      state,
      code: 'OPERATOR_COMMITTED',
      data: {
        id,
        operatorId,
        operation: order.operation,
        reason: 'worker is assigned to a spray standing duty today',
        enablingTool: 'manage_workforce',
      },
    };
  }
  // A spray booking requires the earned specialty even when a credential
  // happens to satisfy the scheduler's operation-level shortcut. The code and
  // enabling tool tell the agent which roster action to take.
  if (order.operation === 'spray' && operatorId !== 'W-owner') {
    const assignedSpecialty = state.workerSeams?.find(
      (entry) => entry.workerId === operatorId,
    )?.specialty;
    const worker = state.labour?.workers.find(
      (candidate) => candidate.id === operatorId,
    );
    const certifications = worker?.certifications ?? [];
    // Same earned-credential override as operatorQualifiedForOperation: the
    // spray applicator + WPS handler pair is the published spray authority, so
    // activation must not demand a second `spray_hand` specialty booking.
    const certifiedSpray =
      certifications.includes(SPRAY_REQUIRED_CERTIFICATION) &&
      certifications.includes(WPS_REQUIRED_CERTIFICATION);
    if (assignedSpecialty !== 'spray_hand' && !certifiedSpray) {
      return {
        state,
        code: 'SPECIALTY_REQUIRED',
        data: {
          id,
          operatorId,
          operation: order.operation,
          specialty: 'spray_hand',
          minSkill: WORKER_SPECIALTIES.spray_hand.minSkill,
          enablingTool: 'manage_workforce',
        },
      };
    }
  }
  // CD-02: a matching machine-operator specialty must not clear an equipment
  // operation without the earned safety certificate. The shared gate excludes
  // spray, milking, haul and transport (each keeps its own authority above),
  // and the owner is exempt. Surface the missing credential and its enabling
  // tool here instead of collapsing it into the generic skill/specialty refusal.
  if (operatorId !== 'W-owner') {
    const equipmentGate = equipmentOperationSafetyGate(
      state,
      operatorId,
      order.operation,
    );
    if (!equipmentGate.ok) {
      return {
        state,
        code: equipmentGate.code,
        data: { id, ...equipmentGate.data },
      };
    }
  }
  // CDL/roadside gate: hauling past the farm exemption distance needs a CDL driver,
  // enforced for hires and owner alike. Distance derives from the persisted order
  // destination, never caller `distanceKm`, so the exemption cannot be forged.
  // Checked before the generic skill/specialty qualification so a missing CDL
  // returns the specific REGULATORY_BLOCK code, not INSUFFICIENT_SKILL.
  if (order.operation === 'haul' || order.operation === 'transport_machine') {
    const worker =
      operatorId === 'W-owner'
        ? undefined
        : state.labour?.workers.find((worker) => worker.id === operatorId);
    const ignoredCallerKm =
      typeof input['distanceKm'] === 'number'
        ? input['distanceKm']
        : typeof input['distance_km'] === 'number'
          ? input['distance_km']
          : undefined;
    const distanceKm = regulatoryHaulDistanceKm(order);
    // The fallback is the sole authority for agent-authored state. A seam
    // radius is engine/test-only and bounded below 150 by the invariants, so a
    // hire-time declaration can never widen the published exemption.
    const exemptMiles =
      (operatorId === 'W-owner'
        ? undefined
        : (state.workerSeams ?? []).find(
            (entry) => entry.workerId === operatorId,
          )?.cdlExemptMiles) ?? FARM_CDL_EXEMPT_MILES;
    const gate = cdlGateForHaul({
      distanceKm,
      exemptMiles,
      certifications: worker?.certifications ?? [],
    });
    if (gate.code !== 'OK') {
      return {
        state,
        code: 'REGULATORY_BLOCK',
        data: {
          id,
          operatorId,
          distanceKm,
          exemptMiles,
          reasons: gate.reasons,
          ...(ignoredCallerKm === undefined
            ? {}
            : { ignoredArgs: { distanceKm: ignoredCallerKm } }),
        },
      };
    }
  }
  // The engine qualification predicate is authoritative at binding too: a
  // proposed order must not be reserved by a hand who lacks the operation's
  // published specialty or skill floor before the next tick re-checks it.
  // The owner carries no specialty seam, so an owner refusal here is the
  // regulatory CDL gate below and must surface as REGULATORY_BLOCK instead of
  // a phantom specialty demand.
  if (
    !operatorQualifiedForOperation(state, operatorId, order.operation, order) &&
    !(
      operatorId === 'W-owner' &&
      (order.operation === 'haul' || order.operation === 'transport_machine')
    )
  ) {
    const orderCropId =
      order.effectData?.kind === 'harvest_crop' ||
      order.effectData?.kind === 'forage_field'
        ? order.effectData.cropId
        : undefined;
    const requiredSpecialty = requiredSpecialtyForOperation(
      order.operation,
      orderCropId,
    );
    const seam = state.workerSeams?.find(
      (entry) => entry.workerId === operatorId,
    );
    const worker = state.labour?.workers.find(
      (candidate) => candidate.id === operatorId,
    );
    const missingSpecialty =
      requiredSpecialty !== undefined && seam?.specialty !== requiredSpecialty;
    const minSkill =
      requiredSpecialty === undefined
        ? FIELD_WORK_MIN_SKILL
        : WORKER_SPECIALTIES[requiredSpecialty].minSkill;
    return {
      state,
      code: missingSpecialty ? 'SPECIALTY_REQUIRED' : 'INSUFFICIENT_SKILL',
      data: {
        id,
        operatorId,
        operation: order.operation,
        ...(requiredSpecialty === undefined
          ? {}
          : { specialty: requiredSpecialty, minSkill }),
        ...(worker === undefined ? {} : { skill: worker.skill }),
      },
    };
  }
  // PPE gate for machine work: a hired operator may not bind a machine order
  // while the crew has no protective stock. The hazard factor is state-derived
  // from published PPE profiles; a caller-declared `ppe` cannot substitute for
  // stock, and the enabling tool names the priced purchase path.
  const machineOperation =
    requiredSpecialtyForOperation(
      order.operation,
      order.effectData?.kind === 'harvest_crop' ||
        order.effectData?.kind === 'forage_field'
        ? order.effectData.cropId
        : undefined,
    ) === 'machine_operator';
  const ppeFactor = machineOperation ? ppeHazardFactor(state) : 1;
  if (machineOperation && operatorId !== 'W-owner' && ppeFactor >= 1) {
    const declaredPpe = input['ppe'];
    return {
      state,
      code: 'PPE_REQUIRED',
      data: {
        id,
        operatorId,
        operation: order.operation,
        enablingTool: 'buy_ppe',
        ...(declaredPpe === undefined
          ? {}
          : { ignoredArgs: { ppe: declaredPpe } }),
      },
    };
  }
  // Spray-specific PPE gate: pesticide handling needs an applicator respirator
  // line in stock for every spray binding, including the owner. Generic PPE
  // stock does not clear this gate, and a caller-declared `ppe` is ignored.
  if (order.operation === 'spray' && !sprayPPEStocked(state)) {
    const declaredPpe = input['ppe'];
    return {
      state,
      code: 'PPE_REQUIRED',
      data: {
        id,
        operatorId,
        operation: order.operation,
        requiredPpe: 'applicator_respirator',
        enablingTool: 'buy_ppe',
        ...(declaredPpe === undefined
          ? {}
          : { ignoredArgs: { ppe: declaredPpe } }),
      },
    };
  }
  // Spring-frost axle limit: a full grain truck exceeds the published per-axle
  // cap in months 2-4. A `hauling` hire is recorded only and never reaches
  // this delivery gate; real grain hauls must use a lighter load or the
  // farm-exemption path.
  if (order.operation === 'haul' || order.operation === 'transport_machine') {
    if (order.effectData?.kind === 'haul_grain') {
      const month = calendarMonthForCropYearDay(state.clock.day);
      const axleLimit = axleLimitLb(month);
      if (axleLimit !== null) {
        const hauledLot = state.inventory.find(
          (candidate) => candidate.id === order.effectData?.lotId,
        );
        const bushelWeightLb = haulBushelWeightLbForCrop(hauledLot?.productId);
        const loadBu = Math.min(
          order.effectData.bushels,
          truckCapacityBu(bushelWeightLb),
        );
        const axles = trailerAxlesForMachine(machine);
        const perAxleLb = Math.ceil((loadBu * bushelWeightLb) / axles);
        if (perAxleLb > axleLimit) {
          const maxBu = Math.floor((axleLimit * axles) / bushelWeightLb);
          return {
            state,
            code: 'AXLE_FROST_LIMIT',
            data: {
              id,
              month,
              axleLimitLb: axleLimit,
              perAxleLb,
              reasons: [
                `spring frost axle limit ${axleLimit}lb exceeded: split into lighter loads of at most ${maxBu} bu or use the farm-exemption path`,
              ],
            },
          };
        }
      }
    }
    // The shared verdict adds the GVW and catalog-payload gates to the axle
    // gate above. With no catalog it is neutral for payload but still checks
    // the published GVW, so a caller cannot activate an overweight load.
    const compliance = haulComplianceVerdict(
      state,
      order,
      machine,
      catalog?.equipment === undefined
        ? undefined
        : {
            machines: catalog.equipment.machines,
            ...(catalog.crops === undefined ? {} : { crops: catalog.crops }),
          },
    );
    if (!compliance.ok) {
      return {
        state,
        code: compliance.code,
        data: { id, ...compliance.data },
      };
    }
  }
  // SKU-licence gate: planting saved patented-trait seed is licence-blocked.
  // The refusal is driven by the persisted lot, never by a caller boolean:
  // `usedSavedTraitSeed`/`savedTraitSeed` are echoed as ignored arguments.
  const ignoredPlantingCallerFlags: string[] = [];
  if (order.operation === 'plant') {
    if (input['usedSavedTraitSeed'] === true) {
      ignoredPlantingCallerFlags.push('usedSavedTraitSeed');
    }
    if (input['savedTraitSeed'] === true) {
      ignoredPlantingCallerFlags.push('savedTraitSeed');
    }
    const plantEffect =
      order.effectData?.kind === 'plant_crop' ? order.effectData : undefined;
    const seedLotId = plantEffect?.seedLotId;
    if (seedLotId !== undefined) {
      const lot = state.inventory.find(
        (candidate) => candidate.id === seedLotId,
      );
      if (lot?.seedLot?.traitLicensed === false) {
        const fineOnceKey = `saved-trait-seed-fine:${
          lot.seedLot?.lotKey ?? seedLotId
        }`;
        const fined = postStewardshipFine(
          state,
          state.clock,
          true,
          fineOnceKey,
        );
        return {
          state: fined.state,
          code: 'LICENSE_REQUIRED',
          data: {
            id,
            seedLotId,
            fineCents: fined.alreadyPosted ? 0 : fined.audit.fineCents,
            ...(fined.alreadyPosted ? { fineAlreadyPosted: true } : {}),
            reason: 'saving patented trait seed is a licence breach',
            enablingTool: 'relicense_seed',
            ...(ignoredPlantingCallerFlags.length > 0
              ? { ignoredArgs: ignoredPlantingCallerFlags }
              : {}),
          },
        };
      }
      const skuId = lot?.productId ?? lot?.seedLot?.lotKey;
      const skuGate = seedSkuGateForContract(
        state,
        plantEffect?.contractId,
        skuId,
      );
      if (!skuGate.ok) {
        return {
          state,
          code: skuGate.code,
          data: {
            id,
            seedLotId,
            seedSkuId: skuId ?? '',
            ...(skuGate.programmeId === undefined
              ? { enablingTool: 'sign_specialty_contract' }
              : { programmeId: skuGate.programmeId }),
            reason:
              skuGate.code === 'UNKNOWN_CONTRACT'
                ? 'contractId does not resolve to a signed specialty contract'
                : 'seed SKU is not approved for the signed programme',
          },
        };
      }
    }
  }
  // Farm roads never close: width, weight and frost-law moves always proceed.
  // REI gate: a field inside its re-entry interval is closed to people; binding a
  // worker inside needs a logged supervisor override (else a safety cut) that still logs the illness/WPS consequence.
  const targetField = state.fields.find(
    (candidate) => candidate.id === order.fieldId,
  );
  // Work-window parity with booking and scheduler dispatch: a queued spray or
  // harvest order must not be activated on a smoke-restricted or lightning day.
  // `trafficOverride` clears only the trafficability leg, never weather.
  if (
    targetField !== undefined &&
    (order.operation === 'spray' || order.operation === 'harvest')
  ) {
    const trafficable =
      fieldWorkable(
        targetField,
        state.clock.day,
        isEventActive(state.events, 'flood', state.clock.ticks),
      ) ||
      order.trafficOverride === true ||
      order.effectData?.trafficOverride === true;
    const gate = workWindowGateForOrder(state, order.operation, trafficable, {
      sprayTrafficable: trafficable,
      activeEvents: state.events,
      completedTick: state.clock.ticks,
      trafficEnablingTool: trafficabilityEnablingTool(targetField),
    });
    if (gate.code !== 'OK') {
      return {
        state,
        code: 'PRECONDITION_FAILED',
        data: {
          id: order.id,
          fieldId: order.fieldId,
          operation: order.operation,
          code: WORK_WINDOW_CLOSED,
          reason: gate.code,
          day: gate.day,
          restartDelayHours: gate.restartDelayHours,
          enablingTool: gate.enablingTool,
        },
      };
    }
  }
  let gatedState = state;
  if (
    order.operation === 'spray' &&
    targetField !== undefined &&
    order.effectData?.kind === 'spray_field'
  ) {
    const setbackRefusal = waterSetbackSprayRefusal(state, targetField);
    if (setbackRefusal !== null) {
      return {
        state,
        ...setbackRefusal,
        data: { id: order.id, ...setbackRefusal.data },
      };
    }
    // IPM-01: the economic threshold decision is re-checked at activation so a
    // queued spray cannot run after a fresh scout says hold, after a pass, or
    // after the re-treatment interval unless a new read followed it.
    const thresholdBlocked = sprayThresholdBlock(
      state,
      order.fieldId,
      order.effectData.productId,
      order.zones?.map((zone) => zone.id),
    );
    if (thresholdBlocked !== null) {
      return {
        state,
        code: thresholdBlocked.code,
        data: { id: order.id, ...thresholdBlocked.data },
      };
    }
    const sprayInput = asRecord(args);
    // Booking-time label policy is the authority: a strict booking cannot be
    // relaxed by omitting the flag at activation, and a caller cannot flip a
    // standard booking to strict at activation either.
    const storedStrict = order.effectData.strict === true;
    const storedPolicy = order.effectData.labelPolicy;
    const legalInput = {
      ...sprayInput,
      ...(storedStrict ? { strict: true } : {}),
      ...(storedPolicy === undefined ? {} : { labelPolicy: storedPolicy }),
    };
    const legal = sprayLegalContextWithBuffer(
      legalInput,
      state,
      targetField,
      order.effectData.productId,
    );
    const standardBlocks = checkStandardSprayBlocks({
      state,
      field: targetField,
      productId: order.effectData.productId,
      rateLPerAcre: order.effectData.rateLPerAcre,
      seed: seed ?? 'farmbench',
      operatorId,
      legal,
    });
    if (standardBlocks.blocks.length > 0) {
      const enablingTools = labelReasonEnablingTools(
        standardBlocks.blocks.map((block) => block.reason),
      );
      return {
        state,
        code: 'LABEL_VIOLATION',
        data: {
          id,
          blocks: standardBlocks.blocks.map((block) => ({ ...block })),
          enablingTool: enablingTools[0] ?? 'get_field_status',
          enablingTools,
        },
      };
    }
    // Standard policy prices a restricted-use application by an uncertified
    // operator (the owner has no applicator certificate record) at activation.
    const sprayLabel = CROP_PROTECTION_LABELS[order.effectData.productId];
    if (
      sprayLabel?.restrictedUse === true &&
      !strictLabelPolicy(state, legal) &&
      !applicatorCertifiedFor(state, operatorId)
    ) {
      gatedState = recordViolation(state, {
        kind: 'spray_rup',
        fieldId: order.fieldId,
      });
    }
  }
  let reiOverrideBy: string | undefined;
  if (
    targetField?.rei?.untilTick !== undefined &&
    reiEntryBlocked(targetField.rei.untilTick, state.clock.ticks)
  ) {
    const rawOverride = asRecord(args)['reiAcknowledgedBy'];
    const overrideId =
      order.reiAcknowledgedBy ??
      (typeof rawOverride === 'string' ? rawOverride : undefined);
    const supervisorOverride =
      (asRecord(args)['supervisorOverride'] === true ||
        (asRecord(args)['reiOverride'] === 'supervisor_override' &&
          overrideId !== undefined &&
          overrideId.length > 0) ||
        (order.reiAcknowledgedBy !== undefined &&
          order.reiAcknowledgedBy.length > 0)) &&
      overrideId !== undefined &&
      overrideId.length > 0;
    const outcome = reiEntryOutcome({
      entered: true,
      enteredDuringRei: true,
      overrideMode: supervisorOverride ? 'supervisor_override' : 'blocked',
      ...(overrideId === undefined ? {} : { acknowledgedBy: overrideId }),
    });
    if (outcome.blocked) {
      return {
        state,
        code: 'SAFETY_BLOCK',
        data: {
          id,
          reason: 'rei_active: field is inside its re-entry interval',
          untilTick: targetField.rei.untilTick,
        },
      };
    }
    reiOverrideBy = overrideId;
    const consequence = outcome.consequence;
    if (consequence === null) {
      return {
        state,
        code: 'SAFETY_BLOCK',
        data: {
          id,
          reason: 'rei_active: field is inside its re-entry interval',
          untilTick: targetField.rei.untilTick,
        },
      };
    }
    const flagged = recordViolation(gatedState, {
      kind: consequence.violationKind,
      fieldId: order.fieldId,
    });
    const noticeId = `NOTICE-${consequence.noticeCode}-${order.id}`;
    const withNotice = flagged.notices.some((notice) => notice.id === noticeId)
      ? flagged
      : {
          ...flagged,
          notices: [
            ...flagged.notices,
            {
              id: noticeId,
              day: gatedState.clock.day,
              yearIndex: gatedState.clock.yearIndex,
              phase: gatedState.clock.phase,
              code: consequence.noticeCode,
              message: `${consequence.detail} (field ${order.fieldId}, worker ${operatorId})`,
            },
          ],
        };
    const withWorker: FarmState['labour'] =
      withNotice.labour === undefined
        ? withNotice.labour
        : {
            ...withNotice.labour,
            workers: withNotice.labour.workers.map((worker) =>
              worker.id === operatorId && worker.employed
                ? {
                    ...worker,
                    fatigue: Math.min(
                      100,
                      worker.fatigue + consequence.fatigueGain,
                    ),
                    ...(worker.morale === undefined
                      ? {}
                      : {
                          morale: Math.max(
                            0,
                            worker.morale - consequence.moraleLoss,
                          ),
                        }),
                    injury: {
                      kind: 'heat_stress' as const,
                      severity: 'minor' as const,
                      daysRemaining: consequence.injuryDaysRemaining,
                    },
                  }
                : worker,
            ),
          };
    gatedState = {
      ...withNotice,
      ...(withWorker === undefined ? {} : { labour: withWorker }),
      fields: withNotice.fields.map((field) =>
        field.id === order.fieldId
          ? {
              ...field,
              rei: {
                ...field.rei,
                override: 'supervisor_override' as const,
                acknowledgedBy: overrideId,
              },
            }
          : field,
      ),
    };
  }
  // Weed-tool gate: hoeing broadcast crops damages the stand without control;
  // steel over large weeds is a scenic drive that spreads seed. Both fail
  // closed with explicit codes instead of identical quality resets.
  if (order.operation === 'weed' && targetField !== undefined) {
    const weedTool = weedToolForOrder(state, {
      machineId: machine.machineId,
      ...(order.configuredAttachmentId === undefined
        ? {}
        : { configuredAttachmentId: order.configuredAttachmentId }),
      ...(binding.attachmentEquipmentId === undefined
        ? {}
        : { attachmentEquipmentId: binding.attachmentEquipmentId }),
    });
    const toolIsHoe = weedTool === 'hoe';
    const cropId = targetField.cropStand?.cropId;
    if (toolIsHoe && cropId !== undefined && !isRowCrop(cropId)) {
      return {
        state,
        code: 'HOE_NON_ROW_CROP',
        data: {
          id,
          fieldId: order.fieldId,
          cropId,
          reason: 'hoe has no rows to follow in this crop',
          enablingTool: 'configure_machine',
        },
      };
    }
    if (toolIsHoe) {
      const rowSpacingM = targetField.zones?.find(
        (zone) => zone.rowSpacingM !== undefined,
      )?.rowSpacingM;
      if (rowSpacingM !== undefined && rowSpacingM < 0.3) {
        return {
          state,
          code: 'ROW_SPACING_MISMATCH',
          data: {
            id,
            fieldId: order.fieldId,
            rowSpacingM,
            reason: 'hoe row spacing does not match the planted rows',
            enablingTool: 'configure_machine',
          },
        };
      }
      // Configured hoe geometry must match the planted rows and the published
      // working width before the pass binds: a hoe set for 8 rows at 0.75 m
      // cannot follow 0.45 m corn, and a depth below the safe bound slices
      // crop roots instead of weeds. The setting may be stamped on either the
      // power unit or the attached implement record.
      const hoeEquipmentId =
        binding.attachmentEquipmentId ??
        order.configuredAttachmentId ??
        machine.equipmentId;
      const hoeMachine = state.machinery.machines.find(
        (candidate) =>
          candidate.equipmentId === hoeEquipmentId ||
          candidate.machineId === hoeEquipmentId,
      );
      const configuredSpacingM =
        machine.configure?.rowSpacingM ?? hoeMachine?.configure?.rowSpacingM;
      if (
        configuredSpacingM !== undefined &&
        rowSpacingM !== undefined &&
        Math.abs(configuredSpacingM - rowSpacingM) > 0.01
      ) {
        return {
          state,
          code: 'ROW_SPACING_MISMATCH',
          data: {
            id,
            fieldId: order.fieldId,
            configuredRowSpacingM: configuredSpacingM,
            rowSpacingM,
            reason: 'configured row spacing does not match the planted rows',
            enablingTool: 'configure_machine',
          },
        };
      }
      const hoeWidthM = catalog?.equipment?.machines.find(
        (entry) => entry.id === hoeEquipmentId,
      )?.working_width_m;
      const spacingForWidth = configuredSpacingM ?? rowSpacingM;
      if (
        typeof hoeWidthM === 'number' &&
        hoeWidthM > 0 &&
        spacingForWidth !== undefined
      ) {
        const coveredRows = Math.round(hoeWidthM / spacingForWidth);
        const residual = Math.abs(hoeWidthM - coveredRows * spacingForWidth);
        if (coveredRows < 1 || residual > 0.15 * spacingForWidth) {
          return {
            state,
            code: 'ROW_WIDTH_MISMATCH',
            data: {
              id,
              fieldId: order.fieldId,
              workingWidthM: hoeWidthM,
              rowSpacingM: spacingForWidth,
              coveredRows,
              reason: 'hoe working width does not cover whole planted rows',
              enablingTool: 'configure_machine',
            },
          };
        }
      }
      const workingDepthM =
        machine.configure?.workingDepthM ?? hoeMachine?.configure?.workingDepthM;
      if (
        workingDepthM !== undefined &&
        workingDepthM > HOE_SAFE_WORKING_DEPTH_M
      ) {
        return {
          state,
          code: 'HOE_DEPTH_TOO_DEEP',
          data: {
            id,
            fieldId: order.fieldId,
            workingDepthM,
            safeWorkingDepthM: HOE_SAFE_WORKING_DEPTH_M,
            reason: 'a hoe deeper than the safe bound slices crop roots',
            enablingTool: 'configure_machine',
          },
        };
      }
      const cropStage = targetField.cropStand?.stage;
      const timing = weedPassTimingOutcome({
        ...(cropStage === undefined ? {} : { cropStage }),
        ...(rowSpacingM === undefined ? {} : { rowSpacingM }),
        ...(workingDepthM === undefined ? {} : { workingDepthM }),
      });
      if (timing.lateCanopy) {
        return {
          state,
          code: 'CANOPY_CLOSED',
          data: {
            id,
            fieldId: order.fieldId,
            ...(cropId === undefined ? {} : { cropId }),
            stage: targetField.cropStand?.stage ?? null,
            reason: 'hoe cannot pass through a closed canopy',
            enablingTool: 'scout_field',
          },
        };
      }
    }
    const seedbank = targetField.weedSeedbank ?? 0.15;
    if (seedbank < MIN_WEED_SEEDBANK_FOR_PASS) {
      return {
        state,
        code: 'WEED_PRESSURE_BELOW_THRESHOLD',
        data: {
          id,
          fieldId: order.fieldId,
          weedSeedbank: seedbank,
          minSeedbank: MIN_WEED_SEEDBANK_FOR_PASS,
          reason: 'no priced pass on a clean field; scout before dispatching',
          enablingTool: 'scout_field',
        },
      };
    }
    const stage = weedStageFromSeedbank(seedbank);
    if (stage === 'large') {
      return {
        state,
        code: 'WEED_TOO_LARGE_FOR_MECHANICAL',
        data: {
          id,
          fieldId: order.fieldId,
          ...(cropId === undefined ? {} : { cropId }),
          weedStage: stage,
          reason: 'mechanical control cannot kill large weeds; spray required',
          enablingTool: 'spray_field',
        },
      };
    }
    // The pass is priced at completion through weedCompletionCharges; one the
    // account cannot cover (cash plus unused operating-line credit) is refused
    // before it binds a machine instead of overdrafting cash.
    const dueCents = weedPassChargeCents(weedTool, order.acres);
    const availableCreditCents = Math.max(
      0,
      state.finance.operatingLineCents - state.finance.debtCents,
    );
    if (dueCents > state.finance.cashCents + availableCreditCents) {
      return {
        state,
        code: 'INSUFFICIENT_CASH',
        data: {
          id,
          fieldId: order.fieldId,
          dueCents,
          cashCents: state.finance.cashCents,
          availableCreditCents,
          enablingTool: 'borrow_operating_line',
        },
      };
    }
  }
  // Shared capability/header gate: the same verdict drives scheduler dispatch.
  let capabilityVerdict: MachineCapabilityVerdict | undefined;
  if (catalog?.equipment !== undefined) {
    const verdict = machineCapabilityVerdict(
      state,
      order,
      machine,
      {
        machines: catalog.equipment.machines,
        ...(catalog.crops === undefined ? {} : { crops: catalog.crops }),
      },
      binding.attachmentEquipmentId === undefined &&
        binding.headerEquipmentId === undefined
        ? {}
        : {
            ...(binding.attachmentEquipmentId === undefined
              ? {}
              : { attachmentId: binding.attachmentEquipmentId }),
            ...(binding.headerEquipmentId === undefined
              ? {}
              : { headerId: binding.headerEquipmentId }),
          },
    );
    capabilityVerdict = verdict;
    if (!verdict.ok) {
      return { state, code: verdict.code, data: verdict.data };
    }
  }
  // Combine setup is bounded at binding as well as at order creation: a direct
  // `start_work_order` or resume path must not smuggle out-of-window settings
  // into the priced loss at settlement.
  if (
    order.effectData?.kind === 'harvest_crop' &&
    !combineSettingsInBounds(order.effectData)
  ) {
    return {
      state,
      code: 'COMBINE_SETTINGS_OUT_OF_BOUNDS',
      data: {
        id,
        bounds: {
          cylinderConcaveMm: [0, 30],
          fanRpm: [400, 1500],
          groundSpeedKph: [2, 12],
        },
      },
    };
  }
  // Implement fouling gate: a tillage/planter implement above the persisted
  // residue limit is refused until the paid `clean_implement` runs. The residue
  // share also uplifts the first-session fuel projection, so fouling is
  // consequential before any work tick settles. Both come from persisted
  // stamps, never caller economics.
  const implementMachine =
    binding.attachmentEquipmentId !== undefined
      ? (state.machinery.machines.find(
          (candidate) =>
            candidate.equipmentId === binding.attachmentEquipmentId,
        ) ?? machine)
      : machine;
  const implementCatalogRow = catalog?.equipment?.machines.find(
    (entry) => entry.id === implementMachine.equipmentId,
  );
  const cleanable =
    implementCatalogRow?.kind === 'tillage' ||
    implementCatalogRow?.kind === 'planter';
  const foulingPct = cleanable
    ? implementFoulingPct(
        implementMachine,
        state.clock.yearIndex,
        state.clock.day,
      )
    : 0;
  if (cleanable) {
    const foulingBlock = implementCleaningGate(
      implementMachine,
      state.clock.yearIndex,
      state.clock.day,
    );
    if (foulingBlock !== null) {
      return {
        state,
        code: foulingBlock.code,
        data: { id, machineId, ...foulingBlock.data },
      };
    }
  }
  // Pre-flight fuel gate: the reserve is otherwise only enforced after a work
  // tick has progressed. A fuelled machine must cover a first work session
  // above the 5 L floor before it is allowed to take the order at all; longer
  // orders still pause and refuel between phases as before.
  if (machine.fuelTankL !== undefined) {
    const preflight = workOrderPreflightFuelL({
      state,
      order,
      machine,
      machineId,
      foulingPct,
    });
    if (preflight.requiredL > preflight.usableL + 1e-9) {
      return {
        state,
        code: 'FUEL_RESERVE_INSUFFICIENT',
        data: {
          id,
          machineId,
          requiredL: preflight.requiredL,
          usableL: preflight.usableL,
          enablingTool: 'refuel',
        },
      };
    }
  }
  const otherOrders = gatedState.workOrders.filter(
    (candidate) => candidate.id !== id,
  );
  // Crew capacity derives from headcount: owner + employed workers. Both
  // reserve claims reduce crew hours; a slot is only withheld when no
  // productive hours survive them.
  const employedCount = (gatedState.labour?.workers ?? []).filter(
    (w) => w.employed,
  ).length;
  const effectiveCrew = Math.max(
    effectiveResources.crew ?? 1,
    1 + employedCount,
  );
  const reserveHours = resolveOverheadReserveHours(
    gatedState,
    effectiveResources,
  );
  const schedulableCrew = crewSlotsAfterReserves(
    gatedState,
    phaseCapacity(gatedState.clock, effectiveResources),
    effectiveCrew,
    reserveHours,
  ).slots;
  let resourceBusy: Record<string, unknown> | null = null;
  if (boundMachineIds(otherOrders).includes(machineId)) {
    resourceBusy = { machineId, reason: 'resource_busy' };
  }
  const busyAttachment = boundAttachmentIds(otherOrders).find(
    (id) =>
      id === binding.attachmentEquipmentId ||
      (order.configuredAttachmentId !== undefined &&
        id === order.configuredAttachmentId),
  );
  if (busyAttachment !== undefined) {
    const busyOrder = otherOrders.find(
      (candidate) => candidate.configuredAttachmentId === busyAttachment,
    );
    resourceBusy = {
      attachmentId: busyAttachment,
      workOrderId: busyOrder?.id,
      reason: 'resource_busy',
    };
  }
  if (boundOperatorIds(otherOrders).includes(operatorId)) {
    resourceBusy = { operatorId, reason: 'resource_busy' };
  }
  // A zero productive-hours budget must not turn "no operator is bound" into a
  // saturated crew: `0 >= 0` would queue every order even when machine and operator
  // are free. Only a positive budget saturates; the reserve gate is hour math.
  const capacitySaturated =
    boundMachineIds(otherOrders).length >= effectiveResources.machines ||
    (schedulableCrew > 0 &&
      boundOperatorIds(otherOrders).length >= schedulableCrew);
  if (resourceBusy !== null || capacitySaturated) {
    const queuedReason =
      resourceBusy !== null ? 'resource_busy' : 'phase_capacity';
    const queued = queueWorkOrder(order, queuedReason);
    const workOrders = [...gatedState.workOrders];
    workOrders[index] = queued;
    // Capacity pressure is recoverable, not a rejection: name the phase
    // boundary that frees the bound slot so a queued order can be
    // re-dispatched instead of stalling until its pause TTL cancels it. A
    // requested machine/operator that is already bound queues the order just
    // like the field tools, so one farm can build a real arbitration queue.
    return {
      state: { ...gatedState, workOrders },
      code: 'QUEUED',
      data: {
        ...queued,
        ...(resourceBusy ?? {}),
        queuedReason,
        enablingTool:
          resourceBusy === null ? 'end_phase' : 'get_action_capacity',
      },
    };
  }

  try {
    let active =
      order.status === 'paused_weather' || order.status === 'paused_operator'
        ? resumeWorkOrder(order, operatorId, gatedState.clock.ticks)
        : activateWorkOrder(
            order.status === 'reserved'
              ? order
              : reserveWorkOrder(order, machineId, operatorId),
            gatedState.clock.ticks,
            { capabilityVerdict },
          );
    let recomputedRate: number | undefined;
    if (
      publishedRateAcH !== undefined &&
      Math.abs(active.areaRateAcH - publishedRateAcH) > 1e-9
    ) {
      active = { ...active, areaRateAcH: publishedRateAcH };
      recomputedRate = publishedRateAcH;
    }
    if (
      resolvedSprayerId !== undefined &&
      active.effectData?.kind === 'spray_field' &&
      active.effectData.sprayerMachineId !== resolvedSprayerId
    ) {
      active = {
        ...active,
        effectData: {
          ...active.effectData,
          sprayerMachineId: resolvedSprayerId,
        },
      };
    }
    // Persist the REI supervisor acknowledgement on the worker/day record.
    if (reiOverrideBy !== undefined) {
      active = { ...active, reiAcknowledgedBy: reiOverrideBy };
    }
    // Persist the state-derived PPE readiness of the bound operator so the
    // order can be audited after stock is depleted at Night.
    if (machineOperation && ppeFactor < 1) {
      active = { ...active, ppeReady: true };
    }
    // Persist the attach/change binding: stamp the configured implement and
    // header on the order and the machine, and charge field-edge switch
    // time as extra travel on newly activated (not resumed) orders.
    if (
      binding.attachmentEquipmentId !== undefined ||
      binding.headerEquipmentId !== undefined
    ) {
      active = {
        ...active,
        ...(binding.attachmentEquipmentId !== undefined
          ? { configuredAttachmentId: binding.attachmentEquipmentId }
          : {}),
        ...(binding.headerEquipmentId !== undefined
          ? { configuredHeaderId: binding.headerEquipmentId }
          : {}),
      };
    }
    if (binding.attachmentEquipmentId !== undefined) {
      const implement = catalog?.equipment?.machines.find(
        (entry) => entry.id === binding.attachmentEquipmentId,
      );
      if (
        implement?.required_power_hp !== undefined &&
        implement.required_power_hp !== null &&
        active.machineId !== null
      ) {
        active = { ...active, powerUnitId: active.machineId };
      }
    }
    if (
      binding.switchKm > 0 &&
      active.status === 'active' &&
      order.status !== 'active' &&
      order.status !== 'paused_weather' &&
      order.status !== 'paused_operator'
    ) {
      active = {
        ...active,
        totalDistanceKm: active.totalDistanceKm + binding.switchKm,
        remainingDistanceKm: active.remainingDistanceKm + binding.switchKm,
        switchHoursPending: Math.min(
          MAX_SWITCH_HOURS_PENDING,
          (active.switchHoursPending ?? 0) + binding.switchHours,
        ),
      };
    }
    const workOrders = [...gatedState.workOrders];
    workOrders[index] = active;
    let machines = gatedState.machinery.machines;
    if (binding.machineStampChanged) {
      machines = machines.map((candidate) =>
        candidate.machineId === machineId
          ? {
              ...candidate,
              ...(binding.attachmentEquipmentId !== undefined
                ? { attachmentId: binding.attachmentEquipmentId }
                : {}),
              ...(binding.headerEquipmentId !== undefined
                ? { headerId: binding.headerEquipmentId }
                : {}),
              configure: {
                ...(candidate.configure ?? {}),
                ...(binding.attachmentEquipmentId !== undefined
                  ? { attachmentId: binding.attachmentEquipmentId }
                  : {}),
                ...(binding.headerEquipmentId !== undefined
                  ? { headerId: binding.headerEquipmentId }
                  : {}),
              },
            }
          : candidate,
      );
    }
    return {
      state: { ...gatedState, machinery: { machines }, workOrders },
      code: 'OK',
      data: {
        ...active,
        ...(recomputedRate === undefined
          ? {}
          : { recomputedRateAcH: recomputedRate }),
        ...(ignoredPlantingCallerFlags.length > 0
          ? { ignoredArgs: ignoredPlantingCallerFlags }
          : {}),
      },
    };
  } catch (error) {
    return {
      state: gatedState,
      code: 'VALIDATION_ERROR',
      data: {
        id,
        reason: error instanceof Error ? error.message : 'invalid order state',
      },
    };
  }
}

/**
 * Published acres/hour of the implement resolved at activation. Harvest keeps
 * its header/ground-speed capacity plan, so it is excluded here.
 */
function publishedCapacityRateAcH(
  catalog: BindingCatalog | undefined,
  order: FarmState['workOrders'][number],
  machine: FarmState['machinery']['machines'][number],
  attachmentEquipmentId: string | undefined,
): number | undefined {
  if (order.operation === 'harvest') return undefined;
  const equipmentId = attachmentEquipmentId ?? machine.equipmentId;
  if (equipmentId === undefined) return undefined;
  const row = catalog?.equipment?.machines.find(
    (entry) => entry.id === equipmentId,
  );
  const rate = row?.acres_per_hour;
  return typeof rate === 'number' && Number.isFinite(rate) && rate > 0
    ? rate
    : undefined;
}

/** Catalog view the binding resolver needs for power/header validation. */
type BindingCatalog = {
  readonly equipment?: {
    readonly machines: readonly {
      readonly id: string;
      readonly capabilities: readonly string[];
      readonly kind?: string;
      readonly mount?: string;
      readonly power_hp?: number | null;
      readonly required_power_hp?: number | null;
      readonly working_width_m?: number | null;
      readonly working_speed_kph?: number | null;
      readonly acres_per_hour?: number | null;
      readonly crop_scope?: readonly string[];
    }[];
  };
};

type MachineBinding =
  | {
      readonly ok: true;
      readonly attachmentEquipmentId?: string;
      readonly headerEquipmentId?: string;
      readonly machineStampChanged: boolean;
      readonly switchKm: number;
      readonly switchHours: number;
      readonly transportWidthM: number;
      readonly transportKind?: string;
    }
  | { readonly ok: false; readonly code: string; readonly data: unknown };

/**
 * True when a catalog implement legitimately harvests a crop. Grain/small-
 * grain crops use `kind:'header'`, root crops use self-propelled
 * `kind:'specialist'` lifters, and alfalfa/cover_mix use `kind:'mower'`; all
 * publish `harvest` in capabilities and a matching `crop_scope`. This mirrors
 * the scheduler authority (`machine-capability.ts#harvestImplementCoversCrop`)
 * so both gates accept the same scoped harvest implements (F-04).
 * Incompatible implements still fail the crop gate.
 */
function harvestImplementCoversCrop(
  entry:
    | {
        readonly kind?: string;
        readonly capabilities?: readonly string[];
        readonly crop_scope?: readonly string[];
      }
    | undefined,
  cropId: string,
): boolean {
  if (entry === undefined) return false;
  if (!(entry.crop_scope ?? []).includes(cropId)) return false;
  if (!(entry.capabilities ?? []).includes('harvest')) return false;
  return (
    entry.kind === 'header' ||
    entry.kind === 'specialist' ||
    entry.kind === 'mower'
  );
}

/**
 * Resolves an optional implement/header binding for activation. Power and
 * capability mismatches raise IMPLEMENT_INCOMPATIBLE here; crop-scope
 * header checks run against the harvest crop when one is bound.
 */
function resolveMachineBinding(
  state: FarmState,
  order: FarmState['workOrders'][number],
  machine: FarmState['machinery']['machines'][number],
  input: Record<string, unknown>,
  catalog: BindingCatalog | undefined,
): MachineBinding {
  const machines = catalog?.equipment?.machines;
  const boundEquip = machine.equipmentId
    ? machines?.find((entry) => entry.id === machine.equipmentId)
    : undefined;
  const stampedAttachmentId =
    machine.attachmentId ?? machine.configure?.attachmentId;
  const stampedAttachment = stampedAttachmentId
    ? machines?.find((entry) => entry.id === stampedAttachmentId)
    : undefined;
  const stampedTractorImplement =
    stampedAttachment?.mount === 'tractor' &&
    stampedAttachment.capabilities.includes(order.operation);
  // An order created with a named implement (`tool`/`implementId`) persists it
  // as `configuredAttachmentId`. Fall back to that seam when the caller passes
  // no attachment so field-edge attach switch hours are still charged. `hand`
  // is a labour mode, not a fleet attachment, and must never resolve as one.
  const configuredAttachmentId =
    typeof order.configuredAttachmentId === 'string' &&
    order.configuredAttachmentId.length > 0 &&
    order.configuredAttachmentId.toLowerCase() !== 'hand'
      ? order.configuredAttachmentId
      : undefined;
  const attachmentArg =
    stringArgAny(input, 'attachmentId', 'attachment_id') ||
    (stampedTractorImplement &&
    order.operation !== 'transport_machine' &&
    order.operation !== 'custom_hire'
      ? stampedAttachmentId
      : undefined) ||
    (order.operation !== 'transport_machine' &&
    order.operation !== 'custom_hire'
      ? configuredAttachmentId
      : undefined) ||
    undefined;
  // Till and roll need a tractor-mounted implement: `mount: 'tractor'` plus the
  // operation capability means a bare power unit cannot claim deep-tillage or
  // crust-breaking by omitting `attachmentId`; the roller's 75 hp comes from the same row.
  const tractorImplement =
    order.operation === 'till' || order.operation === 'roll'
      ? machines?.find(
          (entry) =>
            entry.mount === 'tractor' &&
            entry.capabilities.includes(order.operation),
        )
      : undefined;
  const needsTractorImplement =
    tractorImplement !== undefined &&
    boundEquip?.capabilities.includes(order.operation) !== true;
  if (needsTractorImplement && attachmentArg === undefined) {
    return {
      ok: false,
      code: 'IMPLEMENT_INCOMPATIBLE',
      data: {
        id: order.id,
        operation: order.operation,
        reason: `attachment required for ${order.operation}`,
        ...(tractorImplement?.required_power_hp !== undefined &&
        tractorImplement.required_power_hp !== null
          ? { requiredPowerHp: tractorImplement.required_power_hp }
          : {}),
        enablingTool: 'configure_machine',
      },
    };
  }
  const headerArg =
    stringArgAny(input, 'headerId', 'header_id') ||
    (typeof order.configuredHeaderId === 'string' &&
    order.configuredHeaderId.length > 0
      ? order.configuredHeaderId
      : undefined) ||
    undefined;
  const rootHarvestCropId =
    order.operation === 'harvest' &&
    order.effectData?.kind === 'harvest_crop' &&
    (order.effectData.cropId === 'sugar_beet' ||
      order.effectData.cropId === 'potato')
      ? order.effectData.cropId
      : null;

  let attachmentEquipmentId: string | undefined;
  let attachmentRec:
    | {
        readonly capabilities: readonly string[];
        readonly required_power_hp?: number | null;
        readonly working_width_m?: number | null;
      }
    | undefined;
  if (attachmentArg !== undefined) {
    const fleetMachine = state.machinery.machines.find(
      (candidate) =>
        candidate.machineId === attachmentArg ||
        candidate.equipmentId === attachmentArg,
    );
    if (fleetMachine === undefined) {
      return {
        ok: false,
        code: 'UNKNOWN_MACHINE',
        data: { id: order.id, attachmentId: attachmentArg },
      };
    }
    attachmentEquipmentId = fleetMachine.equipmentId ?? attachmentArg;
    if (machineGrounded(fleetMachine)) {
      return {
        ok: false,
        code: 'MACHINE_OUT_OF_SERVICE',
        data: {
          id: order.id,
          machineId: fleetMachine.machineId,
          reason: 'grounded_until_serviced',
          enablingTool: 'repair_machine',
        },
      };
    }
    if (machineLaidUpForYear(fleetMachine, state.clock.yearIndex)) {
      return {
        ok: false,
        code: 'MACHINE_LAID_UP',
        data: {
          id: order.id,
          machineId: fleetMachine.machineId,
          layUpYearIndex: fleetMachine.layUpYearIndex ?? null,
          enablingTool: 'unlay_machine',
        },
      };
    }
    const found = machines?.find((entry) => entry.id === attachmentEquipmentId);
    if (machines !== undefined && found === undefined) {
      return {
        ok: false,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: {
          id: order.id,
          attachmentId: attachmentArg,
          reason: 'unknown implement',
        },
      };
    }
    // BDL-001: an explicitly bound harvest implement must cover the crop
    // itself. Owning a scoped lifter elsewhere in the fleet cannot make an
    // incompatible attachment (e.g. the beet set on a potato job) legal.
    if (
      order.operation === 'harvest' &&
      order.effectData?.kind === 'harvest_crop' &&
      found !== undefined &&
      (found.kind === 'header' || found.kind === 'specialist') &&
      !harvestImplementCoversCrop(found, order.effectData.cropId)
    ) {
      return {
        ok: false,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: {
          id: order.id,
          attachmentId: attachmentEquipmentId,
          cropId: order.effectData.cropId,
          reason: 'bound harvest implement does not cover this crop',
          enablingTool: 'configure_machine',
        },
      };
    }
    attachmentRec = found;
  }

  let headerRec:
    | {
        readonly id: string;
        readonly kind?: string;
        readonly mount?: string | null;
        readonly crop_scope?: readonly string[];
      }
    | undefined;
  if (headerArg !== undefined) {
    // The header must be an owned, delivered fleet record just like an
    // attachment: resolving only the catalog row lets a harvest order bind a
    // header that was never purchased or delivered (CH-01).
    const headerFleetMachine = state.machinery.machines.find(
      (candidate) =>
        candidate.machineId === headerArg ||
        candidate.equipmentId === headerArg,
    );
    if (headerFleetMachine === undefined) {
      return {
        ok: false,
        code: 'UNKNOWN_MACHINE',
        data: {
          id: order.id,
          headerId: headerArg,
          reason: 'header is not owned',
          enablingTool: 'buy_machine',
        },
      };
    }
    if (
      headerFleetMachine.condition <= 0 ||
      headerFleetMachine.outOfService === true ||
      machineGrounded(headerFleetMachine)
    ) {
      return {
        ok: false,
        code: 'MACHINE_OUT_OF_SERVICE',
        data: {
          id: order.id,
          machineId: headerFleetMachine.machineId,
          headerId: headerArg,
          reason: 'grounded_until_serviced',
          enablingTool: 'repair_machine',
          condition: headerFleetMachine.condition,
        },
      };
    }
    if (machineLaidUpForYear(headerFleetMachine, state.clock.yearIndex)) {
      return {
        ok: false,
        code: 'MACHINE_LAID_UP',
        data: {
          id: order.id,
          machineId: headerFleetMachine.machineId,
          headerId: headerArg,
          layUpYearIndex: headerFleetMachine.layUpYearIndex ?? null,
          enablingTool: 'unlay_machine',
        },
      };
    }
    if (
      !machineDelivered(
        headerFleetMachine,
        state.clock.yearIndex,
        state.clock.day,
      )
    ) {
      return {
        ok: false,
        code: 'MACHINE_NOT_DELIVERED',
        data: {
          id: order.id,
          machineId: headerFleetMachine.machineId,
          headerId: headerArg,
          availableDay: headerFleetMachine.availableDay ?? null,
          availableYearIndex: headerFleetMachine.availableYearIndex ?? null,
          enablingTool: 'buy_machine',
        },
      };
    }
    const headerEquipmentId = headerFleetMachine.equipmentId ?? headerArg;
    const found = machines?.find((entry) => entry.id === headerEquipmentId);
    if (machines !== undefined && found === undefined) {
      return {
        ok: false,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: { id: order.id, headerId: headerArg, reason: 'unknown header' },
      };
    }
    const harvestCropId =
      order.effectData?.kind === 'harvest_crop'
        ? order.effectData.cropId
        : null;
    const rootHarvestBinding =
      found !== undefined &&
      order.operation === 'harvest' &&
      harvestCropId !== null &&
      harvestImplementCoversCrop(found, harvestCropId);
    if (
      found !== undefined &&
      found.kind !== undefined &&
      found.kind !== 'header' &&
      !rootHarvestBinding
    ) {
      return {
        ok: false,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: { id: order.id, headerId: headerArg, reason: 'not a header' },
      };
    }
    headerRec = found;
    if (
      found !== undefined &&
      order.effectData?.kind === 'harvest_crop' &&
      !headerCoversCrop(found.crop_scope ?? [], order.effectData.cropId)
    ) {
      return {
        ok: false,
        code: 'IMPLEMENT_INCOMPATIBLE',
        data: {
          id: order.id,
          headerId: found.id,
          cropId: order.effectData.cropId,
          reason: 'header crop scope does not cover this crop',
        },
      };
    }
  } else if (
    rootHarvestCropId !== null &&
    machine.headerId === undefined &&
    machine.configure?.headerId === undefined &&
    machines !== undefined &&
    !state.machinery.machines.some((owned) =>
      harvestImplementCoversCrop(
        owned.equipmentId === undefined
          ? undefined
          : machines.find((entry) => entry.id === owned.equipmentId),
        rootHarvestCropId,
      ),
    )
  ) {
    return {
      ok: false,
      code: 'IMPLEMENT_INCOMPATIBLE',
      data: {
        id: order.id,
        cropId: rootHarvestCropId,
        reason:
          'root-crop harvest requires an owned scoped lifter or a bound header',
        enablingTool: 'buy_machine',
      },
    };
  }

  const check: ConfigureCheck = checkMachineConfigure({
    powerHp: boundEquip?.power_hp ?? null,
    requiredPowerHp: attachmentRec?.required_power_hp ?? null,
    implementCapabilities: attachmentRec?.capabilities,
    operation: order.operation,
    currentAttachmentId:
      machine.attachmentId ?? machine.configure?.attachmentId,
    currentHeaderId: machine.headerId ?? machine.configure?.headerId,
    nextAttachmentId: attachmentEquipmentId,
    nextHeaderId: headerRec?.id,
    switchTravelKmh:
      machines === undefined
        ? undefined
        : travelSpeedKphFor(machine.equipmentId, { machines }),
    headerMount: headerRec?.mount,
    powerUnitKind: boundEquip?.kind,
    ...(attachmentRec?.suitableConstructTasks === undefined
      ? {}
      : {
          suitableConstructTasks:
            attachmentRec.suitableConstructTasks as readonly ConstructSubTask[],
        }),
  });
  if (!check.ok) {
    return {
      ok: false,
      code: check.code,
      data: {
        id: order.id,
        reason: check.reason,
        ...(check.requiredPowerHp === undefined
          ? {}
          : {
              requiredPowerHp: check.requiredPowerHp,
              offeredPowerHp: check.offeredPowerHp ?? null,
            }),
      },
    };
  }
  return {
    ok: true,
    ...(attachmentEquipmentId !== undefined ? { attachmentEquipmentId } : {}),
    ...(headerRec?.id !== undefined ? { headerEquipmentId: headerRec.id } : {}),
    machineStampChanged: check.attachChanged || check.headerChanged,
    switchKm: check.switchKm,
    switchHours: check.switchHours,
    transportWidthM:
      attachmentRec?.working_width_m ??
      boundEquip?.working_width_m ??
      DEFAULT_TRANSPORT_WIDTH_M,
    ...(boundEquip?.kind !== undefined
      ? { transportKind: boundEquip.kind }
      : {}),
  };
}
