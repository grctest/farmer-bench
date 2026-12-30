/** Activates and resumes work orders after binding machine and operator resources. */
import {
  isRowCrop,
  MIN_WEED_SEEDBANK_FOR_PASS,
  reiEntryBlocked,
  reiOverrideConsequence,
  weedPassTimingOutcome,
  weedStageFromSeedbank,
  weedToolForOrder,
} from '../engine/application-constraints.ts';
import { axleLimitLb } from '../engine/calibrated-livestock.ts';
import { recordViolation } from '../engine/compliance.ts';
import { cropOrdinal } from '../engine/crop-operations.ts';
import {
  DEFAULT_BUSHEL_WEIGHT_LB,
  truckCapacityBu,
} from '../engine/elevator.ts';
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
  lowFuelReserveObservation,
  machineDelivered,
  machineGrounded,
  machineLaidUpForYear,
  travelSpeedKphFor,
} from '../engine/machinery.ts';
import { workOrderFuelBurnL } from '../engine/machinery-system.ts';
import { calendarMonthForCropYearDay } from '../engine/manure-management.ts';
import { evaluateWorkSafety } from '../engine/safety.ts';
import {
  type CapacityResources,
  capacityResourcesForState,
  crewSlotsAfterReserves,
  DEFAULT_CAPACITY_RESOURCES,
  ownerHoursAfterBinding,
  phaseCapacity,
  resolveOverheadReserveHours,
} from '../engine/scheduler/capacity.ts';
import {
  FIELD_WORK_MIN_SKILL,
  HAUL_MIN_SKILL,
  haulComplianceVerdict,
  operatorQualifiedForOperation,
  SPECIALTY_FOR_OPERATION,
  SPRAY_REQUIRED_CERTIFICATION,
  WPS_REQUIRED_CERTIFICATION,
} from '../engine/scheduler/index.ts';
import {
  type MachineCapabilityVerdict,
  machineCapabilityVerdict,
} from '../engine/scheduler/machine-capability.ts';
import {
  activateWorkOrder,
  boundAttachmentIds,
  boundMachineIds,
  boundOperatorIds,
  MAX_SWITCH_HOURS_PENDING,
  queueWorkOrder,
  reserveWorkOrder,
  resumeWorkOrder,
  type WorkOrderState,
} from '../engine/scheduler/work-orders.ts';
import {
  plantingBlocked,
  postStewardshipFine,
  programmeIdForContract,
  seedSkuGateMet,
} from '../engine/specialty-contracts.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  cdlGateForHaul,
  FARM_CDL_EXEMPT_MILES,
  haulDistanceKmForDest,
} from '../engine/task-assignments.ts';
import { ROLL_WINDOW_DAYS } from '../engine/timing-curves.ts';
import { ownerWellbeingScore } from '../engine/wellbeing-system.ts';
import {
  equipmentOperationSafetyGate,
  WORKER_SPECIALTIES,
  workerCommittedToSprayDuty,
} from '../engine/workforce.ts';
import {
  foulingFuelUpliftPct,
  implementCleaningGate,
  implementFoulingPct,
} from './registry/machinery-logistics.ts';
import {
  asRecord,
  stringArgAny,
  type ToolInvocationResult,
} from './registry-types.ts';
import { checkStandardSprayBlocks } from './work-order-label-checks.ts';
import { sprayLegalContextWithBuffer } from './work-order-planning.ts';

/**
 * Axles on the standard grain truck used by the delivery path.
 * Purpose: converts a published spring axle limit into a per-load bushel cap.
 * Owner: tools work-order activation. Sync: pair with `DEFAULT_BUSHEL_WEIGHT_LB`
 * and `truckCapacityBu`; a different rig needs its own published axle count.
 */
const GRAIN_TRUCK_AXLES = 3;

/**
 * Hours of work the fuel pre-flight must cover before an order may start.
 * Purpose: proves the tank can fund a real first session above the reserve
 * floor without refusing multi-phase orders that refuel between phases.
 * Owner: tools work-order activation. Sync: the reserve and burn rate come
 * from `engine/machinery.ts`, never from caller-supplied economics.
 */
const FUEL_PREFLIGHT_SESSION_HOURS = 1;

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
  // A muster order is settled by its herd-work session, so it binds an
  // operator only; the machine-centric preflight below does not apply.
  if (order.operation === 'herd_work') {
    const operatorId =
      order.operatorId ??
      stringArgAny(input, 'operatorId', 'operator', 'operator_id');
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
      // A queued order with no machine/operator binding is genuinely unbound:
      // let the caller bind it instead of returning a no-op OK (F06).
      order.status === 'active' ||
        (order.status === 'reserved' && order.machineId !== null) ||
        (order.status === 'queued' &&
          order.machineId !== null &&
          order.operatorId !== null),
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
  if (operatorId === 'W-owner') {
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
          data: { operatorId, fatigue: wellbeing.fatigue, wellbeing: score },
        };
      }
    }
    const projectedHours = ownerHoursAfterBinding(state);
    if (projectedHours > OWNER_OPERATOR_BANDS.maxHoursPerDay) {
      return {
        state,
        code: 'OWNER_HOURS_EXCEEDED',
        data: {
          operatorId,
          projectedHours,
          maxHoursPerDay: OWNER_OPERATOR_BANDS.maxHoursPerDay,
          overtimeMultiplier: OWNER_OPERATOR_BANDS.overtimeMultiplier,
          enablingTool: 'end_day',
        },
      };
    }
  }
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
      // inside the published shift band; `end_day` clears the seam at Night.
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
            enablingTool: 'end_day',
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
  // second order; the code names the roster as the thing to change.
  if (
    order.operation === 'spray' &&
    workerCommittedToSprayDuty(state, operatorId)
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
  // The engine qualification predicate is authoritative at binding too: a
  // proposed order must not be reserved by a hand who lacks the operation's
  // published specialty or skill floor before the next tick re-checks it.
  if (
    !operatorQualifiedForOperation(state, operatorId, order.operation, order)
  ) {
    const requiredSpecialty = SPECIALTY_FOR_OPERATION[order.operation];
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
    SPECIALTY_FOR_OPERATION[order.operation] === 'machine_operator';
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
  // CDL/roadside gate: hauling past the farm exemption distance needs a CDL driver,
  // enforced for hires and owner alike. Distance derives from the persisted order
  // destination, never caller `distanceKm`, so the exemption cannot be forged.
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
    // Spring-frost axle limit: a full grain truck exceeds the published per-axle
    // cap in months 2-4. A `hauling` hire is recorded only and never reaches
    // this delivery gate; real grain hauls must use a lighter load or the
    // farm-exemption path.
    if (order.effectData?.kind === 'haul_grain') {
      const month = calendarMonthForCropYearDay(state.clock.day);
      const axleLimit = axleLimitLb(month);
      if (axleLimit !== null) {
        const loadBu = Math.min(order.effectData.bushels, truckCapacityBu());
        const perAxleLb = Math.ceil(
          (loadBu * DEFAULT_BUSHEL_WEIGHT_LB) / GRAIN_TRUCK_AXLES,
        );
        if (perAxleLb > axleLimit) {
          const maxBu = Math.floor(
            (axleLimit * GRAIN_TRUCK_AXLES) / DEFAULT_BUSHEL_WEIGHT_LB,
          );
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
  // SKU-licence gate: planting saved patented-trait seed is licence-blocked (flag
  // form mirrors PLANTING_BLOCKED, lapsed named lot LICENSE_REQUIRED; refusal shape
  // mirrors NOT_CERTIFIED with code + identifying data).
  if (order.operation === 'plant') {
    if (
      plantingBlocked(
        input['usedSavedTraitSeed'] === true ||
          input['savedTraitSeed'] === true,
      )
    ) {
      return {
        state,
        code: 'PLANTING_BLOCKED',
        data: {
          id,
          reason: 'saving patented trait seed is a licence breach',
        },
      };
    }
    const plantEffect =
      order.effectData?.kind === 'plant_crop' ? order.effectData : undefined;
    const seedLotId = plantEffect?.seedLotId;
    if (seedLotId !== undefined) {
      const lot = state.inventory.find(
        (candidate) => candidate.id === seedLotId,
      );
      if (lot?.seedLot?.traitLicensed === false) {
        const fined = postStewardshipFine(state, state.clock, true);
        return {
          state: fined.state,
          code: 'LICENSE_REQUIRED',
          data: {
            id,
            seedLotId,
            fineCents: fined.audit.fineCents,
            reason: 'saving patented trait seed is a licence breach',
          },
        };
      }
      const skuId = lot?.productId ?? lot?.seedLot?.lotKey;
      if (
        !seedSkuGateMet(
          programmeIdForContract(state, plantEffect?.contractId),
          skuId,
        )
      ) {
        return {
          state,
          code: 'UNKNOWN_PRODUCT',
          data: {
            id,
            seedLotId,
            seedSkuId: skuId ?? '',
            reason: 'seed SKU is not approved for the signed programme',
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
  if (
    order.operation === 'spray' &&
    targetField !== undefined &&
    order.effectData?.kind === 'spray_field'
  ) {
    const sprayInput = asRecord(args);
    const legal = sprayLegalContextWithBuffer(
      sprayInput,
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
      return {
        state,
        code: 'LABEL_VIOLATION',
        data: {
          id,
          blocks: standardBlocks.blocks.map((block) => ({ ...block })),
        },
      };
    }
  }
  let gatedState = state;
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
    if (!supervisorOverride) {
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
    const consequence = reiOverrideConsequence(overrideId ?? 'supervisor');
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
    const toolIsHoe =
      weedToolForOrder(state, {
        machineId: machine.machineId,
        ...(order.configuredAttachmentId === undefined
          ? {}
          : { configuredAttachmentId: order.configuredAttachmentId }),
        ...(binding.attachmentEquipmentId === undefined
          ? {}
          : { attachmentEquipmentId: binding.attachmentEquipmentId }),
      }) === 'hoe';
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
          },
        };
      }
      const cropStage = targetField.cropStand?.stage;
      const timing = weedPassTimingOutcome({
        ...(cropStage === undefined ? {} : { cropStage }),
        ...(rowSpacingM === undefined ? {} : { rowSpacingM }),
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
      binding.attachmentEquipmentId === undefined
        ? {}
        : { attachmentId: binding.attachmentEquipmentId },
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
    const usableL = lowFuelReserveObservation(machine).usableL;
    const fullOrderHours =
      order.areaRateAcH > 0 ? order.acres / order.areaRateAcH : 1;
    const sessionHours = Math.max(
      0,
      Math.min(fullOrderHours, FUEL_PREFLIGHT_SESSION_HOURS),
    );
    const projectedBurnL = workOrderFuelBurnL({
      state,
      machineId,
      operation: order.operation,
      hours: sessionHours,
      clock: state.clock,
      fieldId: order.fieldId,
      trafficOverride: order.trafficOverride === true,
      effectData: order.effectData,
    });
    const fouledBurnL = projectedBurnL * (1 + foulingFuelUpliftPct(foulingPct));
    if (fouledBurnL > usableL + 1e-9) {
      return {
        state,
        code: 'FUEL_RESERVE_INSUFFICIENT',
        data: {
          id,
          machineId,
          requiredL: fouledBurnL,
          usableL,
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
  const effectiveCrew = Math.max(effectiveResources.crew, 1 + employedCount);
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
  if (boundMachineIds(otherOrders).includes(machineId)) {
    return { state: gatedState, code: 'MACHINE_BUSY', data: { machineId } };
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
    return {
      state: gatedState,
      code: 'MACHINE_BUSY',
      data: { attachmentId: busyAttachment, workOrderId: busyOrder?.id },
    };
  }
  if (boundOperatorIds(otherOrders).includes(operatorId)) {
    return { state: gatedState, code: 'OPERATOR_BUSY', data: { operatorId } };
  }
  // A zero productive-hours budget must not turn "no operator is bound" into a
  // saturated crew: `0 >= 0` would queue every order even when machine and operator
  // are free. Only a positive budget saturates; the reserve gate is hour math.
  if (
    boundMachineIds(otherOrders).length >= effectiveResources.machines ||
    (schedulableCrew > 0 &&
      boundOperatorIds(otherOrders).length >= schedulableCrew)
  ) {
    const queued = queueWorkOrder(order, 'phase_capacity');
    const workOrders = [...gatedState.workOrders];
    workOrders[index] = queued;
    // Capacity pressure is recoverable, not a rejection: name the phase
    // boundary that frees the bound slot so a queued plant/harvest order can
    // be re-dispatched instead of stalling until its pause TTL cancels it.
    return {
      state: { ...gatedState, workOrders },
      code: 'OK',
      data: {
        ...queued,
        queuedReason: 'phase_capacity',
        enablingTool: 'end_phase',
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
      data: active,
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
 * grain crops use `kind:'header'`, while root crops use self-propelled
 * `kind:'specialist'` lifters; both publish `harvest` in capabilities and a
 * matching `crop_scope`. Incompatible implements still fail the crop gate.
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
  return entry.kind === 'header' || entry.kind === 'specialist';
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
  const attachmentArg =
    stringArgAny(input, 'attachmentId', 'attachment_id') ||
    (stampedTractorImplement &&
    order.operation !== 'transport_machine' &&
    order.operation !== 'custom_hire'
      ? stampedAttachmentId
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
  const headerArg = stringArgAny(input, 'headerId', 'header_id') || undefined;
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
    const found = machines?.find((entry) => entry.id === headerArg);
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
  });
  if (!check.ok) {
    return {
      ok: false,
      code: check.code,
      data: { id: order.id, reason: check.reason },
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
