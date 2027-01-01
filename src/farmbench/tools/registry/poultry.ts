/** Agent tool for the opt-in poultry lifecycle domain. */
import {
  layerAgeFactor,
  layerBatchAgeDays,
  layerLayMultiplier,
  layerProductionFactor,
  placeChicks,
  poultryAlerts,
  poultryFlockObservation,
  registerPoultryCycle,
  setIncubatorEggs,
  setLayerLightProgram,
  startForcedMolt,
} from '../../engine/poultry.ts';
import type { HerdState } from '../../engine/state/herd-state.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationResult,
} from '../registry-types.ts';

// @lat: [[livestock#Livestock and apiary#Poultry lifecycle and hatchery]]
/** Single entry point for incubation, placement and layer programs. */
export const poultryToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 94.93,
    tool: {
      name: 'manage_poultry',
      domain: 'livestock',
      action: 'manage_poultry',
      phase: 'M/A/E',
      description:
        'Poultry lifecycle: register the domain, set incubator eggs (returns the hatch day and the day the chicks start laying after the 126-day rearing window), place hatched chicks, set layer lighting, force a molt, or read hatchery status. Unregistered flocks keep head-count purchasing with a yield dock until registered.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          action: {
            type: 'string',
            enum: ['register', 'set_eggs', 'place', 'light', 'molt', 'status'],
          },
          herdId: { type: 'string' },
          herd_id: { type: 'string' },
          batchId: { type: 'string' },
          batch_id: { type: 'string' },
          eggs: { type: 'number' },
          hours: { type: 'number', multipleOf: 1 },
          dry_run: { type: 'boolean' },
        },
        required: ['action'],
        allOf: [
          {
            anyOf: [
              {
                properties: {
                  action: { const: 'register' },
                  herdId: { type: 'string' },
                },
                required: ['action', 'herdId'],
              },
              {
                properties: {
                  action: { const: 'register' },
                  herd_id: { type: 'string' },
                },
                required: ['action', 'herd_id'],
              },
              {
                properties: {
                  action: { const: 'set_eggs' },
                  herdId: { type: 'string' },
                  eggs: { type: 'number' },
                },
                required: ['action', 'herdId', 'eggs'],
              },
              {
                properties: {
                  action: { const: 'set_eggs' },
                  herd_id: { type: 'string' },
                  eggs: { type: 'number' },
                },
                required: ['action', 'herd_id', 'eggs'],
              },
              {
                properties: {
                  action: { const: 'place' },
                  herdId: { type: 'string' },
                  batchId: { type: 'string' },
                },
                required: ['action', 'herdId', 'batchId'],
              },
              {
                properties: {
                  action: { const: 'place' },
                  herdId: { type: 'string' },
                  batch_id: { type: 'string' },
                },
                required: ['action', 'herdId', 'batch_id'],
              },
              {
                properties: {
                  action: { const: 'place' },
                  herd_id: { type: 'string' },
                  batchId: { type: 'string' },
                },
                required: ['action', 'herd_id', 'batchId'],
              },
              {
                properties: {
                  action: { const: 'place' },
                  herd_id: { type: 'string' },
                  batch_id: { type: 'string' },
                },
                required: ['action', 'herd_id', 'batch_id'],
              },
              {
                properties: {
                  action: { const: 'light' },
                  herdId: { type: 'string' },
                  batchId: { type: 'string' },
                  hours: { type: 'number', multipleOf: 1 },
                },
                required: ['action', 'herdId', 'hours'],
              },
              {
                properties: {
                  action: { const: 'light' },
                  herd_id: { type: 'string' },
                  batch_id: { type: 'string' },
                  hours: { type: 'number', multipleOf: 1 },
                },
                required: ['action', 'herd_id', 'hours'],
              },
              {
                properties: {
                  action: { const: 'molt' },
                  herdId: { type: 'string' },
                  batchId: { type: 'string' },
                },
                required: ['action', 'herdId'],
              },
              {
                properties: {
                  action: { const: 'molt' },
                  herd_id: { type: 'string' },
                  batch_id: { type: 'string' },
                },
                required: ['action', 'herd_id'],
              },
              {
                properties: { action: { const: 'status' } },
                required: ['action'],
              },
            ],
          },
        ],
      },
      invoke: (state: FarmState, args: unknown): ToolInvocationResult => {
        const input = asRecord(args);
        const action = stringArgAny(input, 'action', 'verb');
        // Light and molt are layer programs: a broiler batch must not take them
        // with no broiler consequence.
        if (action === 'light' || action === 'molt') {
          const herdId = stringArgAny(input, 'herdId', 'herd_id');
          const herd = state.livestock.find(
            (candidate) => candidate.id === herdId,
          );
          if (herd !== undefined && herd.speciesId !== 'layer') {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                herdId,
                speciesId: herd.speciesId,
                reason: 'light and molt are layer programs',
                enablingTool: 'manage_poultry action=status',
              },
            };
          }
        }
        switch (action) {
          case 'register': {
            const herdId = stringArgAny(input, 'herdId', 'herd_id');
            const result = registerPoultryCycle(state, herdId);
            return result.ok
              ? { state: result.state, code: 'OK' as const, data: { herdId } }
              : { state: result.state, code: result.code, data: { herdId } };
          }
          case 'set_eggs': {
            const herdId = stringArgAny(input, 'herdId', 'herd_id');
            const eggs = numberArg(input, 'eggs', 0);
            const result = setIncubatorEggs(state, herdId, eggs, state.clock);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    id: result.data.id,
                    eggs,
                    costCents: result.data.costCents,
                    ...(result.data.batchesPlanned === undefined
                      ? {}
                      : { batchesPlanned: result.data.batchesPlanned }),
                    ...(result.data.expectedPlacementDays === undefined
                      ? {}
                      : {
                          expectedPlacementDays:
                            result.data.expectedPlacementDays,
                        }),
                    ...(result.data.notStartedLayingUntilDays === undefined
                      ? {}
                      : {
                          notStartedLayingUntilDays:
                            result.data.notStartedLayingUntilDays,
                        }),
                  },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { herdId, eggs },
                };
          }
          case 'place': {
            const herdId = stringArgAny(input, 'herdId', 'herd_id');
            const batchId = stringArgAny(input, 'batchId', 'batch_id');
            const result = placeChicks(state, herdId, batchId, state.clock);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { id: batchId },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { herdId, batchId },
                };
          }
          case 'light': {
            const herdId = stringArgAny(input, 'herdId', 'herd_id');
            const hours = numberArg(input, 'hours', 12);
            const batchId = stringArgAny(input, 'batchId', 'batch_id');
            const result = setLayerLightProgram(
              state,
              herdId,
              hours,
              state.clock,
              batchId === '' ? undefined : batchId,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    id: result.data.id,
                    hours,
                    batchesUpdated: result.data.batchesUpdated ?? 1,
                    costCents: result.data.costCents,
                  },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { herdId, hours },
                };
          }
          case 'molt': {
            const herdId = stringArgAny(input, 'herdId', 'herd_id');
            const batchId = stringArgAny(input, 'batchId', 'batch_id');
            const result = startForcedMolt(
              state,
              herdId,
              state.clock,
              batchId === '' ? undefined : batchId,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { id: result.data.id },
                }
              : { state: result.state, code: result.code, data: { herdId } };
          }
          case 'status': {
            return {
              state,
              code: 'OK' as const,
              data: {
                herds: state.livestock
                  .filter((herd: HerdState) => herd.poultryCycle !== undefined)
                  .map((herd: HerdState) => {
                    const factor = layerProductionFactor(herd, state.clock);
                    const flock = poultryFlockObservation(herd, state.clock);
                    return {
                      herdId: herd.id,
                      head: herd.head,
                      moltCount: herd.poultryCycle?.moltCount ?? 0,
                      layMultiplier: factor.multiplier,
                      photoperiodHours: flock.photoperiodHours,
                      daysToMolt: flock.daysToMolt,
                      moltRecoveryRemaining: flock.moltRecoveryRemaining,
                      batches: (herd.poultryCycle?.batches ?? []).map(
                        (batch) => ({
                          id: batch.id,
                          kind: batch.kind,
                          phase: batch.phase,
                          eggsSet: batch.eggsSet,
                          hatched: batch.hatched,
                          birdCount: batch.birdCount,
                          photoperiodHours: batch.photoperiodHours ?? null,
                          shellQualityPct: batch.shellQualityPct ?? null,
                          moltDay: batch.moltDay ?? null,
                          ageDays: layerBatchAgeDays(batch, state.clock),
                          ageFactor: layerAgeFactor(batch, state.clock),
                          layMultiplier:
                            batch.phase === 'laying' &&
                            batch.moltDay !== undefined
                              ? 0.15
                              : layerLayMultiplier(batch, state.clock),
                        }),
                      ),
                    };
                  }),
                alerts: poultryAlerts(state).map((alert) => alert.id),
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
