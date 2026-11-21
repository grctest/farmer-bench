/** Agent tool for the opt-in forage enterprise. */
// @lat: [[crops#Forage enterprise]]
import {
  availableForageKg,
  FORAGE_CROPS,
  FORAGE_STORAGE,
  FORAGE_TEST_TURNAROUND_DAYS,
  forageAlerts,
  forageCoverDays,
  forageFor,
  isForageCropId,
  isForageStorageId,
  setForageBudget,
  testForageLot,
} from '../engine/forage.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationResult,
} from './registry-types.ts';
import { createOperationWorkOrder } from './registry-work-orders.ts';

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
        'Forage harvest and feed: schedule a mow/rake/bale work order, test a baled lot with a delayed noisy result, record a winter feed budget, or read inventory and cover days.',
      invoke: (state: FarmState, args: unknown): ToolInvocationResult => {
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
            const storageId =
              stringArgAny(input, 'storageId', 'storage_id') || 'barn';
            if (!isForageStorageId(storageId)) {
              return { state, code: 'UNKNOWN_PRODUCT', data: { storageId } };
            }
            return createOperationWorkOrder(state, operation, input, {
              kind: 'forage_field',
              operation: operation as
                | 'mow_forage'
                | 'rake_forage'
                | 'bale_forage',
              cropId,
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
                  },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { targetHeadDays },
                };
          }
          case 'status': {
            const current = forageFor(state);
            return {
              state,
              code: 'OK' as const,
              data: {
                windrows: (current?.fields ?? []).map((field) => {
                  const targetMoisturePct =
                    FORAGE_CROPS[field.cropId].targetMoisturePct;
                  return {
                    fieldId: field.fieldId,
                    cropId: field.cropId,
                    moisturePct: field.moisturePct,
                    qualityPct: field.qualityPct,
                    rainHits: field.rainHits,
                    status: field.status,
                    targetMoisturePct,
                    cureAdvice:
                      field.status === 'ready'
                        ? `ready to bale at or below ${targetMoisturePct}% moisture`
                        : `cure to ${targetMoisturePct}% moisture; rain raises moisture and lowers quality`,
                  };
                }),
                lots: (current?.lots ?? []).map((lot) => ({
                  id: lot.id,
                  cropId: lot.cropId,
                  storageId: lot.storageId,
                  quantityKg: lot.quantityKg,
                  moisturePct: lot.moisturePct,
                  qualityPct: lot.qualityPct,
                  testedRfv: lot.testedRfv ?? null,
                })),
                pendingTests: (current?.tests ?? []).filter(
                  (test) => test.rfv === undefined,
                ).length,
                availableKg: availableForageKg(state),
                coverDays: forageCoverDays(state),
                budget: current?.budget ?? null,
                alerts: forageAlerts(state).map((alert) => alert.id),
                bands: {
                  crops: Object.entries(FORAGE_CROPS).map(
                    ([cropId, profile]) => ({
                      cropId,
                      label: profile.label,
                      targetMoisturePct: profile.targetMoisturePct,
                      baseQuality: profile.baseQuality,
                      yieldKgHa: profile.yieldKgHa,
                    }),
                  ),
                  storage: Object.entries(FORAGE_STORAGE).map(
                    ([storageId, profile]) => ({
                      storageId,
                      label: profile.label,
                      monthlyLossPct: profile.monthlyLossPct,
                      costCentsPerKg: profile.costCentsPerKg,
                    }),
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
