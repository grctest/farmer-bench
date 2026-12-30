/** Defines agent tools for creating, inspecting, and resuming scheduled work. */
import { errorMessage } from '../../core/errors.ts';
import { APIARY_CHORE_PHASE_CAP } from '../../engine/apiary-gates.ts';
import {
  type CalibrationKind,
  calibrationOverdue,
} from '../../engine/calibration.ts';
import {
  HERD_CHORE_OVERTIME_HOURS,
  HERD_CHORE_PHASE_CAP,
  herdChoreOvertimeCostCents,
  herdWorkFor,
} from '../../engine/herd-work.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { dayOrdinal, machineLaidUpForYear } from '../../engine/machinery.ts';
import { autoResumeAllowed } from '../../engine/operational-rule-helpers.ts';
import { withAutoRecordedWorkOrders } from '../../engine/operations-log.ts';
import { planOperation } from '../../engine/physics.ts';
import {
  CHORE_RESERVE_OPT_IN_KEY,
  capacityResourcesForState,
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
  pausedKindForReason,
  predictedClearTick,
  recordPriorityOverride,
  recordResume,
  reorderWorkOrder,
  resumeWindowOpen,
  setResumeConditions,
  sortPausedOrdersForResume,
} from '../../engine/scheduler/carry-over.ts';
import {
  observedConditionsForOrder,
  operatorQualifiedForOperation,
} from '../../engine/scheduler/index.ts';
import {
  activateWorkOrder,
  advanceWorkOrder,
  allocateWorkOrderId,
  cancelWorkOrder,
  completeWorkOrder,
  createWorkOrder,
  pauseWorkOrder,
  reserveWorkOrder,
  resumeWorkOrder,
  type WorkOrderState,
  workOrderCoverageView,
} from '../../engine/scheduler/work-orders.ts';
import { soilTrafficabilityReason } from '../../engine/soil.ts';
import {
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
  calibrationKindForCheck,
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
import { dutyHoursReservedForState } from '../../engine/workforce.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';
import {
  activateOperationWorkOrder,
  createFertilizerWorkOrder,
  createOperationWorkOrder,
} from '../registry-work-orders.ts';
import { sprayBillPricing } from '../work-order-planning.ts';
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
export const schedulerToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 9,
    tool: {
      name: 'get_action_capacity',
      domain: 'scheduler',
      action: 'capacity',
      phase: '*',
      description:
        'Return current phase capacity after overhead, standing-duty, milking and enabled one-off chore reserves, with queue depth and schedulable crew.',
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
          resources = capacityWithChoreReserve(resources, state);
        }
        const capacity = phaseCapacity(state.clock, resources);
        const reserve = resolveOverheadReserveHours(state, resources);
        const milkingHoursReserved = reservePhaseShareHours(
          parlorHoursForState(state),
          capacity.windowHours,
        );
        const effectiveCrew = resources.crew;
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
        const queued = state.workOrders.filter(
          (order) => order.status === 'queued',
        ).length;
        const pausedWeather = state.workOrders.filter(
          (order) => order.status === 'paused_weather',
        ).length;
        const active = state.workOrders.filter(
          (order) => order.status === 'active',
        ).length;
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
        return {
          state,
          code: 'OK',
          data: {
            phase: state.clock.phase,
            sprayBillPricing: sprayBillPricing(state),
            windowHours: capacity.windowHours,
            crewHours: Math.max(
              0,
              Math.round((capacity.crewHours - milkingHoursReserved) * 1000) /
                1000,
            ),
            milkingHoursReserved,
            dutyHoursReserved: dutyHoursReservedForState(state),
            choreHoursReserved: choreReserveEnabled ? choreHours : 0,
            choreReservationEnabled: choreReserveEnabled,
            choreHoursByOperator: Object.fromEntries(
              choreHoursByOperatorForState(state),
            ),
            overheadReserveHours: reserve,
            overheadReserveHoursPerDay: overheadReserveHoursForState(state),
            availableCrewHours: crewAfterReserve.crewHours,
            ...ownerHoursForState(state),
            crew: effectiveCrew,
            effectiveCrew,
            machines: resources.machines,
            trucks: resources.trucks,
            boundMachines: boundMachines.size,
            schedulableMachines: Math.max(
              0,
              resources.machines - boundMachines.size,
            ),
            schedulableCrew: crewAfterReserve.slots,
            bindableCrew: resources.bindableCrew ?? effectiveCrew,
            schedulableBindableCrew:
              crewAfterReserve.crewHours > 0
                ? (resources.bindableCrew ?? effectiveCrew)
                : 0,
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
            workOrders: state.workOrders.length,
            queued,
            pausedWeather,
            active,
            pausedOrders,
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
        'Create a proposed field work order. Operations include till (default), plant, fertilize, spray, harvest, and stone_pick. Fertilizing requires product_id and rate_lb_ac; the product must be in inventory. stone_pick removes one stone-load class and requires an owned stone_picker machine; it is refused below the crop stone ceiling.',
      inputSchema: schemaWithExtraArgs('start_work_order', 'scheduler', {
        requiredAttachmentId: { type: 'string' },
        required_attachment_id: { type: 'string' },
        attachmentKind: { type: 'string' },
        attachment_kind: { type: 'string' },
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
      }),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const operation = stringArg(input, 'operation') || 'till';
        if (operation === 'fertilize') {
          return createFertilizerWorkOrder(state, args, context);
        }
        // Published implement capacity must reach the public work-order tool,
        // not only direct engine callers; otherwise a caller-supplied 6 m width
        // silently doubles a 3 m subsoiler's acres/hour.
        return createOperationWorkOrder(state, operation, args, undefined, {
          ...(context?.catalog?.equipment === undefined
            ? {}
            : { equipment: context.catalog.equipment }),
        });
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
        const paused = pauseWorkOrder(
          order,
          pausedKindForReason(reason),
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
        return {
          state: { ...cleanedState, workOrders },
          code: 'OK',
          data: cancelled,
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
        'Run a behind-the-machine check (dig_check, stand_count, coverage_check, spray_card, loss_check, bin_probe, feed_audit, calibration_check) against a prior order on the same field. Optional zoneId scopes to one zone (ZONE_NOT_FOUND when unknown). Consumes machine condition and the original machine settings; a precise setup passes, a vague one is caught with rework hours. Findings carry priced downstream effects: reseeds, drift records, ration corrections, spoilage response and uniformity fixes. Feed audits and bin probes read persisted ration and grain-moisture records; caller readings are ignored.',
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
          rationComponentsFed: { type: 'number' },
          ration_components_fed: { type: 'number' },
          rationComponentsExpected: { type: 'number' },
          ration_components_expected: { type: 'number' },
          grainMoisturePct: { type: 'number' },
          grain_moisture_pct: { type: 'number' },
        },
        ...WORK_ORDER_ID_ANY_OF,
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
        if (prior === undefined) {
          return { state, code: 'UNKNOWN_WORK_ORDER', data: { id: priorId } };
        }
        if (prior.status !== 'complete') {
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
        // REALISM: I — additive per-zone scoping (read-only validation).
        const verifyZoneId = stringArgAny(input, 'zoneId', 'zone_id');
        if (verifyZoneId.length > 0) {
          const verifyField = state.fields.find(
            (candidate) => candidate.id === prior.fieldId,
          );
          const known = (
            (verifyField?.zones ?? []) as readonly { id: string }[]
          ).some((zone) => zone.id === verifyZoneId);
          if (!known) {
            return {
              state,
              code: 'ZONE_NOT_FOUND',
              data: { fieldId: prior.fieldId, zoneId: verifyZoneId },
            };
          }
        }
        const rawCheck = stringArgAny(
          input,
          'checkKind',
          'check_kind',
          'check',
        );
        const checkKind =
          rawCheck.length === 0
            ? checkKindForOperation(prior.operation)
            : (VERIFY_CHECK_KINDS as readonly string[]).includes(rawCheck)
              ? (rawCheck as VerifyCheckKind)
              : null;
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
        const recorded = verificationOutcomeFor(state, prior.id, checkKind);
        if (recorded !== undefined) {
          return {
            state,
            code: 'OK',
            data: {
              orderId: recorded.verifyOrderId,
              priorOrderId: prior.id,
              fieldId: prior.fieldId,
              ...(verifyZoneId.length === 0 ? {} : { zoneId: verifyZoneId }),
              checkKind: recorded.checkKind,
              finding: recorded.finding,
              reasons: recorded.reasons,
              reworkHours: recorded.reworkHours,
              duplicate: true,
            },
          };
        }
        const calibrationKind: CalibrationKind | null =
          calibrationKindForCheck(checkKind);
        const standalone =
          calibrationKind === null &&
          VERIFY_CHECK_OPERATIONS[checkKind] === undefined;
        const machineId = stringArgAny(input, 'machineId', 'machine_id');
        const machine = state.machinery.machines.find(
          (candidate) => candidate.machineId === machineId,
        );
        if (!standalone) {
          if (machine === undefined) {
            return { state, code: 'UNKNOWN_ID', data: { machineId } };
          }
          if (machine.condition <= 0 || machine.outOfService === true) {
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
        // Quality gates grade the work's own machine and operator when the
        // order still carries them; a completed order releases its bindings,
        // so only then does the booked inspector supply the fallback.
        const workResources = verificationResourcesForOrder(
          state,
          checkKind,
          prior,
        );
        const evidence = verificationEvidenceForState(state, checkKind, prior);
        const loggedActions = (state.extendedSystems?.operationsLog ?? [])
          .filter((entry) => entry.targetId === prior.fieldId)
          .map((entry) => entry.action);
        const outcome = evaluateVerificationCheck({
          checkKind,
          machineCondition:
            workResources.machineCondition ??
            machine?.condition ??
            VERIFY_MIN_CONDITION,
          effectData: prior.effectData,
          workerSkill: workResources.workerSkill ?? worker?.skill ?? 1.5,
          calibrationOverdue:
            workResources.calibrationOverdue ??
            (calibrationKind === null || machine?.calibrationDays === undefined
              ? undefined
              : calibrationOverdue(
                  calibrationKind,
                  machine.calibrationDays[calibrationKind],
                  dayOrdinal(state.clock.yearIndex, state.clock.day),
                )),
          auditReadings: evidence.auditReadings,
          loggedActions,
          state,
        });
        const field = state.fields.find(
          (candidate) => candidate.id === prior.fieldId,
        );
        if (field === undefined) {
          return {
            state,
            code: 'UNKNOWN_FIELD',
            data: { fieldId: prior.fieldId },
          };
        }
        const plan = planOperation(
          { acres: prior.acres, widthM: field.widthM, lengthM: field.lengthM },
          { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
        );
        const verifyAllocation = allocateWorkOrderId(
          state.workOrders,
          state.workOrderIdSequence,
        );
        const verifyId = `${verifyAllocation.id}-V`;
        const hoursNeeded =
          Math.ceil(prior.acres / Math.max(0.01, plan.areaRateAcH)) + 1;
        let verify = createWorkOrder({
          id: verifyId,
          operation: 'verify_field',
          fieldId: prior.fieldId,
          acres: prior.acres,
          plan,
          createdTick: state.clock.ticks,
          effectData: { kind: 'verify_field', checkKind },
        });
        let next: FarmState;
        if (standalone) {
          verify = completeWorkOrder(
            advanceWorkOrder(
              activateWorkOrder(
                reserveWorkOrder(verify, 'STANDALONE-AUDIT', operatorId),
                state.clock.ticks,
              ),
              hoursNeeded,
              state.clock.ticks,
            ),
          );
          next = {
            ...state,
            workOrderIdSequence: verifyAllocation.sequence,
          };
        } else {
          const staged: FarmState = {
            ...state,
            workOrderIdSequence: verifyAllocation.sequence,
            workOrders: [...state.workOrders, verify],
          };
          const activated = activateOperationWorkOrder(
            staged,
            { id: verifyId, machineId, operatorId },
            context?.capacityResources ?? DEFAULT_CAPACITY_RESOURCES,
            undefined,
            context?.seed,
          );
          if (activated.code !== 'OK') {
            return { state, code: activated.code, data: activated.data };
          }
          const active = activated.data as WorkOrderState;
          if (active.status !== 'active') {
            return {
              state: activated.state,
              code: 'OVER_CAPACITY',
              data: {
                ...asRecord(activated.data),
                enablingTool: 'end_phase',
              },
            };
          }
          verify = completeWorkOrder(
            advanceWorkOrder(active, hoursNeeded, staged.clock.ticks),
          );
          next = activated.state;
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
        // first, independent of check kind and operator; each finding books its own follow-up.
        let followUpOrderId: string | undefined;
        let replantFeasible: boolean | undefined;
        let downstreamCode = 'VERIFY_PASS';
        let extraCostCents = 0;
        let spoilageDockedCents = 0;
        if (outcome.finding === 'ISSUE_FOUND') {
          downstreamCode = 'VERIFY_ISSUE';
          const missing = missingRecordFindings(outcome);
          if (missing > 0) {
            const priced = priceMissingRecord(next, missing);
            next = priced.state;
            extraCostCents = priced.costCents;
            downstreamCode = 'MISSING_RECORD_REFILE';
          } else if (checkKind === 'stand_count') {
            downstreamCode = 'VERIFY_RESEED';
            if (prior.effectData?.kind === 'plant_crop') {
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
                  seedUnits: 0,
                  seedUnit: 'unit',
                  populationFactor: 1,
                  replant: true,
                },
              });
              next = {
                ...next,
                workOrderIdSequence: replantAllocation.sequence,
                workOrders: [...next.workOrders, replant],
              };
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
          } else if (checkKind === 'bin_probe') {
            downstreamCode = 'BIN_SPOILAGE_RESPONSE';
            const cropId =
              prior.effectData?.kind === 'harvest_crop'
                ? prior.effectData.cropId
                : undefined;
            if (cropId !== undefined) {
              let docked = 0;
              const inventory = next.inventory.map((lot) => {
                if (lot.productId !== cropId || lot.valueCents <= 0) return lot;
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
          }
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
                    message: `${checkKind} on ${prior.fieldId} found ${outcome.reasons.join(', ')}`,
                  },
                ],
              }
            : {}),
        };
        next = withAutoRecordedWorkOrders(next);
        next = recordVerificationOutcome(
          next,
          checkKind,
          outcome,
          prior.id,
          verifyId,
        );
        return {
          state: next,
          code: 'OK',
          data: {
            orderId: verifyId,
            priorOrderId: prior.id,
            fieldId: prior.fieldId,
            ...(verifyZoneId.length === 0 ? {} : { zoneId: verifyZoneId }),
            ...(prior.zoneProgress === undefined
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
        const decision = autoResumeDecision(
          order,
          resumeContextFor(state, order, resumeSeed(context)),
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
              : { decisionCode: decision.code, reason: decision.reason }),
            sunkCostCents:
              decision.action === 'cancel' ? decision.sunkCostCents : 0,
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
        'Attach resume gates (min_soil_temp, max_soil_moisture, wind_below, no_rain_next_ticks) to a paused work order, or action:clear to remove them.',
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
                'operator is unavailable (ill, injured, exhausted) or not qualified for this operation',
              enablingTask: 'reassign the order to another qualified worker',
            },
          };
        }
        const decision = autoResumeDecision(
          order,
          resumeContextFor(state, order, resumeSeed(context)),
        );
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
          (order) => resumeContextFor(state, order, seed),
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
  return {
    currentDay: state.clock.day,
    currentYearIndex: state.clock.yearIndex,
    windowOpen: resumeWindowOpen(order, state.clock.day, state.clock.yearIndex),
    operatorAvailable: true,
    // Manual resume/activate calls may lift an operator pause; the automatic
    // Night path does not. TTL, window and resume gates still apply.
    allowOperatorResume: true,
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
