/** Agent tool for the opt-in forage enterprise. */
import {
  availableForageKg,
  FORAGE_CROPS,
  FORAGE_EMERGENCY_FEED_LOT_PREFIX,
  FORAGE_STORAGE,
  FORAGE_TEST_TURNAROUND_DAYS,
  forageAlerts,
  forageBudgetClosure,
  forageCoverDays,
  forageCutBlockReason,
  forageCutWindow,
  forageFor,
  forageStorageStatus,
  isForageCropId,
  isForageStorageId,
  projectForageWindrows,
  setForageBudget,
  testForageLot,
} from '../engine/forage.ts';
import type { FarmState } from '../engine/state/types.ts';
import { dailyWeather } from '../engine/weather.ts';
import { schemaWithExtraArgs } from './registry/schema-extras.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationResult,
} from './registry-types.ts';
import { createOperationWorkOrder } from './registry-work-orders.ts';

// @lat: [[crops#Crops and soil#Forage enterprise]]
const FORAGE_OPERATIONS = ['mow_forage', 'rake_forage', 'bale_forage'] as const;

/** Single entry point for forage harvest, testing and feed budgeting. */
export const forageToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 24.85,
    tool: {
      name: 'manage_forage',
      domain: 'field_work',
      action: 'manage_forage',
      phase: 'M/A/E',
      description:
        'Forage harvest and feed: schedule a mow/rake/bale work order, test a baled lot with a delayed noisy result, set winter head-day cover for livestock that eat hay/silage (usable inventory counts; Night buys only a deficit), or read inventory and cover days.',
      inputSchema: schemaWithExtraArgs('manage_forage', 'field_work', {
        action: { type: 'string' },
        operation: { type: 'string' },
        fieldId: { type: 'string' },
        field_id: { type: 'string' },
        cropId: { type: 'string' },
        crop_id: { type: 'string' },
        forage: { type: 'string' },
        acres: { type: 'number', minimum: 0 },
        storageId: { type: 'string' },
        lotId: { type: 'string' },
        targetHeadDays: { type: 'number', minimum: 0 },
        note: { type: 'string' },
        budget: { type: 'number', minimum: 0 },
      }),
      invoke: (
        state: FarmState,
        args: unknown,
        context,
      ): ToolInvocationResult => {
        const input = asRecord(args);
        const action = stringArgAny(input, 'action', 'verb');
        switch (action) {
          case 'schedule': {
            const operation = stringArgAny(input, 'operation');
            if (!FORAGE_OPERATIONS.includes(operation as never)) {
              return { state, code: 'VALIDATION_ERROR', data: { operation } };
            }
            const cropId =
              stringArgAny(input, 'cropId', 'crop_id', 'forage') || 'alfalfa';
            if (!isForageCropId(cropId)) {
              return { state, code: 'UNKNOWN_PRODUCT', data: { cropId } };
            }
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            let orderInput: Record<string, unknown> = input;
            let resolvedCropId = cropId;
            if (operation === 'mow_forage') {
              const nonterminal = (status: string): boolean =>
                status !== 'complete' &&
                status !== 'cancelled' &&
                status !== 'failed';
              const conflictingOrder = state.workOrders.find(
                (order) =>
                  order.fieldId === fieldId &&
                  nonterminal(order.status) &&
                  (order.operation === 'harvest' ||
                    (order.effectData?.kind === 'forage_field' &&
                      order.operation === 'mow_forage')),
              );
              if (conflictingOrder !== undefined) {
                return {
                  state,
                  code: 'PRECONDITION_FAILED',
                  data: {
                    fieldId,
                    workOrderId: conflictingOrder.id,
                    reason:
                      'finish or cancel the existing harvest/mow before cutting this field',
                  },
                };
              }
              const field = state.fields.find((item) => item.id === fieldId);
              const acres =
                typeof input['acres'] === 'number'
                  ? input['acres']
                  : field === undefined
                    ? 0
                    : field.cropStand === undefined
                      ? (field.pastureAcres ?? 0)
                      : field.acres;
              const blockReason = forageCutBlockReason(
                state,
                fieldId,
                cropId,
                acres,
                state.clock,
              );
              if (blockReason !== null) {
                return {
                  state,
                  code: blockReason,
                  data: {
                    fieldId,
                    cropId,
                    acres,
                    availableAcres:
                      field === undefined
                        ? 0
                        : field.cropStand === undefined
                          ? (field.pastureAcres ?? 0)
                          : field.acres,
                  },
                };
              }
            } else {
              const windrow = forageFor(state)?.fields.find(
                (item) => item.fieldId === fieldId && item.status !== 'baled',
              );
              if (windrow === undefined) {
                return {
                  state,
                  code: 'PREREQUISITE',
                  data: {
                    fieldId,
                    operation,
                    enablingTool: 'manage_forage',
                  },
                };
              }
              if (
                Object.hasOwn(input, 'zoneId') ||
                Object.hasOwn(input, 'zone_id') ||
                Object.hasOwn(input, 'zones')
              ) {
                return {
                  state,
                  code: 'VALIDATION_ERROR',
                  data: {
                    fieldId,
                    reason: 'forage follow-up orders must use the mowed area',
                  },
                };
              }
              const field = state.fields.find((item) => item.id === fieldId);
              const cutAcres = windrow.cutAcres ?? field?.acres;
              if (
                cutAcres === undefined ||
                !Number.isFinite(cutAcres) ||
                cutAcres <= 0
              ) {
                return {
                  state,
                  code: 'PRECONDITION_FAILED',
                  data: {
                    fieldId,
                    reason: 'windrow has no recorded cut acreage',
                    enablingTool: 'manage_forage',
                  },
                };
              }
              const requestedAcres = input['acres'];
              if (
                requestedAcres !== undefined &&
                (typeof requestedAcres !== 'number' ||
                  !Number.isFinite(requestedAcres) ||
                  Math.abs(requestedAcres - cutAcres) > 1e-9)
              ) {
                return {
                  state,
                  code: 'VALIDATION_ERROR',
                  data: {
                    fieldId,
                    acres: requestedAcres,
                    cutAcres,
                    reason: 'rake and bale acreage must match the mowed area',
                  },
                };
              }
              const requestedCropId = stringArgAny(
                input,
                'cropId',
                'crop_id',
                'forage',
              );
              if (
                requestedCropId.length > 0 &&
                requestedCropId !== windrow.cropId
              ) {
                return {
                  state,
                  code: 'VALIDATION_ERROR',
                  data: {
                    fieldId,
                    cropId: requestedCropId,
                    windrowCropId: windrow.cropId,
                  },
                };
              }
              resolvedCropId = windrow.cropId;
              orderInput = { ...input, acres: cutAcres };
            }
            const storageId =
              stringArgAny(input, 'storageId', 'storage_id') || 'barn';
            if (!isForageStorageId(storageId)) {
              return { state, code: 'UNKNOWN_PRODUCT', data: { storageId } };
            }
            return createOperationWorkOrder(state, operation, orderInput, {
              kind: 'forage_field',
              operation: operation as
                | 'mow_forage'
                | 'rake_forage'
                | 'bale_forage',
              cropId: resolvedCropId,
              storageId,
            });
          }
          case 'test': {
            const lotId = stringArgAny(input, 'lotId', 'lot_id');
            const result = testForageLot(state, lotId, state.clock);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { id: result.data.id },
                }
              : { state: result.state, code: result.code, data: { lotId } };
          }
          case 'budget': {
            const targetHeadDays = numberArg(input, 'targetHeadDays', 0);
            const note = stringArgAny(input, 'note', 'budget');
            const result = setForageBudget(
              state,
              targetHeadDays,
              note,
              state.clock,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    targetHeadDays,
                    coverDays: forageCoverDays(result.state),
                    budgetClosure: forageBudgetClosure(result.state),
                  },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { ...asRecord(result.data), targetHeadDays },
                };
          }
          case 'status': {
            const current = forageFor(state);
            const activeFields = (current?.fields ?? []).filter(
              (field) => field.status !== 'baled',
            );
            const seed = context?.seed ?? 'farmbench';
            const forecast = [0, 1, 2, 3, 4, 5, 6].map((offset) =>
              dailyWeather(seed, state.clock.day + offset),
            );
            const cutWindow =
              activeFields.length > 0 ? forageCutWindow(forecast) : undefined;
            return {
              state,
              code: 'OK' as const,
              data: {
                windrows: projectForageWindrows(
                  activeFields,
                  forecast,
                  state.clock.yearIndex * 365 + state.clock.day,
                ).map((windrow) => ({
                  ...windrow,
                  safeMoistureBandPct: [
                    windrow.safeMoistureMinPct,
                    windrow.safeMoistureMaxPct,
                  ],
                  cutMoistureBandPct: [
                    windrow.cutMoistureMinPct,
                    windrow.cutMoistureMaxPct,
                  ],
                })),
                lots: (current?.lots ?? []).map((lot) => ({
                  id: lot.id,
                  cropId: lot.cropId,
                  storageId: lot.storageId,
                  quantityKg: lot.quantityKg,
                  moisturePct: lot.moisturePct,
                  qualityPct: lot.qualityPct,
                  combustionRiskPct: lot.combustionRiskPct ?? 0,
                  testedRfv: lot.testedRfv ?? null,
                })),
                ...(cutWindow === undefined
                  ? {}
                  : {
                      cutWindow: {
                        ...cutWindow,
                        ...(cutWindow.canCut
                          ? {
                              enablingTool: 'manage_forage',
                              operation: 'mow_forage',
                            }
                          : {
                              enablingTool: 'manage_forage',
                              operation: 'mow_forage',
                              deferred: true,
                            }),
                      },
                    }),
                pendingTests: (current?.tests ?? []).filter(
                  (test) => test.rfv === undefined,
                ).length,
                availableKg: availableForageKg(state),
                coverDays: forageCoverDays(state),
                emergencyFeedLots: state.inventory
                  .filter(
                    (lot) =>
                      lot.id.startsWith(FORAGE_EMERGENCY_FEED_LOT_PREFIX) &&
                      lot.quantity > 0,
                  )
                  .map((lot) => ({
                    lotId: lot.id,
                    quantityKg: lot.quantity,
                    valueCents: lot.valueCents,
                  })),
                budget: current?.budget ?? null,
                budgetClosure: forageBudgetClosure(state),
                alerts: forageAlerts(state).map((alert) => alert.id),
                bands: {
                  crops: Object.entries(FORAGE_CROPS).map(
                    ([cropId, profile]) => ({
                      cropId,
                      label: profile.label,
                      targetMoisturePct: profile.targetMoisturePct,
                      safeMoistureBandPct: [...profile.safeMoistureBandPct],
                      cutMoistureBandPct: [...profile.cutMoistureBandPct],
                      baseQuality: profile.baseQuality,
                      yieldKgHa: profile.yieldKgHa,
                    }),
                  ),
                  storage: Object.entries(FORAGE_STORAGE).map(
                    ([storageId, profile]) => {
                      const headroom = forageStorageStatus(state).find(
                        (entry) => entry.storageId === storageId,
                      );
                      return {
                        storageId,
                        label: profile.label,
                        monthlyLossPct: profile.monthlyLossPct,
                        costCentsPerKg: profile.costCentsPerKg,
                        capacityKg: headroom?.capacityKg ?? 0,
                        occupiedKg: headroom?.occupiedKg ?? 0,
                        availableKg: headroom?.availableKg ?? 0,
                      };
                    },
                  ),
                },
                labTurnaroundDays: FORAGE_TEST_TURNAROUND_DAYS,
              },
            };
          }
          default:
            return { state, code: 'VALIDATION_ERROR', data: { action } };
        }
      },
    },
  },
];
