/** Defines agent tools for creating, inspecting, and resuming scheduled work. */
import {
  type CalibrationKind,
  calibrationOverdue,
} from '../../engine/calibration.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { dayOrdinal } from '../../engine/machinery.ts';
import { autoResumeAllowed } from '../../engine/operational-rule-helpers.ts';
import { planOperation } from '../../engine/physics.ts';
import {
  availableCrewHours,
  capacityResourcesForState,
  DEFAULT_CAPACITY_RESOURCES,
  overheadReserveHoursForState,
  phaseCapacity,
  resolveOverheadReserveHours,
  schedulableCrewSlots,
} from '../../engine/scheduler/capacity.ts';
import {
  AUTO_CANCEL_PAUSED_DAYS,
  autoResumeDecision,
  clearResumeConditions,
  createResumeTelemetry,
  isPaused,
  predictedClearTick,
  recordResume,
  reorderWorkOrder,
  setResumeConditions,
  sortPausedOrdersForResume,
} from '../../engine/scheduler/carry-over.ts';
import type { WorkOrderState } from '../../engine/scheduler/work-orders.ts';
import {
  activateWorkOrder,
  advanceWorkOrder,
  cancelWorkOrder,
  completeWorkOrder,
  createWorkOrder,
  pauseWorkOrder,
  reserveWorkOrder,
  resumeWorkOrder,
} from '../../engine/scheduler/work-orders.ts';
import {
  VERIFY_CHECK_KINDS,
  type VerifyCheckKind,
} from '../../engine/state/foundation-seams.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  appendInstructionAudit,
  nextAuditId,
  scoreWorkInstruction,
} from '../../engine/task-assignments.ts';
import {
  calibrationKindForCheck,
  checkKindForOperation,
  evaluateVerificationCheck,
} from '../../engine/verification.ts';
import { dailyWeather } from '../../engine/weather.ts';
import { ownerStatusPayload } from '../../engine/wellbeing-system.ts';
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

// @lat: [[tool-catalog#Tool catalog#Field and animals]]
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
        'Return the current phase capacity snapshot with the overhead reserve held back, queue depth and schedulable crew.',
      invoke: (state, _args, context) => {
        const resources = capacityResourcesForState(
          state,
          context?.capacityResources ?? DEFAULT_CAPACITY_RESOURCES,
        );
        const capacity = phaseCapacity(state.clock, resources);
        const reserve = resolveOverheadReserveHours(state, resources);
        const effectiveCrew = resources.crew;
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
        // Readout only (no behavior change): per paused order the first
        // forecast tick clearing its resume gates (null when the supplied
        // forecast never clears, which is the briefing's "no predicted
        // clear tick"), plus the night-block resume telemetry and the live
        // owner status line.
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
            windowHours: capacity.windowHours,
            crewHours: capacity.crewHours,
            overheadReserveHours: reserve,
            overheadReserveHoursPerDay: overheadReserveHoursForState(state),
            availableCrewHours: availableCrewHours(capacity, reserve),
            crew: effectiveCrew,
            effectiveCrew,
            machines: resources.machines,
            trucks: resources.trucks,
            boundMachines: boundMachines.size,
            schedulableMachines: Math.max(
              0,
              resources.machines - boundMachines.size,
            ),
            schedulableCrew: schedulableCrewSlots(effectiveCrew, reserve),
            workOrders: state.workOrders.length,
            queued,
            pausedWeather,
            active,
            pausedOrders,
            resumeTelemetry:
              state.extendedSystems?.resumeTelemetry ?? createResumeTelemetry(),
            ownerStatus: ownerStatusPayload({
              wellbeing: state.extendedSystems?.wellbeing,
              ownerInjury: state.extendedSystems?.ownerInjury,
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
        'Create a proposed field work order. Fertilizing requires product_id and rate_lb_ac; the product must be in inventory.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const operation = stringArg(input, 'operation') || 'till';
        if (operation === 'fertilize') {
          return createFertilizerWorkOrder(state, args, context);
        }
        return createOperationWorkOrder(state, operation, args);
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
      invoke: (state, args, context) =>
        activateOperationWorkOrder(
          state,
          args,
          context?.capacityResources ?? DEFAULT_CAPACITY_RESOURCES,
          context?.catalog?.equipment
            ? { equipment: context.catalog.equipment }
            : undefined,
        ),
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
          'operator',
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
        const workOrders = [...state.workOrders];
        workOrders[index] = cancelled;
        return { state: { ...state, workOrders }, code: 'OK', data: cancelled };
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
        return {
          state: { ...state, workOrders },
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
        'Run a behind-the-machine check (dig_check, stand_count, coverage_check, spray_card, loss_check, bin_probe, feed_audit, calibration_check) against a prior order on the same field. Optional zoneId scopes to one zone (ZONE_NOT_FOUND when unknown). Consumes machine condition and the original machine settings; a precise setup passes, a vague one is caught with rework hours. Findings carry priced downstream effects: reseeds, drift records, ration corrections, spoilage response and uniformity fixes. Feed audits read rationComponentsFed/Expected; bin probes read grainMoisturePct.',
      invoke: (state, args) => {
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
        const machineId = stringArgAny(input, 'machineId', 'machine_id');
        const machine = state.machinery.machines.find(
          (candidate) => candidate.machineId === machineId,
        );
        if (machine === undefined) {
          return { state, code: 'UNKNOWN_ID', data: { machineId } };
        }
        if (machine.condition <= 0 || machine.outOfService === true) {
          return { state, code: 'MACHINE_OUT_OF_SERVICE', data: { machineId } };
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
          return { state, code: 'NO_OPERATOR', data: { operatorId } };
        }
        if (worker !== undefined && worker.fatigue >= 90) {
          return {
            state,
            code: 'OPERATOR_EXHAUSTED',
            data: { operatorId, fatigue: worker.fatigue },
          };
        }
        // Behind-the-machine checks consume the calibration debit, not a
        // parallel engine: an overdue planter/sprayer/combine routine behind
        // the matching check is itself a first-pass finding. Machines that
        // never entered the calibration regime (no stamped debit, same gate
        // as the machinery tick) are judged on settings alone. Standalone
        // audits (feed_audit, calibration_check) carry no calibration debit.
        const calibrationKind: CalibrationKind | null =
          calibrationKindForCheck(checkKind);
        // Standalone audits read agent-measured context: the ration counted
        // at the bunk (feed_audit) and the metered grain moisture (bin_probe).
        const rationFed = numberArg(
          input,
          'rationComponentsFed',
          numberArg(input, 'ration_components_fed', Number.NaN),
        );
        const rationExpected = numberArg(
          input,
          'rationComponentsExpected',
          numberArg(input, 'ration_components_expected', Number.NaN),
        );
        const grainMoisture = numberArg(
          input,
          'grainMoisturePct',
          numberArg(input, 'grain_moisture_pct', Number.NaN),
        );
        const outcome = evaluateVerificationCheck({
          checkKind,
          machineCondition: machine.condition,
          effectData: prior.effectData,
          workerSkill: worker?.skill ?? 1.5,
          calibrationOverdue:
            calibrationKind === null || machine.calibrationDays === undefined
              ? undefined
              : calibrationOverdue(
                  calibrationKind,
                  machine.calibrationDays[calibrationKind],
                  dayOrdinal(state.clock.yearIndex, state.clock.day),
                ),
          auditReadings: {
            ...(Number.isFinite(rationFed)
              ? { rationComponentsFed: rationFed }
              : {}),
            ...(Number.isFinite(rationExpected)
              ? { rationComponentsExpected: rationExpected }
              : {}),
            ...(Number.isFinite(grainMoisture)
              ? { grainMoisturePct: grainMoisture }
              : {}),
          },
          ...(state.extendedSystems?.operationsLog === undefined
            ? {}
            : {
                loggedActions: state.extendedSystems.operationsLog.map(
                  (entry) => entry.action,
                ),
              }),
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
        const verifyId = `WO-${String(state.workOrders.length + 1).padStart(3, '0')}-V`;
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
        verify = completeWorkOrder(
          advanceWorkOrder(
            activateWorkOrder(
              reserveWorkOrder(verify, machineId, operatorId),
              state.clock.ticks,
            ),
            hoursNeeded,
            state.clock.ticks,
          ),
        );
        const rawInstruction =
          typeof input['instructionText'] === 'string'
            ? input['instructionText'].trim()
            : '';
        let next = state;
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
        // Priced downstream effects: no observation is dead. A stand-count
        // finding proposes the reseed against the originating planting; a
        // spray-card finding files the drift record; a feed-audit finding
        // orders the ration correction; a bin-probe finding docks spoiled
        // grain; a calibration finding books the uniformity fix.
        let followUpOrderId: string | undefined;
        let downstreamCode = 'VERIFY_PASS';
        let extraCostCents = 0;
        let spoilageDockedCents = 0;
        if (outcome.finding === 'ISSUE_FOUND') {
          downstreamCode = 'VERIFY_ISSUE';
          if (checkKind === 'stand_count') {
            downstreamCode = 'VERIFY_RESEED';
            if (prior.effectData?.kind === 'plant_crop') {
              followUpOrderId = `WO-${String(next.workOrders.length + 1).padStart(3, '0')}-R`;
              const replant = createWorkOrder({
                id: followUpOrderId,
                operation: 'plant',
                fieldId: prior.fieldId,
                acres: prior.acres,
                plan,
                createdTick: next.clock.ticks,
                effectData: {
                  kind: 'plant_crop',
                  cropId: prior.effectData.cropId,
                  seedUnits: 0,
                  seedUnit: 'unit',
                  populationFactor: 1,
                  replant: true,
                },
              });
              next = {
                ...next,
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
        next = {
          ...next,
          workOrders: [...next.workOrders, verify],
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
      invoke: (state, args) => {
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
        const decision = autoResumeDecision(order, {
          currentDay: state.clock.day,
          windowOpen: order.dueDay === null || state.clock.day <= order.dueDay,
          operatorAvailable: order.operatorId !== null,
        });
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
            data: { reason: errorMessageFrom(error) },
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
        if (order === undefined || !isPaused(order)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { workOrderId, reason: 'order is not paused' },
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
        const observed = observedFromArgs(input);
        const decision = autoResumeDecision(order, {
          currentDay: state.clock.day,
          windowOpen: order.dueDay === null || state.clock.day <= order.dueDay,
          operatorAvailable: true,
          ...(observed === undefined ? {} : { observed }),
        });
        if (decision.action !== 'resume') {
          return {
            state,
            code: decision.code,
            data: {
              workOrderId,
              action: decision.action,
              reason: decision.reason,
              ...(decision.action === 'cancel'
                ? { sunkCostCents: decision.sunkCostCents }
                : {}),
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
];

/** Wraps an unknown throw into a plain message for a validation envelope. */
function errorMessageFrom(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Builds observed resume conditions from optional tool arguments. */
function observedFromArgs(input: Readonly<Record<string, unknown>>) {
  const values = {
    soilTempC: numberArg(input, 'soilTempC', Number.NaN),
    soilMoistureMm: numberArg(input, 'soilMoistureMm', Number.NaN),
    windMps: numberArg(input, 'windMps', Number.NaN),
    rainNextTicks: numberArg(input, 'rainNextTicks', Number.NaN),
  };
  return Object.values(values).some((value) => !Number.isFinite(value))
    ? undefined
    : values;
}
