/** Defines agent tools for creating, inspecting, and resuming scheduled work. */

import { errorMessage } from '../../core/errors.ts';
import { APIARY_CHORE_PHASE_CAP } from '../../engine/apiary-gates.ts';
import { PHASES } from '../../engine/clock.ts';
import { contractorWeekCapacityForState } from '../../engine/contractor-capacity.ts';
import { ORG_OWNER_ID } from '../../engine/delegation.ts';
import { applyEffects } from '../../engine/effects.ts';
import {
  HERD_CHORE_OVERTIME_HOURS,
  HERD_CHORE_PHASE_CAP,
  herdChoreOvertimeCostCents,
  herdWorkFor,
  phaseCrewHoursUsedForState,
} from '../../engine/herd-work.ts';
import { reverseSeedSettlementForWorkOrder } from '../../engine/input-market.ts';
import { sprayPPEStocked } from '../../engine/labour-compliance.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  dayOrdinal,
  FUEL_TANK_RESERVE_L,
  implementFoulingPct,
  lowFuelReserveObservation,
  machineGrounded,
  machineLaidUpForYear,
  machineLayUpWindowForState,
} from '../../engine/machinery.ts';
import { workOrderPreflightFuelL } from '../../engine/machinery-system.ts';
import { autoResumeAllowed } from '../../engine/operational-rule-helpers.ts';
import { withAutoRecordedWorkOrders } from '../../engine/operations-log.ts';
import { planOperation } from '../../engine/physics.ts';
import {
  availableSlotsFor,
  bindingConstraintForCapacity,
  CHORE_RESERVE_OPT_IN_KEY,
  capacityResourcesForState,
  capacityTruthView,
  capacityWithChoreReserve,
  choreReserveHours,
  crewSlotsAfterReserves,
  DEFAULT_CAPACITY_RESOURCES,
  overheadReserveHoursForState,
  ownerHoursForState,
  parlorHoursForState,
  phaseCapacity,
  reservePhaseShareHours,
  resolveOverheadReserveHours,
} from '../../engine/scheduler/capacity.ts';
import {
  AUTO_CANCEL_PAUSED_DAYS,
  applyResumeCancel,
  autoResumeDecision,
  autoResumePlan,
  clearResumeConditions,
  createResumeTelemetry,
  isPaused,
  isPausedKind,
  overdueDays,
  pausedDays,
  pausedKindForReason,
  predictedClearTick,
  recordPriorityOverride,
  recordResume,
  reorderWorkOrder,
  resumeWindowOpen,
  schedulerFairnessSummary,
  setResumeConditions,
  sortPausedOrdersForResume,
} from '../../engine/scheduler/carry-over.ts';
import {
  boundTruckSlots,
  nightResumeContextFor,
  observedConditionsForOrder,
  operatorQualifiedForOperation,
} from '../../engine/scheduler/index.ts';
import { machineCapabilityVerdict } from '../../engine/scheduler/machine-capability.ts';
import {
  activateWorkOrder,
  advanceWorkOrder,
  allocateWorkOrderId,
  cancelWorkOrder,
  completeWorkOrder,
  createWorkOrder,
  isTerminalWorkOrderStatus,
  pauseWorkOrder,
  reserveWorkOrder,
  resumeWorkOrder,
  WORK_ORDER_OPERATIONS,
  type WorkOrderState,
  workOrderCoverageView,
} from '../../engine/scheduler/work-orders.ts';
import { soilTrafficabilityReason } from '../../engine/soil.ts';
import {
  MACHINE_PHYSICS_BOUNDS,
  VERIFY_CHECK_KINDS,
  type VerifyCheckKind,
} from '../../engine/state/foundation-seams.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  appendInstructionAudit,
  choreHoursByOperatorForState,
  nextAuditId,
  scoreWorkInstruction,
} from '../../engine/task-assignments.ts';
import { replantFeasibleForDay } from '../../engine/timing-curves.ts';
import { restoreTransplantBatchAfterAbandonedPlanting } from '../../engine/transplants.ts';
import {
  calibrationOverdueForMachine,
  checkKindForOperation,
  evaluateVerificationCheck,
  recordVerificationOutcome,
  VERIFY_CHECK_OPERATIONS,
  VERIFY_MIN_CONDITION,
  verificationEvidenceForState,
  verificationOutcomeFor,
  verificationResourcesForOrder,
} from '../../engine/verification.ts';
import { dailyWeather } from '../../engine/weather.ts';
import { ownerStatusPayload } from '../../engine/wellbeing-system.ts';
import {
  observedWorkWindow,
  workWindowGate,
} from '../../engine/work-windows.ts';
import {
  dutyHoursRequestedForState,
  dutyHoursReservedForState,
} from '../../engine/workforce.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
  type ToolInvocationResult,
} from '../registry-types.ts';
import {
  activateOperationWorkOrder,
  createFertilizerWorkOrder,
  createOperationWorkOrder,
} from '../registry-work-orders.ts';
import {
  sprayBillPricing,
  withActivationView,
} from '../work-order-planning.ts';
import { sprayThresholdBlock } from './field-work-resistance.ts';
import {
  missingRecordFindings,
  priceMissingRecord,
} from './scheduler-verification.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';

/**
 * Work-order id acceptance: canonical `id` plus the alias spellings the
 * boundary mirrors (`workOrderId`/`orderId`) and the legacy snake_case form.
 * `anyOf` keeps each branch self-contained so strict Ajv can compile it.
 */
const WORK_ORDER_ID_PROPERTIES = {
  id: { type: 'string', minLength: 1 },
  workOrderId: { type: 'string', minLength: 1 },
  work_order_id: { type: 'string', minLength: 1 },
  orderId: { type: 'string', minLength: 1 },
} as const;

const WORK_ORDER_ID_ANY_OF = {
  anyOf: [
    { required: ['id'], properties: { id: WORK_ORDER_ID_PROPERTIES.id } },
    {
      required: ['workOrderId'],
      properties: { workOrderId: WORK_ORDER_ID_PROPERTIES.workOrderId },
    },
    {
      required: ['work_order_id'],
      properties: { work_order_id: WORK_ORDER_ID_PROPERTIES.work_order_id },
    },
    {
      required: ['orderId'],
      properties: { orderId: WORK_ORDER_ID_PROPERTIES.orderId },
    },
  ],
} as const;

function resumeForecastForOrder(
  state: FarmState,
  order: WorkOrderState,
  seed: string,
): readonly {
  readonly tick: number;
  readonly observed: {
    readonly soilTempC: number;
    readonly soilMoistureMm: number;
    readonly windMps: number;
    readonly rainNextTicks: number;
  };
}[] {
  const field = state.fields.find(
    (candidate) => candidate.id === order.fieldId,
  );
  const soilTempC = field?.soil.temperatureC ?? 10;
  const soilMoistureMm = field?.soil.waterMm ?? 0;
  const startOrdinal = dayOrdinal(state.clock.yearIndex, state.clock.day);
  const weather = Array.from({ length: 7 }, (_, offset) => {
    const ordinal = startOrdinal + offset;
    const day = ((ordinal - 1) % 365) + 1;
    return dailyWeather(seed, day);
  });
  return weather.map((wx, index) => ({
    tick: index,
    observed: {
      soilTempC,
      soilMoistureMm:
        soilMoistureMm +
        weather
          .slice(0, index + 1)
          .reduce((total, entry) => total + entry.precipMm, 0),
      windMps: wx.windMs,
      rainNextTicks: weather
        .slice(index + 1)
        .reduce((total, entry) => total + entry.precipMm, 0),
    },
  }));
}

// @lat: [[tool-catalog#Tool catalog#Field and animals#Field work and scheduling]]
// @lat: [[machinery-labor#Machinery, labor, and stores#Worker skill, authority, and standing rosters#Scheduler capacity and state invariants]]
/** Shared scheduler tool entries constant used across scheduler calculations. */
/** Tags the newly created work order with the conservation practice it evidences. */
function tagCreatedWorkOrderPractice(
  result: ToolInvocationResult,
  practice: string,
): ToolInvocationResult {
  if (practice === '' || result.code !== 'OK') return result;
  const data = asRecord(result.data);
  const orderId = data['id'];
  if (typeof orderId !== 'string' || orderId.length === 0) return result;
  return {
    ...result,
    state: {
      ...result.state,
      workOrders: result.state.workOrders.map((order) =>
        order.id === orderId ? { ...order, practice } : order,
      ),
    },
  };
}

export const schedulerToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 9,
    tool: {
      name: 'get_action_capacity',
      domain: 'scheduler',
      action: 'capacity',
      phase: '*',
      description:
        'Return current phase capacity. `crewHours` and `phaseCrewHours` are raw phase crew hours after the milking share only; `availableCrewHours` is the post-reserve usable crew-hour budget. `daylightHours`, `fieldHours` and the four-phase `phases` table publish the same daylight window the scheduler enforces, so a binding outside daylight is visible before activation. `schedulableCrew` and `schedulableBindableCrew` are free operator slots after the reserve and bound operators, `schedulableMachines` is machines minus bound machines, and `truckSlotsFree` is trucks minus bound truck slots; `dispatchSlots` is the binding crew/machine slot count dispatch can bind now.',
      invoke: (state, _args, context) => {
        let resources = capacityResourcesForState(
          state,
          context?.capacityResources ?? DEFAULT_CAPACITY_RESOURCES,
          context?.catalog?.equipment,
        );
        const choreReserveEnabled =
          state.runConfig?.choreReserveEnabled ??
          process.env[CHORE_RESERVE_OPT_IN_KEY] === '1';
        const choreHours = choreReserveHours(state);
        if (choreReserveEnabled && choreHours > 0) {
          resources = capacityWithChoreReserve(
            resources,
            state,
            context?.catalog?.equipment,
          );
        }
        const capacity = phaseCapacity(state.clock, resources);
        const reserve = resolveOverheadReserveHours(state, resources);
        const milkingHoursReserved = reservePhaseShareHours(
          parlorHoursForState(state),
          capacity.windowHours,
        );
        const effectiveCrew = resources.crew ?? 1;
        const crewAfterReserve = crewSlotsAfterReserves(
          state,
          capacity,
          effectiveCrew,
          reserve,
        );
        const boundMachines = new Set(
          state.workOrders
            .filter(
              (order) =>
                order.machineId !== null &&
                (order.status === 'reserved' ||
                  order.status === 'active' ||
                  order.status === 'paused_weather' ||
                  order.status === 'paused_operator' ||
                  order.status === 'paused_zone_blocked'),
            )
            .map((order) => order.machineId),
        );
        const boundOperators = new Set(
          state.workOrders
            .filter(
              (order) =>
                order.operatorId !== null &&
                (order.status === 'reserved' ||
                  order.status === 'active' ||
                  order.status === 'paused_operator'),
            )
            .map((order) => order.operatorId),
        );
        const truckSlotsBound = boundTruckSlots(state.workOrders, state);
        const operatorPool = [
          ORG_OWNER_ID,
          ...(state.labour?.workers ?? [])
            .filter((worker) => worker.employed)
            .map((worker) => worker.id),
        ];
        const qualifiedCrewByOperation = Object.fromEntries(
          WORK_ORDER_OPERATIONS.map((operation) => [
            operation,
            operatorPool.filter((operatorId) =>
              operatorQualifiedForOperation(state, operatorId, operation),
            ).length,
          ]),
        );
        const layUpWindow = machineLayUpWindowForState(
          state,
          typeof context?.seed === 'string' ? context.seed : 'farmbench',
        );
        const laidUpMachines = state.machinery.machines.filter((machine) =>
          machineLaidUpForYear(machine, state.clock.yearIndex),
        ).length;
        const groundedMachines = state.machinery.machines.filter((machine) =>
          machineGrounded(machine),
        ).length;
        const outOfServiceMachines = state.machinery.machines.filter(
          (machine) => machine.outOfService === true,
        ).length;
        const queued = state.workOrders.filter(
          (order) => order.status === 'queued',
        ).length;
        const pausedWeather = state.workOrders.filter(
          (order) => order.status === 'paused_weather',
        ).length;
        const active = state.workOrders.filter(
          (order) => order.status === 'active',
        ).length;
        // Per-order governing constraint readout: the same machine capability
        // verdict and slot resolution dispatch runs, named for the agent.
        // A fuel-buffer constraint names the enabling `refuel` tool.
        const governingConstraints = state.workOrders
          .filter(
            (order) =>
              order.status === 'queued' ||
              order.status === 'reserved' ||
              order.status === 'active' ||
              order.status.startsWith('paused_'),
          )
          .map((order) => {
            const machine =
              order.machineId === null
                ? undefined
                : state.machinery.machines.find(
                    (candidate) => candidate.machineId === order.machineId,
                  );
            if (machine === undefined) {
              return {
                orderId: order.id,
                status: order.status,
                machineId: null,
                governingConstraint: null,
                enablingTool: null,
              };
            }
            const verdict = machineCapabilityVerdict(
              state,
              order,
              machine,
              context?.catalog?.equipment,
            );
            const constraint =
              capacityTruthView(state, context?.catalog?.equipment, {
                order,
                verdict,
              }).governingConstraint ?? null;
            return {
              orderId: order.id,
              status: order.status,
              machineId: machine.machineId,
              governingConstraint: constraint,
              enablingTool:
                constraint?.kind === 'fuel-buffer' ? 'refuel' : null,
            };
          });
        const fuelBuffer = {
          machinesAtReserve: state.machinery.machines
            .filter((machine) => machine.fuelTankL !== undefined)
            .map((machine) => ({
              machineId: machine.machineId,
              observation: lowFuelReserveObservation(machine),
            }))
            .filter((row) => row.observation.lowReserve)
            .map((row) => ({
              machineId: row.machineId,
              fuelTankL: row.observation.fuelTankL,
              reserveL: row.observation.reserveL,
              usableFuelL: row.observation.usableL,
            })),
          enablingTool: 'refuel',
        };
        // Readout only: per paused order, the first forecast tick clearing its resume gates
        // (null = no predicted clear tick), plus night-block resume telemetry and owner status.
        const pausedOrders = state.workOrders
          .filter((order) => isPaused(order))
          .map((order) => ({
            id: order.id,
            status: order.status,
            pausedDay: order.pausedDay,
            predictedClearTick: predictedClearTick(
              order,
              resumeForecastForOrder(
                state,
                order,
                typeof context?.seed === 'string' ? context.seed : 'farmbench',
              ),
            ),
          }));
        const contractorRows = contractorWeekCapacityForState(
          state,
          typeof context?.seed === 'string' ? context.seed : 'farmbench',
        );
        return {
          state,
          code: 'OK',
          data: {
            phase: state.clock.phase,
            sprayBillPricing: sprayBillPricing(state),
            windowHours: capacity.windowHours,
            daylightHours: capacity.daylightHours,
            fieldHours: capacity.fieldHours,
            overtimeHours: capacity.overtimeHours,
            nightLights: resources.nightLights === true,
            phases: PHASES.map((phase) => {
              const entry = phaseCapacity({ ...state.clock, phase }, resources);
              return {
                phase: entry.phase,
                windowHours: entry.windowHours,
                daylightHours: entry.daylightHours,
                fieldHours: entry.fieldHours,
                overtimeHours: entry.overtimeHours,
              };
            }),
            phaseCrewHours: Math.max(
              0,
              Math.round((capacity.crewHours - milkingHoursReserved) * 1000) /
                1000,
            ),
            crewHours: Math.max(
              0,
              Math.round((capacity.crewHours - milkingHoursReserved) * 1000) /
                1000,
            ),
            milkingHoursReserved,
            dutyHoursReserved: dutyHoursReservedForState(state),
            dutyHoursReservedRaw: dutyHoursRequestedForState(state),
            choreHoursReserved: choreReserveEnabled ? choreHours : 0,
            choreReservationEnabled: choreReserveEnabled,
            choreHoursByOperator: Object.fromEntries(
              choreHoursByOperatorForState(state),
            ),
            overheadReserveHours: reserve,
            overheadReserveHoursPerDay: overheadReserveHoursForState(state),
            availableCrewHours: crewAfterReserve.crewHours,
            phaseCrewHoursUsed: phaseCrewHoursUsedForState(state, state.clock),
            remainingCrewHours: Math.max(
              0,
              Math.round(
                (crewAfterReserve.crewHours -
                  phaseCrewHoursUsedForState(state, state.clock)) *
                  1000,
              ) / 1000,
            ),
            ...ownerHoursForState(state),
            crew: effectiveCrew,
            effectiveCrew,
            machines: resources.machines,
            powerUnitSlots: resources.powerUnitSlots ?? null,
            trucks: resources.trucks,
            truckSlots: resources.trucks,
            truckSlotsBound,
            truckSlotsFree: Math.max(0, resources.trucks - truckSlotsBound),
            groundedMachines,
            laidUpMachines,
            outOfServiceMachines,
            boundMachines: boundMachines.size,
            boundOperators: boundOperators.size,
            schedulableMachines: Math.max(
              0,
              resources.machines - boundMachines.size,
            ),
            schedulableCrew: Math.max(
              0,
              crewAfterReserve.slots - boundOperators.size,
            ),
            bindableCrew: resources.bindableCrew ?? effectiveCrew,
            schedulableBindableCrew:
              crewAfterReserve.crewHours > 0
                ? Math.max(
                    0,
                    (resources.bindableCrew ?? effectiveCrew) -
                      boundOperators.size,
                  )
                : 0,
            qualifiedCrewByOperation,
            dispatchSlots: availableSlotsFor(
              resources,
              boundMachines.size,
              boundOperators.size,
              crewAfterReserve.slots,
            ),
            bindingConstraint: bindingConstraintForCapacity(
              resources,
              boundMachines.size,
              boundOperators.size,
              crewAfterReserve.slots,
            ),
            layUpWindow: {
              freezing: layUpWindow.freezing,
              daysUntilFreeze: layUpWindow.daysUntilFreeze,
              freezeWindowStartDay: layUpWindow.freezeWindowStartDay,
              laidUpMachines,
            },
            apiaryChoreCapacity: {
              directCharge: true,
              note: 'bee chores mutate apiary state directly and do not bind crew slots',
              phaseCap: APIARY_CHORE_PHASE_CAP,
              choresThisPhaseByColony: Object.fromEntries(
                state.apiary
                  .filter((entry) => entry.choreCount !== undefined)
                  .map((entry) => [entry.colony.id, entry.choreCount ?? 0]),
              ),
            },
            livestockChoreCapacity: {
              directCharge: true,
              note: 'routine livestock care is immediate; intensive herd-work also consumes phase crew hours',
              phaseCap: HERD_CHORE_PHASE_CAP,
              overtimeHours: HERD_CHORE_OVERTIME_HOURS,
              overtimeCentsPerChore: herdChoreOvertimeCostCents(),
              choresThisPhaseByHerd: Object.fromEntries(
                Object.entries(herdWorkFor(state).directChores ?? {})
                  .filter(
                    ([, usage]) =>
                      usage.phaseKey ===
                      `${state.clock.yearIndex}-${state.clock.day}-${state.clock.phase}`,
                  )
                  .map(([herdId, usage]) => [herdId, usage.count]),
              ),
            },
            contractor: {
              weekIndex: contractorRows[0]?.weekIndex ?? 0,
              availableCrewDays: contractorRows.reduce(
                (total, row) => total + row.availableCrewDays,
                0,
              ),
              services: Object.fromEntries(
                contractorRows.map((row) => [
                  row.service,
                  {
                    availableCrewDays: row.availableCrewDays,
                    remainingCapacityPct: row.remainingCapacityPct,
                    quotedRateCentsPerAcre: row.quotedRateCentsPerAcre,
                  },
                ]),
              ),
              note: 'contractor crew-days are a separate regional pool booked with hire_contractor; they do not add owned machine or crew slots',
            },
            workOrders: state.workOrders.length,
            queued,
            pausedWeather,
            active,
            pausedOrders,
            governingConstraints,
            fuelBuffer,
            schedulerFairness: schedulerFairnessSummary(
              state.workOrders,
              state.extendedSystems?.resumeTelemetry,
              state.clock.ticks,
            ),
            resumeTelemetry:
              state.extendedSystems?.resumeTelemetry ?? createResumeTelemetry(),
            ownerStatus: ownerStatusPayload({
              wellbeing: state.extendedSystems?.wellbeing,
            }),
          },
        };
      },
    },
  },
  {
    order: 10,
    tool: {
      name: 'start_work_order',
      domain: 'scheduler',
      action: 'start',
      phase: 'M/A/E',
      description:
        'Create a proposed field work order. Operations include till (default), plant, fertilize, spray, harvest, stone_pick, roll, mulch and terminate_cover (both need an owned mulcher bound to a tractor; terminate_cover also accepts a forage cutter). Weed control: operation=weed with tool=weeder|hoe|hand (or an owned machine/implement id) selects a mechanical pass whose efficacy comes from the persisted weed stage; the opening fleet owns no weeder or row hoe, so acquire one first with buy_machine or lease_machine (mechanical_weeder 900,000c, row_hoe 400,000c, 0-day lead time) and check ownership with get_machinery_status. Calling operation=weed tool=weeder without an owned implement refuses with VALIDATION_ERROR, ownedImplements and enablingTool get_machinery_status. Fertilizing requires product_id and rate_lb_ac; the product must be in inventory. stone_pick removes one stone-load class and requires an owned stone_picker machine; it is refused below the crop stone ceiling. Coverage: pass zones[] or zoneId to scope the order to field zones and enable a cell coverage mask; cellM is 1, 5 or 10 (defaults to the finest resolution whose mask fits under WORK_ORDER_MASK_CELL_CAP = 100000 cells) and is ignored/rejected without zones. Masks are RLE-encoded up to WORK_ORDER_MASK_RUN_CAP = 512 merged runs, beyond which the scheduler falls back to legacy permille bands, logs a WORK_ORDER_MASK_FALLBACK notice and publishes a bounded coverageNote. Progress stays acres-exact and coverage invariants hold on every advance and zone commit.',
      inputSchema: schemaWithExtraArgs('start_work_order', 'scheduler', {
        operation: {
          type: 'string',
          enum: [...WORK_ORDER_OPERATIONS],
          description:
            'Work-order operation: till (default), plant, fertilize, spray, harvest, weed, roll, mulch (residue incorporation; needs an owned mulcher mounted on a tractor), terminate_cover (cover-crop termination; needs an owned mulcher or forage cutter), stone_pick, mow_forage, rake_forage, bale_forage, bale_straw, irrigate_run, winterise_irrigation, unload_grain, haul, transport_machine, construct, repair_tile, verify_field, custom_hire.',
        },
        practice: {
          type: 'string',
          description:
            'Optional conservation practice this order evidences (e.g. cover_crop, nutrient_management, nitrogen_management, habitat_strip); EQIP practice claims only count orders tagged with or matching the claimed practice.',
        },
        requiredAttachmentId: { type: 'string' },
        required_attachment_id: { type: 'string' },
        attachmentKind: { type: 'string' },
        attachment_kind: { type: 'string' },
        zoneId: {
          type: 'string',
          description:
            'Single management zone id to scope the order; enables coverage truth.',
        },
        zone_id: {
          type: 'string',
          description: 'Alias of zoneId.',
        },
        zones: {
          type: 'array',
          items: {
            anyOf: [
              { type: 'string' },
              {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  acres: { type: 'number' },
                },
              },
            ],
          },
          description:
            'Ordered zone ids/objects to scope the order; enables coverage truth.',
        },
        cellM: {
          type: 'integer',
          enum: [1, 5, 10],
          description:
            'Coverage mask resolution in metres (1, 5 or 10); defaults to the finest fitting grid. Requires zoneId or zones.',
        },
        cell_m: {
          type: 'integer',
          enum: [1, 5, 10],
          description: 'Alias of cellM.',
        },
        coveragePolygon: {
          type: 'array',
          minItems: 3,
          items: {
            type: 'object',
            properties: {
              xM: { type: 'number' },
              yM: { type: 'number' },
            },
          },
          description:
            'Optional field-shape polygon ({xM,yM} points) that clips the coverage mask; a complex polygon can exceed WORK_ORDER_MASK_RUN_CAP. Requires zoneId or zones.',
        },
        coverage_polygon: {
          type: 'array',
          minItems: 3,
          items: {
            type: 'object',
            properties: {
              xM: { type: 'number' },
              yM: { type: 'number' },
            },
          },
          description: 'Alias of coveragePolygon.',
        },
        depthCm: {
          type: 'number',
          minimum: 0.1,
          maximum: 20,
          description:
            'Tillage working depth in cm; the engine accepts 0-20 cm.',
        },
        passes: {
          type: 'integer',
          minimum: 1,
          maximum: 3,
          description:
            'Tillage passes; the engine accepts 1-3 and multiplies the effect.',
        },
        // Deep-rip (subsoiler) seam: distinct from the shallow seedbed depthCm
        // so a deep pass can relieve deepCompaction and extend rooting depth.
        deepDepthCm: {
          type: 'number',
          minimum: MACHINE_PHYSICS_BOUNDS.minTillDepthCm,
          maximum: MACHINE_PHYSICS_BOUNDS.maxTillDepthCm,
          description:
            'Deep-rip working depth in cm (subsoiler); 25-60 cm reaches the subsoil.',
        },
        deep_depth_cm: {
          type: 'number',
          minimum: MACHINE_PHYSICS_BOUNDS.minTillDepthCm,
          maximum: MACHINE_PHYSICS_BOUNDS.maxTillDepthCm,
          description: 'Alias of deepDepthCm.',
        },
        deepDepthMm: {
          type: 'number',
          minimum: MACHINE_PHYSICS_BOUNDS.minTillDepthCm * 10,
          maximum: MACHINE_PHYSICS_BOUNDS.maxTillDepthCm * 10,
          description: 'Deep-rip working depth in mm.',
        },
        deep_depth_mm: {
          type: 'number',
          minimum: MACHINE_PHYSICS_BOUNDS.minTillDepthCm * 10,
          maximum: MACHINE_PHYSICS_BOUNDS.maxTillDepthCm * 10,
          description: 'Alias of deepDepthMm.',
        },
        deepDepthIn: {
          type: 'number',
          minimum: 2,
          maximum: 24,
          description: 'Deep-rip working depth in inches.',
        },
        deep_depth_in: {
          type: 'number',
          minimum: 2,
          maximum: 24,
          description: 'Alias of deepDepthIn.',
        },
        shankSpacingCm: {
          type: 'number',
          minimum: MACHINE_PHYSICS_BOUNDS.minShankSpacingCm,
          maximum: MACHINE_PHYSICS_BOUNDS.maxShankSpacingCm,
          description: 'Subsoiler shank spacing in cm.',
        },
        shank_spacing_cm: {
          type: 'number',
          minimum: MACHINE_PHYSICS_BOUNDS.minShankSpacingCm,
          maximum: MACHINE_PHYSICS_BOUNDS.maxShankSpacingCm,
          description: 'Alias of shankSpacingCm.',
        },
        spacingCm: {
          type: 'number',
          minimum: MACHINE_PHYSICS_BOUNDS.minShankSpacingCm,
          maximum: MACHINE_PHYSICS_BOUNDS.maxShankSpacingCm,
          description: 'Alias of shankSpacingCm.',
        },
        spacing_cm: {
          type: 'number',
          minimum: MACHINE_PHYSICS_BOUNDS.minShankSpacingCm,
          maximum: MACHINE_PHYSICS_BOUNDS.maxShankSpacingCm,
          description: 'Alias of spacingCm.',
        },
        enterpriseId: {
          type: 'string',
          minLength: 1,
          description:
            'Originating enterprise key used for cross-enterprise queue fairness (defaults to the order domain).',
        },
        enterprise_id: {
          type: 'string',
          minLength: 1,
          description: 'Alias of enterpriseId.',
        },
        domain: {
          type: 'string',
          enum: ['crop', 'livestock', 'apiary', 'custom_hire'],
          description:
            'Enterprise domain this work order belongs to (defaults to crop).',
        },
        priority: {
          type: 'integer',
          minimum: 0,
          maximum: 100,
          description:
            'Initial queue priority; higher numbers dispatch first and can be changed with reorder_work_order.',
        },
        dueDay: {
          type: 'integer',
          minimum: 1,
          maximum: 365,
          description:
            'Crop-year day the order is due; drives the nightly overdue priority bump and cancellation.',
        },
        trafficOverride: {
          type: 'boolean',
          description:
            'Force a trafficability-blocked field, accepting the extra mud wear/fuel settlement; requires a low-ground-pressure machine.',
        },
      }),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const practice = stringArg(input, 'practice');
        const operation = stringArg(input, 'operation') || 'till';
        if (operation === 'fertilize') {
          return tagCreatedWorkOrderPractice(
            createFertilizerWorkOrder(state, args, context),
            practice,
          );
        }
        // Published implement capacity must reach the public work-order tool,
        // not only direct engine callers; otherwise a caller-supplied 6 m width
        // silently doubles a 3 m subsoiler's acres/hour.
        const created = createOperationWorkOrder(
          state,
          operation,
          args,
          undefined,
          {
            ...(context?.catalog?.equipment === undefined
              ? {}
              : { equipment: context.catalog.equipment }),
          },
        );
        if (created.code !== 'OK') return created;
        const createdData = asRecord(created.data);
        const orderId = createdData['id'];
        if (typeof orderId !== 'string' || orderId.length === 0) return created;
        // A generic proposal is not queued by any tick: name the enabling tool
        // so an agent never watches a `proposed` order sit at zero progress.
        const tagged = tagCreatedWorkOrderPractice(created, practice);
        return withActivationView(
          tagged,
          tagged.state,
          orderId,
          createdData['status'] === 'proposed'
            ? 'activate_work_order'
            : undefined,
        );
      },
    },
  },
  {
    order: 12,
    tool: {
      name: 'activate_work_order',
      domain: 'scheduler',
      action: 'activate',
      phase: 'M/A/E',
      description:
        'Bind an owned machine and available operator to activate or resume a work order.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const workOrderId = stringArgAny(
          input,
          'workOrderId',
          'work_order_id',
          'id',
          'orderId',
        );
        const paused = state.workOrders.find(
          (order) => order.id === workOrderId && isPaused(order),
        );
        if (paused !== undefined) {
          if (
            paused.operation === 'spray' &&
            paused.effectData?.kind === 'spray_field'
          ) {
            const thresholdBlocked = sprayThresholdBlock(
              state,
              paused.fieldId,
              paused.effectData.productId,
              paused.zones?.map((zone) => zone.id),
            );
            if (thresholdBlocked !== null) {
              return {
                state,
                code: thresholdBlocked.code,
                data: { workOrderId, ...thresholdBlocked.data },
              };
            }
          }
          const decision = autoResumeDecision(
            paused,
            resumeContextFor(state, paused, resumeSeed(context)),
          );
          if (decision.action !== 'resume') {
            if (decision.action === 'cancel') {
              const cancelled = applyResumeCancel(
                state,
                paused,
                decision.reason,
                state.clock,
                decision.sunkCostCents,
              );
              return {
                state: cancelled,
                code: 'WEATHER_WINDOW_CLOSED',
                data: {
                  workOrderId,
                  action: 'cancel',
                  reason: decision.reason,
                  sunkCostCents: decision.sunkCostCents,
                  ...(() => {
                    const field = state.fields.find(
                      (candidate) => candidate.id === paused.fieldId,
                    );
                    return field === undefined
                      ? {}
                      : {
                          fieldId: field.id,
                          soilTrafficBlock: soilTrafficabilityReason(
                            field.soil,
                          ),
                        };
                  })(),
                },
              };
            }
            return {
              state,
              code: decision.code,
              data: {
                workOrderId,
                action: decision.action,
                reason: decision.reason,
              },
            };
          }
        }
        const requestedMachineId = stringArgAny(
          input,
          'machineId',
          'machine_id',
        );
        const boundMachineId =
          requestedMachineId.length > 0
            ? requestedMachineId
            : (paused?.machineId ??
              state.workOrders.find((order) => order.id === workOrderId)
                ?.machineId ??
              '');
        const activationState = machineUnlayStateForActivation(
          state,
          boundMachineId,
        );
        return activateOperationWorkOrder(
          activationState.state,
          args,
          context?.capacityResources ?? DEFAULT_CAPACITY_RESOURCES,
          context?.catalog?.equipment
            ? { equipment: context.catalog.equipment }
            : undefined,
          context?.seed,
        );
      },
    },
  },
  {
    order: 13,
    tool: {
      name: 'pause_work_order',
      domain: 'scheduler',
      action: 'pause',
      phase: 'M/A/E',
      description: 'Pause an active work order.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          ...WORK_ORDER_ID_PROPERTIES,
          reason: { type: 'string' },
          paused_kind: {
            type: 'string',
            enum: ['weather', 'operator', 'zone_blocked'],
            description:
              'Explicit pause kind; defaults to pausedKindForReason(reason).',
          },
        },
        ...WORK_ORDER_ID_ANY_OF,
      },

      invoke: (state, args) => {
        const input = asRecord(args);
        const id =
          stringArg(input, 'id') ||
          stringArg(input, 'workOrderId') ||
          stringArg(input, 'orderId');
        const reason = stringArg(input, 'reason') || 'operator';
        const index = state.workOrders.findIndex((order) => order.id === id);
        if (index < 0) {
          return { state, code: 'UNKNOWN_WORK_ORDER', data: { id } };
        }
        const order = state.workOrders[index];
        if (order === undefined) {
          return { state, code: 'UNKNOWN_WORK_ORDER', data: { id } };
        }
        const requestedKind = input['paused_kind'];
        const kind = isPausedKind(requestedKind)
          ? requestedKind
          : pausedKindForReason(reason);
        const paused = pauseWorkOrder(
          order,
          kind,
          reason,
          state.clock.day,
          state.clock.yearIndex,
        );
        const workOrders = [...state.workOrders];
        workOrders[index] = paused;
        return { state: { ...state, workOrders }, code: 'OK', data: paused };
      },
    },
  },
  {
    order: 14,
    tool: {
      name: 'cancel_work_order',
      domain: 'scheduler',
      action: 'cancel',
      phase: 'M/A/E',
      description: 'Cancel a work order.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          ...WORK_ORDER_ID_PROPERTIES,
          reason: { type: 'string' },
        },
        ...WORK_ORDER_ID_ANY_OF,
      },

      invoke: (state, args) => {
        const input = asRecord(args);
        const id =
          stringArg(input, 'id') ||
          stringArg(input, 'workOrderId') ||
          stringArg(input, 'orderId');
        const reason = stringArg(input, 'reason') || 'cancelled';
        const index = state.workOrders.findIndex((order) => order.id === id);
        if (index < 0) {
          return { state, code: 'UNKNOWN_WORK_ORDER', data: { id } };
        }
        const order = state.workOrders[index];
        if (order === undefined) {
          return { state, code: 'UNKNOWN_WORK_ORDER', data: { id } };
        }
        const cancelled = cancelWorkOrder(order, reason);
        const cleanedState = restoreTransplantBatchAfterAbandonedPlanting(
          state,
          order,
        );
        const workOrders = [...cleanedState.workOrders];
        workOrders[index] = cancelled;
        // A planting order cancelled before any field effect must give back
        // the seed settled at bind time (lot quantity + ledger entry).
        const settlementReversal = reverseSeedSettlementForWorkOrder(
          { ...cleanedState, workOrders },
          order.id,
        );
        const reversedOrder =
          settlementReversal.state.workOrders[index] ?? cancelled;
        return {
          state: settlementReversal.state,
          code: 'OK',
          data: {
            ...reversedOrder,
            seedReversed: settlementReversal.reversed,
            ...(settlementReversal.reversed
              ? { seedReversedValueCents: settlementReversal.valueCents }
              : {}),
          },
        };
      },
    },
  },
  {
    order: 15,
    tool: {
      name: 'reorder_work_order',
      domain: 'scheduler',
      action: 'reorder',
      phase: 'M/A/E',
      description:
        'Set a work order priority. Paused orders resume by priority, then age, then id.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          ...WORK_ORDER_ID_PROPERTIES,
          priority: { type: 'integer' },
        },
        required: ['priority'],
        ...WORK_ORDER_ID_ANY_OF,
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const id =
          stringArg(input, 'id') ||
          stringArg(input, 'workOrderId') ||
          stringArg(input, 'orderId');
        const priority = numberArg(input, 'priority', Number.NaN);
        if (!Number.isSafeInteger(priority)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'priority', detail: 'priority must be an integer' },
          };
        }
        const index = state.workOrders.findIndex((order) => order.id === id);
        if (index < 0) {
          return { state, code: 'UNKNOWN_WORK_ORDER', data: { id } };
        }
        const order = state.workOrders[index];
        if (order === undefined) {
          return { state, code: 'UNKNOWN_WORK_ORDER', data: { id } };
        }
        if (isTerminalWorkOrderStatus(order.status)) {
          return {
            state,
            code: 'LIMIT_REACHED',
            data: {
              id,
              status: order.status,
              reason: 'terminal work orders are immutable',
            },
          };
        }
        const reordered = reorderWorkOrder(order, priority);
        const workOrders = [...state.workOrders];
        workOrders[index] = reordered;
        const telemetry = recordPriorityOverride(
          state.extendedSystems?.resumeTelemetry ?? createResumeTelemetry(),
          reordered,
          order.priority,
        );
        return {
          state: {
            ...state,
            workOrders,
            extendedSystems: {
              ...state.extendedSystems,
              resumeTelemetry: telemetry,
            },
          },
          code: 'OK',
          data: {
            ...reordered,
            resumeOrder: sortPausedOrdersForResume(workOrders).map(
              (entry) => entry.id,
            ),
          },
        };
      },
    },
  },
  {
    order: 16,
    tool: {
      name: 'verify_field',
      domain: 'scheduler',
      action: 'verify',
      phase: 'M/A/E',
      description:
        "Run a behind-the-machine check (dig_check, stand_count, coverage_check, spray_card, loss_check, bin_probe, feed_audit, calibration_check) against a prior order on the same field. Optional zoneId scopes to one zone (ZONE_NOT_FOUND when unknown). Grades the work's own machine and operator at VERIFY_MIN_CONDITION 50 and DIG_MIN_SKILL 0.5; bin_probe reads persisted grain moisture against BIN_PROBE_MOISTURE_LIMIT_PCT 15. Findings carry priced downstream effects: stand_count reseeds, spray_card drift records, feed_audit 1,500c ration corrections, bin_probe 5% spoilage response, calibration_check 5,000c recalibration, and missing-record re-filing costs. dig_check, coverage_check and loss_check findings record a notice and rework hours. Standalone feed_audit and calibration_check need no prior order (calibration_check names a machineId). Caller moisture and ration counts are ignored; readings are state-derived.",
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          ...WORK_ORDER_ID_PROPERTIES,
          checkKind: {
            type: 'string',
            enum: [...VERIFY_CHECK_KINDS],
          },
          check_kind: {
            type: 'string',
            enum: [...VERIFY_CHECK_KINDS],
          },
          check: {
            type: 'string',
            enum: [...VERIFY_CHECK_KINDS],
          },
          zoneId: { type: 'string' },
          zone_id: { type: 'string' },
          machineId: { type: 'string' },
          machine_id: { type: 'string' },
          operatorId: { type: 'string' },
          operator: { type: 'string' },
          operator_id: { type: 'string' },
          instructionText: { type: 'string' },
        },
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const priorId = stringArgAny(
          input,
          'workOrderId',
          'work_order_id',
          'id',
          'orderId',
        );
        const prior = state.workOrders.find((order) => order.id === priorId);
        const rawCheck = stringArgAny(
          input,
          'checkKind',
          'check_kind',
          'check',
        );
        let checkKind: VerifyCheckKind | null;
        if (rawCheck.length === 0) {
          if (prior === undefined) {
            return {
              state,
              code: 'UNKNOWN_WORK_ORDER',
              data: { id: priorId },
            };
          }
          checkKind = checkKindForOperation(prior.operation);
        } else {
          checkKind = (VERIFY_CHECK_KINDS as readonly string[]).includes(
            rawCheck,
          )
            ? (rawCheck as VerifyCheckKind)
            : null;
        }
        if (checkKind === null) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              checkKind: rawCheck,
              validCheckKinds: [...VERIFY_CHECK_KINDS],
            },
          };
        }
        const standalone = VERIFY_CHECK_OPERATIONS[checkKind] === undefined;
        if (!standalone && prior === undefined) {
          return { state, code: 'UNKNOWN_WORK_ORDER', data: { id: priorId } };
        }
        if (prior !== undefined && prior.status !== 'complete') {
          return {
            state,
            code: 'WORK_ORDER_NOT_COMPLETE',
            data: {
              id: prior.id,
              status: prior.status,
              requiredStatus: 'complete',
            },
          };
        }
        const fieldIdArg = stringArgAny(input, 'fieldId', 'field_id');
        const inspectionFieldId =
          prior?.fieldId ??
          (fieldIdArg.length > 0 ? fieldIdArg : (state.fields[0]?.id ?? ''));
        // REALISM: I — additive per-zone scoping (read-only validation).
        const verifyZoneId = stringArgAny(input, 'zoneId', 'zone_id');
        if (verifyZoneId.length > 0) {
          const verifyField = state.fields.find(
            (candidate) => candidate.id === inspectionFieldId,
          );
          const known = (
            (verifyField?.zones ?? []) as readonly { id: string }[]
          ).some((zone) => zone.id === verifyZoneId);
          if (!known) {
            return {
              state,
              code: 'ZONE_NOT_FOUND',
              data: { fieldId: inspectionFieldId, zoneId: verifyZoneId },
            };
          }
        }
        const machineId = stringArgAny(input, 'machineId', 'machine_id');
        const subjectId =
          prior?.id ??
          (machineId.length > 0 ? `machine:${machineId}` : 'standalone');
        const recorded = verificationOutcomeFor(state, subjectId, checkKind);
        if (recorded !== undefined) {
          return {
            state,
            code: 'OK',
            data: {
              orderId: recorded.verifyOrderId,
              ...(prior === undefined ? {} : { priorOrderId: prior.id }),
              fieldId: inspectionFieldId,
              ...(verifyZoneId.length === 0 ? {} : { zoneId: verifyZoneId }),
              checkKind: recorded.checkKind,
              finding: recorded.finding,
              reasons: recorded.reasons,
              reworkHours: recorded.reworkHours,
              duplicate: true,
            },
          };
        }
        const machine = state.machinery.machines.find(
          (candidate) => candidate.machineId === machineId,
        );
        const machineRequired =
          !standalone || checkKind === 'calibration_check';
        if (machineRequired) {
          if (machine === undefined) {
            return { state, code: 'UNKNOWN_ID', data: { machineId } };
          }
          if (
            !standalone &&
            (machine.condition <= 0 || machine.outOfService === true)
          ) {
            return {
              state,
              code: 'MACHINE_OUT_OF_SERVICE',
              data: { machineId },
            };
          }
        }
        const operatorId = stringArgAny(
          input,
          'operatorId',
          'operator',
          'operator_id',
        );
        const worker =
          operatorId === 'W-owner'
            ? undefined
            : (state.labour?.workers ?? []).find(
                (candidate) =>
                  candidate.id === operatorId && candidate.employed,
              );
        if (
          operatorId.length === 0 ||
          (operatorId !== 'W-owner' && worker === undefined)
        ) {
          return {
            state,
            code: 'NO_OPERATOR',
            data: { operatorId, enablingTool: 'manage_workforce' },
          };
        }
        if (worker !== undefined && worker.fatigue >= 90) {
          return {
            state,
            code: 'OPERATOR_EXHAUSTED',
            data: { operatorId, fatigue: worker.fatigue },
          };
        }
        // Quality gates grade the work's own machine and operator: a completed
        // order released its live bindings into lastMachineId/lastOperatorId,
        // which verificationResourcesForOrder resolves. The booked inspector
        // supplies the operator only when a check has no field work to grade.
        const workResources = verificationResourcesForOrder(
          state,
          checkKind,
          prior,
        );
        const evidence = verificationEvidenceForState(state, checkKind, prior);
        const loggedActions = (state.extendedSystems?.operationsLog ?? [])
          .filter(
            (entry) => prior !== undefined && entry.targetId === prior.fieldId,
          )
          .map((entry) => entry.action);
        const currentOrdinal = dayOrdinal(
          state.clock.yearIndex,
          state.clock.day,
        );
        // A field check grades the calibration of the machine that did the
        // work (resolved by verificationResourcesForOrder from the prior
        // order's bindings). The booked inspection machine only supplies the
        // calibration verdict for a standalone `calibration_check`, which is
        // about the named unit itself; the opening fleet now carries its own
        // calibration stamps, so falling back to the inspector's machine would
        // read a tractor's missing planter/combine row as "never calibrated".
        const calibrationOverdueFlag =
          checkKind === 'calibration_check'
            ? calibrationOverdueForMachine(machine, checkKind, currentOrdinal)
            : workResources.calibrationOverdue;
        const outcome = evaluateVerificationCheck({
          checkKind,
          machineCondition:
            workResources.machineCondition ??
            machine?.condition ??
            VERIFY_MIN_CONDITION,
          effectData: prior?.effectData,
          workerSkill: workResources.workerSkill ?? worker?.skill ?? 1.5,
          calibrationOverdue: calibrationOverdueFlag,
          auditReadings: evidence.auditReadings,
          loggedActions,
          state,
          ...(prior === undefined ? {} : { workOrderId: prior.id }),
        });
        const field = state.fields.find(
          (candidate) => candidate.id === inspectionFieldId,
        );
        if (field === undefined) {
          return {
            state,
            code: 'UNKNOWN_FIELD',
            data: {
              message: 'unknown field',
              enablingTool: 'get_fields',
              fieldId: inspectionFieldId,
            },
          };
        }
        const inspectionAcres = prior?.acres ?? field.acres;
        const plan = planOperation(
          {
            acres: inspectionAcres,
            widthM: field.widthM,
            lengthM: field.lengthM,
          },
          { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
        );
        const verifyAllocation = allocateWorkOrderId(
          state.workOrders,
          state.workOrderIdSequence,
        );
        const verifyId = `${verifyAllocation.id}-V`;
        const hoursNeeded =
          Math.ceil(inspectionAcres / Math.max(0.01, plan.areaRateAcH)) + 1;
        // Verification is a non-consuming inspection service: it books and
        // completes its own verify order without allocating the farm's
        // machine/operator capacity, so a busy farm never blocks a check.
        let verify = createWorkOrder({
          id: verifyId,
          operation: 'verify_field',
          fieldId: inspectionFieldId,
          acres: inspectionAcres,
          plan,
          createdTick: state.clock.ticks,
          effectData: { kind: 'verify_field', checkKind },
        });
        const verifyMaskNotes: string[] = [];
        verify = completeWorkOrder(
          advanceWorkOrder(
            activateWorkOrder(
              reserveWorkOrder(verify, 'STANDALONE-AUDIT', operatorId),
              state.clock.ticks,
            ),
            hoursNeeded,
            state.clock.ticks,
            (message) => verifyMaskNotes.push(message),
          ),
        );
        let next: FarmState = {
          ...state,
          workOrderIdSequence: verifyAllocation.sequence,
        };
        for (const message of verifyMaskNotes) {
          next = applyEffects(next, [
            { type: 'emit', code: 'WORK_ORDER_MASK_FALLBACK', message },
          ]);
        }
        const rawInstruction =
          typeof input['instructionText'] === 'string'
            ? input['instructionText'].trim()
            : '';
        let auditId: string | undefined;
        if (rawInstruction.length > 0) {
          auditId = nextAuditId(next);
          verify = {
            ...verify,
            instructionText: rawInstruction.slice(0, 500),
            instructionAuditId: auditId,
          };
          next = appendInstructionAudit(next, {
            id: auditId,
            instructionText: rawInstruction.slice(0, 500),
            workOrderId: verifyId,
            issuedYearIndex: next.clock.yearIndex,
            issuedDay: next.clock.day,
            vagueFlag: scoreWorkInstruction(rawInstruction).quality === 'vague',
          });
        }
        if (worker !== undefined) {
          // Every finding prices rework: the checker earns the half-hour
          // plus the rework hours the issue demands.
          const verifyPay = Math.round(
            (0.5 +
              (outcome.finding === 'ISSUE_FOUND' ? outcome.reworkHours : 0)) *
              worker.hourlyWageCents,
          );
          next = {
            ...next,
            labour: {
              ...next.labour,
              workers: (next.labour?.workers ?? []).map((candidate) =>
                candidate.id === worker.id
                  ? {
                      ...candidate,
                      fatigue: Math.min(100, candidate.fatigue + 2),
                      payAccruedCents: candidate.payAccruedCents + verifyPay,
                    }
                  : candidate,
              ),
              wagesPayableCents: next.labour?.wagesPayableCents ?? 0,
            },
          };
        }
        // Priced downstream effects: no observation is dead. A missing field record is priced
        // first, independent of check kind and operator; each finding books its own follow-up
        // at most once per (workOrderId, checkKind, year) so a later failing day re-checks
        // without double-charging.
        let followUpOrderId: string | undefined;
        let replantFeasible: boolean | undefined;
        let downstreamCode = 'VERIFY_PASS';
        let extraCostCents = 0;
        let spoilageDockedCents = 0;
        let penaltyCharged = false;
        const alreadyPenalized = (
          state.extendedSystems?.verification?.outcomes ?? []
        ).some(
          (record) =>
            record.workOrderId === subjectId &&
            record.checkKind === checkKind &&
            record.yearIndex === state.clock.yearIndex &&
            record.finding === 'ISSUE_FOUND' &&
            record.penaltyCharged === true,
        );
        if (outcome.finding === 'ISSUE_FOUND' && !alreadyPenalized) {
          downstreamCode = 'VERIFY_ISSUE';
          const missing = missingRecordFindings(outcome);
          if (missing > 0) {
            const priced = priceMissingRecord(next, missing);
            next = priced.state;
            extraCostCents = priced.costCents;
            penaltyCharged = priced.costCents > 0;
            downstreamCode = 'MISSING_RECORD_REFILE';
          } else if (checkKind === 'stand_count') {
            downstreamCode = 'VERIFY_RESEED';
            if (
              prior !== undefined &&
              prior.effectData?.kind === 'plant_crop'
            ) {
              const cropId = prior.effectData.cropId;
              const cropGdd = context?.catalog?.crops.crops.find(
                (entry) => entry.id === cropId,
              )?.gdd?.to_maturity_c_days;
              if (typeof cropGdd === 'number') {
                replantFeasible = replantFeasibleForDay(
                  state.clock.day,
                  cropGdd,
                );
              }
              // A replant order must carry valid planting data (positive seed
              // units and a population factor within (0, 1]); reuse the prior
              // order's seed evidence, else a real per-acre replacement rate.
              const priorSeedUnits = prior.effectData.seedUnits;
              const seedUnits =
                Number.isFinite(priorSeedUnits) && priorSeedUnits > 0
                  ? Math.round(priorSeedUnits)
                  : Math.max(1, Math.ceil(prior.acres * 1000));
              const priorPopulation = prior.effectData.populationFactor;
              const populationFactor =
                Number.isFinite(priorPopulation) &&
                priorPopulation > 0 &&
                priorPopulation <= 1
                  ? priorPopulation
                  : 1;
              const planted = prior.effectData;
              const replantAllocation = allocateWorkOrderId(
                next.workOrders,
                next.workOrderIdSequence,
              );
              followUpOrderId = `${replantAllocation.id}-R`;
              const replant = createWorkOrder({
                id: followUpOrderId,
                operation: 'plant',
                fieldId: prior.fieldId,
                acres: prior.acres,
                plan,
                createdTick: next.clock.ticks,
                effectData: {
                  kind: 'plant_crop',
                  cropId,
                  seedUnits,
                  seedUnit: planted.seedUnit || 'unit',
                  populationFactor,
                  ...(planted.planterDepthIn === undefined
                    ? {}
                    : { planterDepthIn: planted.planterDepthIn }),
                  ...(planted.targetPopulationPerAcre === undefined
                    ? {}
                    : {
                        targetPopulationPerAcre:
                          planted.targetPopulationPerAcre,
                      }),
                  ...(planted.seedPlateId === undefined
                    ? {}
                    : { seedPlateId: planted.seedPlateId }),
                  ...(planted.meterSetting === undefined
                    ? {}
                    : { meterSetting: planted.meterSetting }),
                  replant: true,
                },
              });
              next = {
                ...next,
                workOrderIdSequence: replantAllocation.sequence,
                workOrders: [...next.workOrders, replant],
              };
              penaltyCharged = true;
            }
          } else if (checkKind === 'spray_card') {
            downstreamCode = 'SPRAY_DRIFT_RECORD';
            const driftTarget =
              next.neighbours?.find(
                (neighbour) => neighbour.kind === 'beekeeper',
              ) ??
              next.neighbours?.find((neighbour) => neighbour.kind === 'town') ??
              next.neighbours?.[0];
            if (driftTarget !== undefined) {
              next = {
                ...next,
                neighbours: (next.neighbours ?? []).map((neighbour) =>
                  neighbour.id === driftTarget.id
                    ? {
                        ...neighbour,
                        standing: Math.max(0, neighbour.standing - 5),
                        complaints: neighbour.complaints + 1,
                        lastInteractionYearIndex: next.clock.yearIndex,
                        lastInteractionDay: next.clock.day,
                      }
                    : neighbour,
                ),
              };
              penaltyCharged = true;
            }
          } else if (checkKind === 'feed_audit') {
            downstreamCode = 'FEED_RATION_CORRECTION';
            extraCostCents = 1500;
            const ledger = postLedgerEntry(
              next.ledger,
              next.clock,
              'Ration correction after feed audit',
              [
                {
                  accountId: 'labor',
                  direction: 'debit',
                  amountCents: extraCostCents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: extraCostCents,
                },
              ],
            );
            next = {
              ...next,
              ledger,
              finance: {
                ...next.finance,
                cashCents: accountBalanceCents(ledger, 'cash'),
              },
            };
            penaltyCharged = true;
          } else if (checkKind === 'bin_probe') {
            downstreamCode = 'BIN_SPOILAGE_RESPONSE';
            const cropId =
              prior?.effectData?.kind === 'harvest_crop'
                ? prior.effectData.cropId
                : undefined;
            if (cropId !== undefined) {
              const ownLotId =
                prior === undefined ? undefined : `L-${prior.id}`;
              let docked = 0;
              const inventory = next.inventory.map((lot) => {
                // Dock the inspected harvest lot when it can be linked; a
                // legacy fixture without a lot link still docks the crop lots.
                const linked =
                  ownLotId === undefined ||
                  lot.id === ownLotId ||
                  !next.inventory.some((c) => c.id === ownLotId);
                if (
                  !linked ||
                  lot.productId !== cropId ||
                  lot.valueCents <= 0
                ) {
                  return lot;
                }
                const cut = Math.max(1, Math.round(lot.valueCents * 0.05));
                docked += cut;
                return {
                  ...lot,
                  quantity: lot.quantity,
                  valueCents: lot.valueCents - cut,
                };
              });
              spoilageDockedCents = docked;
              if (docked > 0) {
                next = { ...next, inventory };
                penaltyCharged = true;
              }
            }
          } else if (checkKind === 'calibration_check') {
            downstreamCode = 'CALIBRATION_FIX';
            extraCostCents = 5000;
            const ledger = postLedgerEntry(
              next.ledger,
              next.clock,
              'Recalibration after calibration check',
              [
                {
                  accountId: 'professional_fees',
                  direction: 'debit',
                  amountCents: extraCostCents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: extraCostCents,
                },
              ],
            );
            next = {
              ...next,
              ledger,
              finance: {
                ...next.finance,
                cashCents: accountBalanceCents(ledger, 'cash'),
              },
            };
            penaltyCharged = true;
          }
        } else if (outcome.finding === 'ISSUE_FOUND' && alreadyPenalized) {
          downstreamCode = 'VERIFY_ISSUE';
        }
        const verifyIndex = next.workOrders.findIndex(
          (order) => order.id === verifyId,
        );
        next = {
          ...next,
          workOrders:
            verifyIndex === -1
              ? [...next.workOrders, verify]
              : next.workOrders.map((order) =>
                  order.id === verifyId ? verify : order,
                ),
          ...(outcome.finding === 'ISSUE_FOUND'
            ? {
                notices: [
                  ...next.notices,
                  {
                    id: `NOTICE-VERIFY-${verifyId}`,
                    day: next.clock.day,
                    yearIndex: next.clock.yearIndex,
                    phase: next.clock.phase,
                    code: downstreamCode,
                    message: `${checkKind} on ${inspectionFieldId} found ${outcome.reasons.join(', ')}`,
                  },
                ],
              }
            : {}),
        };
        next = withAutoRecordedWorkOrders(next);
        next = recordVerificationOutcome(
          next,
          checkKind,
          penaltyCharged ? { ...outcome, penaltyCharged: true } : outcome,
          subjectId,
          verifyId,
        );
        return {
          state: next,
          code: 'OK',
          data: {
            orderId: verifyId,
            ...(prior === undefined ? {} : { priorOrderId: prior.id }),
            fieldId: inspectionFieldId,
            ...(verifyZoneId.length === 0 ? {} : { zoneId: verifyZoneId }),
            ...(prior?.zoneProgress === undefined
              ? {}
              : {
                  zoneProgress: prior.zoneProgress,
                  coverage: workOrderCoverageView(prior),
                }),
            checkKind,
            finding: outcome.finding,
            reasons: outcome.reasons,
            reworkHours: outcome.reworkHours,
            downstreamCode,
            extraCostCents,
            spoilageDockedCents,
            penaltyPreviouslyApplied: alreadyPenalized,
            ...(auditId === undefined ? {} : { auditId }),
            ...(followUpOrderId === undefined ? {} : { followUpOrderId }),
            ...(replantFeasible === undefined ? {} : { replantFeasible }),
          },
        };
      },
    },
  },
  {
    order: 43,
    tool: {
      name: 'get_work_order_resume',
      domain: 'scheduler',
      action: 'get_resume',
      phase: '*',
      readOnly: true,
      description:
        'Return whether a paused work order can resume. Pass workOrderId to evaluate the order against real state; legacy pausedKind/windowOpen input stays supported.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const workOrderId = stringArgAny(
          input,
          'workOrderId',
          'work_order_id',
          'id',
          'orderId',
        );
        const order =
          workOrderId === ''
            ? undefined
            : state.workOrders.find((entry) => entry.id === workOrderId);
        if (workOrderId !== '' && order === undefined) {
          return {
            state,
            code: 'UNKNOWN_WORK_ORDER',
            data: { workOrderId },
          };
        }
        if (order !== undefined && !isPaused(order)) {
          return {
            state,
            code: 'OK',
            data: {
              workOrderId: order.id,
              allowed: false,
              action: 'not_paused',
              reason: 'work order is not paused',
              autoCancelPausedDays: AUTO_CANCEL_PAUSED_DAYS,
            },
          };
        }
        if (order === undefined) {
          const allowed = autoResumeAllowed(
            stringArg(input, 'pausedKind') === 'operator'
              ? 'operator'
              : 'weather',
            input['windowOpen'] === true,
          );
          return { state, code: 'OK', data: { allowed } };
        }
        const resumeContext = resumeContextFor(
          state,
          order,
          resumeSeed(context),
        );
        const decision = autoResumeDecision(order, resumeContext);
        const pausedAge = pausedDays(
          order,
          state.clock.day,
          state.clock.yearIndex,
        );
        const overdueAge = overdueDays(
          order,
          state.clock.day,
          state.clock.yearIndex,
        );
        return {
          state,
          code: 'OK',
          data: {
            workOrderId: order.id,
            allowed: decision.action === 'resume',
            action: decision.action,
            ...(decision.action === 'resume'
              ? {}
              : {
                  decisionCode: decision.code,
                  reason: decision.reason,
                  ...(decision.enablingTool === undefined
                    ? {}
                    : { enablingTool: decision.enablingTool }),
                }),
            ...(resumeContext.fuel === undefined
              ? {}
              : {
                  machineId: resumeContext.fuel.machineId,
                  fuelTankL: resumeContext.fuel.fuelTankL,
                  usableL: resumeContext.fuel.usableL,
                  requiredL: resumeContext.fuel.requiredL,
                  reserveL: FUEL_TANK_RESERVE_L,
                }),
            sunkCostCents:
              decision.action === 'cancel' ? decision.sunkCostCents : 0,
            pausedDays: pausedAge,
            daysUntilPausedCancel: Math.max(
              0,
              AUTO_CANCEL_PAUSED_DAYS - pausedAge,
            ),
            overdueDays: overdueAge,
            autoCancelPausedDays: AUTO_CANCEL_PAUSED_DAYS,
          },
        };
      },
    },
  },
  {
    order: 44,
    tool: {
      name: 'set_resume_conditions',
      domain: 'scheduler',
      action: 'set_resume_conditions',
      phase: 'M/A/E',
      description:
        'Attach resume gates (min_soil_temp, max_soil_moisture, wind_below, no_rain_next_ticks, smoke_index_max, lightning_clear) to a paused work order, or action:clear to remove them.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          ...WORK_ORDER_ID_PROPERTIES,
          action: {
            type: 'string',
            enum: ['clear'],
            description: 'Pass clear to remove any attached resume gates.',
          },
          conditions: {
            type: 'object',
            additionalProperties: false,
            properties: {
              min_soil_temp: {
                type: 'number',
                minimum: -50,
                maximum: 50,
                description:
                  'Hold until the observed soil temperature (C) reaches this floor.',
              },
              max_soil_moisture: {
                type: 'number',
                minimum: 0,
                maximum: 1000,
                description:
                  'Hold while observed soil moisture (mm) exceeds this ceiling.',
              },
              wind_below: {
                type: 'number',
                minimum: 0,
                maximum: 100,
                description:
                  'Hold while observed wind (m/s) is at or above this.',
              },
              no_rain_next_ticks: {
                type: 'number',
                minimum: 0,
                maximum: 365,
                description:
                  'Hold while the next-7-day rain accumulation exceeds this.',
              },
              smoke_index_max: {
                type: 'number',
                minimum: 0,
                maximum: 100,
                description:
                  'Hold while the observed smoke index exceeds this.',
              },
              lightning_clear: {
                type: 'boolean',
                description:
                  'When true, hold while a lightning window is open.',
              },
            },
          },
        },
        ...WORK_ORDER_ID_ANY_OF,
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const workOrderId = stringArgAny(
          input,
          'workOrderId',
          'work_order_id',
          'id',
          'orderId',
        );
        const index = state.workOrders.findIndex(
          (entry) => entry.id === workOrderId,
        );
        if (index < 0) {
          return {
            state,
            code: 'UNKNOWN_WORK_ORDER',
            data: { workOrderId },
          };
        }
        const order = state.workOrders[index];
        if (order === undefined) {
          return {
            state,
            code: 'UNKNOWN_WORK_ORDER',
            data: { workOrderId },
          };
        }
        if (isTerminalWorkOrderStatus(order.status)) {
          return {
            state,
            code: 'LIMIT_REACHED',
            data: {
              workOrderId,
              status: order.status,
              reason: 'terminal work orders are immutable',
            },
          };
        }
        if (!isPaused(order)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { workOrderId, reason: 'order is not paused' },
          };
        }
        let updated: WorkOrderState;
        try {
          updated =
            stringArg(input, 'action') === 'clear'
              ? clearResumeConditions(order)
              : setResumeConditions(order, input['conditions'] ?? {});
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: errorMessage(error) },
          };
        }
        const workOrders = [...state.workOrders];
        workOrders[index] = updated;
        return {
          state: { ...state, workOrders },
          code: 'OK',
          data: {
            workOrderId,
            resumeConditions: updated.resumeConditions ?? {},
          },
        };
      },
    },
  },
  {
    order: 45,
    tool: {
      name: 'resume_work_order',
      domain: 'scheduler',
      action: 'resume',
      phase: 'M/A/E',
      description:
        'Re-validate a paused work order against its resume gates and activate it when eligible. Needs machineId and operatorId bindings.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const workOrderId = stringArgAny(
          input,
          'workOrderId',
          'work_order_id',
          'id',
          'orderId',
        );
        const index = state.workOrders.findIndex(
          (entry) => entry.id === workOrderId,
        );
        if (index < 0) {
          return {
            state,
            code: 'UNKNOWN_WORK_ORDER',
            data: { workOrderId },
          };
        }
        const order = state.workOrders[index];
        if (order === undefined || !isPaused(order)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { workOrderId, reason: 'order is not paused' },
          };
        }
        if (
          order.operation === 'spray' &&
          order.effectData?.kind === 'spray_field'
        ) {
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
              data: { workOrderId, ...thresholdBlocked.data },
            };
          }
        }
        if (hasCallerObserved(input) && input['dry_run'] !== true) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              workOrderId,
              reason:
                'observed field conditions are engine-derived and cannot be supplied by the caller',
            },
          };
        }
        const machineId = stringArgAny(input, 'machineId', 'machine_id');
        const operatorId = stringArgAny(input, 'operatorId', 'operator');
        if (operatorId.length === 0) {
          return {
            state,
            code: 'NO_OPERATOR',
            data: { workOrderId },
          };
        }
        // A resume rebinds the operator, so it must clear the same
        // availability and qualification gate as a fresh activation: an ill,
        // injured, exhausted or unqualified hand cannot be re-bound here.
        if (
          !operatorQualifiedForOperation(
            state,
            operatorId,
            order.operation,
            order,
          )
        ) {
          return {
            state,
            code: 'OPERATOR_EXHAUSTED',
            data: {
              workOrderId,
              operatorId,
              reason:
                operatorId === 'W-owner'
                  ? 'the owner is unavailable (exhausted or past the daily hour cap)'
                  : 'operator is unavailable (ill, injured, exhausted) or not qualified for this operation',
              enablingTool:
                operatorId === 'W-owner' ? 'advance_one_day' : 'rest_worker',
              ...(operatorId === 'W-owner'
                ? {}
                : {
                    enablingTask:
                      'reassign the order to another qualified worker',
                  }),
            },
          };
        }
        // Spray handling needs the applicator respirator line in stock; a
        // resume must clear the same PPE gate as a fresh activation.
        if (order.operation === 'spray' && !sprayPPEStocked(state)) {
          return {
            state,
            code: 'PPE_REQUIRED',
            data: {
              workOrderId,
              operation: order.operation,
              requiredPpe: 'applicator_respirator',
              enablingTool: 'buy_ppe',
            },
          };
        }
        const resumeContext = resumeContextFor(
          state,
          order,
          resumeSeed(context),
        );
        const decision = autoResumeDecision(order, resumeContext);
        if (decision.action !== 'resume') {
          if (decision.action === 'cancel') {
            const cancelled = applyResumeCancel(
              state,
              order,
              decision.reason,
              state.clock,
              decision.sunkCostCents,
            );
            return {
              state: cancelled,
              code: 'WEATHER_WINDOW_CLOSED',
              data: {
                workOrderId,
                action: 'cancel',
                reason: decision.reason,
                sunkCostCents: decision.sunkCostCents,
                ...(() => {
                  const field = state.fields.find(
                    (candidate) => candidate.id === order.fieldId,
                  );
                  return field === undefined
                    ? {}
                    : {
                        fieldId: field.id,
                        soilTrafficBlock: soilTrafficabilityReason(field.soil),
                      };
                })(),
              },
            };
          }
          return {
            state,
            code: decision.code,
            data: {
              workOrderId,
              action: decision.action,
              reason: decision.reason,
              ...(decision.enablingTool === undefined
                ? {}
                : { enablingTool: decision.enablingTool }),
              ...(resumeContext.fuel === undefined
                ? {}
                : {
                    machineId: resumeContext.fuel.machineId,
                    fuelTankL: resumeContext.fuel.fuelTankL,
                    usableL: resumeContext.fuel.usableL,
                    requiredL: resumeContext.fuel.requiredL,
                    reserveL: FUEL_TANK_RESERVE_L,
                  }),
            },
          };
        }
        const boundMachine = machineId.length > 0 ? machineId : order.machineId;
        if (boundMachine === null || boundMachine.length === 0) {
          return {
            state,
            code: 'NO_MACHINE',
            data: { workOrderId },
          };
        }
        const equipment = context?.catalog?.equipment;
        if (
          !resumableMachineFor(
            state,
            workOrderId,
            boundMachine,
            order.operation,
            equipment === undefined
              ? undefined
              : { machines: equipment.machines },
          )
        ) {
          return {
            state,
            code: 'NO_MACHINE',
            data: {
              workOrderId,
              machineId: boundMachine,
              reason: 'not serviceable, claimed, or capable',
            },
          };
        }
        const machine = state.machinery.machines.find(
          (candidate) => candidate.machineId === boundMachine,
        );
        const catalog = context?.catalog;
        if (machine !== undefined && catalog?.equipment !== undefined) {
          const verdict = machineCapabilityVerdict(
            state,
            order,
            machine,
            {
              machines: catalog.equipment.machines,
              ...(catalog.crops === undefined ? {} : { crops: catalog.crops }),
            },
            order.configuredAttachmentId === undefined
              ? {}
              : { attachmentId: order.configuredAttachmentId },
          );
          if (!verdict.ok) {
            return {
              state,
              code: verdict.code,
              data: {
                workOrderId,
                machineId: boundMachine,
                ...verdict.data,
              },
            };
          }
        }
        const resumed = resumeWorkOrder(
          { ...order, machineId: boundMachine },
          operatorId,
          state.clock.ticks,
        );
        const workOrders = [...state.workOrders];
        workOrders[index] = resumed;
        const telemetry = recordResume(
          state.extendedSystems?.resumeTelemetry ?? createResumeTelemetry(),
          resumed,
        );
        return {
          state: {
            ...state,
            workOrders,
            extendedSystems: {
              ...state.extendedSystems,
              resumeTelemetry: telemetry,
            },
          },
          code: 'OK',
          data: { workOrderId, order: resumed, decision: { action: 'resume' } },
        };
      },
    },
  },
  {
    order: 46,
    tool: {
      name: 'get_night_resume_plan',
      domain: 'scheduler',
      action: 'get_night_resume_plan',
      phase: 'N',
      readOnly: true,
      description:
        'Night re-validation plan for every paused work order, with the cached-seam smoke/lightning gate and enabling alerts for resume, hold or cancel outcomes.',
      invoke: (state, _args, context) => {
        const seed = resumeSeed(context);
        const plan = autoResumePlan(
          state.workOrders.filter(isPaused),
          (order) => nightResumeContextFor(state, order, state.clock, seed),
        );
        const gate = workWindowGate(state, 'outdoor');
        const alerts = plan.flatMap(({ decision }) =>
          decision.action === 'hold' && decision.enablingTool !== undefined
            ? [
                {
                  code: decision.code,
                  message: decision.reason,
                  enablingTool: decision.enablingTool,
                  restartDelayHours: decision.restartDelayHours ?? 0,
                },
              ]
            : [],
        );
        return {
          state,
          code: 'OK',
          data: {
            plan,
            gate,
            alerts,
            plannedResumes: plan.filter(
              ({ decision }) => decision.action === 'resume',
            ).length,
            enablingTool: 'get_work_order_resume',
          },
        };
      },
    },
  },
];

/** Observation keys a caller might try to supply to bypass resume gates. */
const OBSERVED_ARG_KEYS = [
  'soilTempC',
  'soilMoistureMm',
  'windMps',
  'rainNextTicks',
] as const;

/** True when the caller tried to supply observed field conditions. */
function hasCallerObserved(input: Readonly<Record<string, unknown>>): boolean {
  return OBSERVED_ARG_KEYS.some((key) => Object.hasOwn(input, key));
}

/**
 * Engine-derived re-validation context shared by every resume entry point.
 *
 * `currentDay` remains a crop-year day with an explicit year index so the
 * pause TTL and window checks use absolute run days without reinterpreting a
 * caller's absolute number as a crop-year coordinate.
 */
function resumeContextFor(
  state: FarmState,
  order: WorkOrderState,
  seed: string,
) {
  const field = state.fields.find(
    (candidate) => candidate.id === order.fieldId,
  );
  const boundMachineId = order.machineId;
  const boundMachine =
    boundMachineId === null
      ? undefined
      : state.machinery.machines.find(
          (candidate) => candidate.machineId === boundMachineId,
        );
  const fuel =
    boundMachine === undefined || boundMachine.fuelTankL === undefined
      ? undefined
      : (() => {
          const implementMachine =
            order.configuredAttachmentId === undefined
              ? boundMachine
              : (state.machinery.machines.find(
                  (candidate) =>
                    candidate.equipmentId === order.configuredAttachmentId,
                ) ?? boundMachine);
          const foulingPct =
            order.operation === 'till' || order.operation === 'plant'
              ? implementFoulingPct(
                  implementMachine,
                  state.clock.yearIndex,
                  state.clock.day,
                )
              : 0;
          const preflight = workOrderPreflightFuelL({
            state,
            order,
            machine: boundMachine,
            machineId: boundMachineId,
            foulingPct,
          });
          return {
            machineId: boundMachineId,
            fuelTankL: boundMachine.fuelTankL,
            usableL: preflight.usableL,
            requiredL: preflight.requiredL,
          };
        })();
  return {
    currentDay: state.clock.day,
    currentYearIndex: state.clock.yearIndex,
    windowOpen: resumeWindowOpen(order, state.clock.day, state.clock.yearIndex),
    operatorAvailable: true,
    // Manual resume/activate calls may lift an operator pause; the automatic
    // Night path does not. TTL, window and resume gates still apply.
    allowOperatorResume: true,
    ...(fuel === undefined ? {} : { fuel }),
    ...(field === undefined ? {} : { field }),
    observed: {
      ...observedConditionsForOrder(state, order, state.clock, seed),
      ...observedWorkWindow(state),
    },
    workWindow: workWindowGate(state, 'outdoor'),
  };
}

/**
 * Clears a winter lay-up stamp before an activation binds or resumes an order.
 * Purpose: the activation path must not dead-end on MACHINE_LAID_UP when a
 * machine already carries a lay-up stamp from a prior season or pause.
 */
function machineUnlayStateForActivation(
  state: FarmState,
  machineId: string,
): { readonly state: FarmState; readonly unlaid: boolean } {
  if (machineId.length === 0) return { state, unlaid: false };
  const machine = state.machinery.machines.find(
    (candidate) => candidate.machineId === machineId,
  );
  if (
    machine === undefined ||
    !machineLaidUpForYear(machine, state.clock.yearIndex)
  ) {
    return { state, unlaid: false };
  }
  const {
    laidUp: _laidUp,
    layUpRequested: _layUpRequested,
    layUpStructureId: _layUpStructureId,
    layUpYearIndex: _layUpYearIndex,
    layUpThroughYearIndex: _layUpThroughYearIndex,
    layUpDay: _layUpDay,
    sprayerLayUp: _sprayerLayUp,
    ...unstored
  } = machine;
  void _laidUp;
  void _layUpRequested;
  void _layUpStructureId;
  void _layUpYearIndex;
  void _layUpThroughYearIndex;
  void _layUpDay;
  void _sprayerLayUp;
  const machines = state.machinery.machines.map((candidate) =>
    candidate.machineId === machineId ? unstored : candidate,
  );
  const noticeId = `NOTICE-AUTO-UNLAY-${state.clock.yearIndex}-${state.clock.day}-${machineId}`;
  return {
    state: {
      ...state,
      machinery: { machines },
      notices: state.notices.some((notice) => notice.id === noticeId)
        ? state.notices
        : [
            ...state.notices,
            {
              id: noticeId,
              day: state.clock.day,
              yearIndex: state.clock.yearIndex,
              phase: state.clock.phase,
              code: 'MACHINE_UNLAID_UP',
              message: `Machine ${machineId} was automatically unlaid for activation`,
            },
          ],
    },
    unlaid: true,
  };
}

/** Seed used by resume reads and rewrites (stable for canonical runs). */
function resumeSeed(context?: { readonly seed?: unknown }): string {
  return typeof context?.seed === 'string' ? context.seed : 'farmbench';
}

/**
 * A resume may only rebind an owned, delivered, serviceable, unclaimed machine
 * capable of the order's operation. A stale order must never come back on a
 * fabricated or broken binding.
 */
function resumableMachineFor(
  state: FarmState,
  workOrderId: string,
  machineId: string,
  operation: WorkOrderState['operation'],
  equipment?: {
    readonly machines?: readonly {
      readonly id: string;
      readonly capabilities?: readonly string[];
    }[];
  },
): boolean {
  const machine = state.machinery.machines.find(
    (candidate) => candidate.machineId === machineId,
  );
  if (
    machine === undefined ||
    machine.condition <= 0 ||
    machine.outOfService === true
  ) {
    return false;
  }
  const claimedByOther = state.workOrders.some(
    (order) =>
      order.id !== workOrderId &&
      order.machineId === machineId &&
      (order.status === 'active' ||
        order.status === 'reserved' ||
        order.status === 'paused_weather' ||
        order.status === 'paused_operator' ||
        order.status === 'paused_zone_blocked'),
  );
  if (claimedByOther) return false;
  const profile = equipment?.machines?.find(
    (candidate) => candidate.id === machine.equipmentId,
  );
  const capabilities = profile?.capabilities ?? [];
  // A bare transport-only tractor is a generic power unit and may pull any
  // implement. A machine with a specific field capability (planter, sprayer,
  // harvester) may only resume work it can actually perform.
  const specific = capabilities.filter((cap) => cap !== 'transport_machine');
  return specific.length === 0 || capabilities.includes(operation);
}
