/** Agent tool for cart assignment, custom crews and straw fate. */
import {
  assignGrainCart,
  bookCustomCrew,
  harvestLogisticsAlerts,
  harvestStarvationRisk,
  logisticsFor,
  releaseCustomCrew,
  releaseGrainCart,
  setStrawFate,
} from '../../engine/harvest-logistics.ts';
import { HARVEST_SUMMARY_RETENTION_YEARS } from '../../engine/harvest-summary.ts';
import { externalLaborAllowed } from '../../engine/labour-management.ts';
import { handHarvestLabourRequirementForCrop } from '../../engine/scheduler/capacity.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationResult,
} from '../registry-types.ts';

// @lat: [[crops#Crops and soil#Yield and harvest#Harvest summaries]]
/** Single entry point for harvest logistics. */
export const harvestLogisticsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 115.1,
    tool: {
      name: 'manage_harvest',
      domain: 'field_work',
      action: 'manage_harvest',
      phase: 'M/A/E',
      description:
        'Harvest logistics: assign a state-derived grain cart to a live harvest order (starvation is priced at settlement), release a cart, book/cancel a priced non-overlapping custom crew, set post-harvest straw fate (bale/chop/graze), or read the harvest-logistics status including the bounded per-field/crop-year harvest summaries (the year recap that survives rollover).',
      invoke: (state: FarmState, args: unknown): ToolInvocationResult => {
        const input = asRecord(args);
        const action = stringArgAny(input, 'action', 'verb');
        switch (action) {
          case 'cart': {
            const orderId = stringArgAny(input, 'orderId', 'order_id');
            const cartId = stringArgAny(input, 'cartId', 'cart_id');
            const result = assignGrainCart(state, orderId, cartId);
            if (!result.ok) {
              return {
                state: result.state,
                code: result.code,
                data: {
                  orderId,
                  cartId,
                  ...(result.code === 'NOT_FOUND'
                    ? { enablingTool: 'harvest_field' }
                    : {}),
                  ...(result.code === 'PRECONDITION_FAILED'
                    ? {
                        reason:
                          'cart assignment requires a live harvest work order',
                        enablingTool: 'get_work_orders',
                      }
                    : {}),
                },
              };
            }
            // The caller-supplied cartCapacityBu is never trusted: capacity is
            // derived from the farm's own grain tank (HL-06).
            return {
              state: result.state,
              code: 'OK' as const,
              data: {
                id: result.data.id,
                starvationRisk: harvestStarvationRisk(result.state, orderId),
                ...(input['cartCapacityBu'] === undefined
                  ? {}
                  : { ignoredArgs: ['cartCapacityBu'] }),
              },
            };
          }
          case 'release_cart':
          case 'release': {
            const orderId = stringArgAny(input, 'orderId', 'order_id');
            const cartId = stringArgAny(input, 'cartId', 'cart_id');
            const result = releaseGrainCart(state, orderId, cartId);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { orderId, cartId, released: true },
                }
              : {
                  state: result.state,
                  code: result.code === 'NOT_FOUND' ? 'NOT_FOUND' : result.code,
                  data: {
                    orderId,
                    cartId,
                    ...(result.code === 'NOT_FOUND'
                      ? { enablingTool: 'manage_harvest' }
                      : {}),
                  },
                };
          }
          case 'crew': {
            if (!externalLaborAllowed(state)) {
              return {
                state,
                code: 'EXTERNAL_LABOR_DISABLED' as const,
                data: {
                  action: 'crew',
                  reason:
                    'the run config disables external labour; custom crews are unavailable',
                  enablingTool: 'advance_one_day',
                },
              };
            }
            const crewId = stringArgAny(input, 'crewId', 'crew_id');
            if (crewId.length === 0) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: { field: 'crewId', reason: 'crewId must be non-empty' },
              };
            }
            const startDay = numberArg(input, 'startDay', state.clock.day);
            const days = numberArg(input, 'days', 1);
            const cropId = stringArgAny(input, 'cropId', 'crop_id');
            const acres = numberArg(input, 'acres', 1);
            const requirement =
              cropId.length === 0
                ? null
                : handHarvestLabourRequirementForCrop(cropId, acres);
            const result = bookCustomCrew(
              state,
              crewId,
              startDay,
              days,
              state.clock,
              requirement,
              acres,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    id: result.data.id,
                    costCents: result.data.costCents,
                    yearIndex: state.clock.yearIndex,
                    ...(requirement === null ? {} : { requirement }),
                  },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: {
                    crewId,
                    ...(requirement === null ? {} : { requirement }),
                  },
                };
          }
          case 'cancel_crew': {
            const crewId = stringArgAny(input, 'crewId', 'crew_id');
            if (crewId.length === 0) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: { field: 'crewId', reason: 'crewId must be non-empty' },
              };
            }
            const result = releaseCustomCrew(state, crewId);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { crewId, cancelled: true },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { crewId },
                };
          }
          case 'straw': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            if (fieldId.length === 0) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: { field: 'fieldId', reason: 'fieldId must be non-empty' },
              };
            }
            const fate = stringArgAny(input, 'fate');
            if (fate !== 'bale' && fate !== 'chop' && fate !== 'graze') {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: { fieldId, fate },
              };
            }
            const result = setStrawFate(state, fieldId, fate);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { fieldId, fate },
                }
              : { state: result.state, code: result.code, data: { fieldId } };
          }
          case 'status': {
            return {
              state,
              code: 'OK' as const,
              data: {
                carts: logisticsFor(state).carts,
                crews: logisticsFor(state).crews,
                strawFates: state.fields
                  .filter((field) => field.strawFate !== undefined)
                  .map((field) => ({
                    fieldId: field.id,
                    fate: field.strawFate ?? null,
                  })),
                alerts: harvestLogisticsAlerts(state),
                // Year recap: every retained field/crop-year summary, oldest
                // first, bounded to the most recent four crop years.
                harvestSummaries: state.harvestSummaries ?? [],
                harvestSummaryRetentionYears: HARVEST_SUMMARY_RETENTION_YEARS,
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
