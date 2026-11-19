/** Agent tool for the opt-in poultry lifecycle domain. */
// @lat: [[livestock#Poultry lifecycle and hatchery]]
import {
  layerLayMultiplier,
  placeChicks,
  poultryAlerts,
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
        'Poultry lifecycle: register the domain, set incubator eggs, place hatched chicks, set layer lighting, force a molt, or read hatchery status. Unregistered flocks keep head-count purchasing and daily egg accrual unchanged.',
      invoke: (state: FarmState, args: unknown): ToolInvocationResult => {
        const input = asRecord(args);
        const action = stringArgAny(input, 'action', 'verb');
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
                  data: { id: result.data.id, eggs },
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
            const result = setLayerLightProgram(
              state,
              herdId,
              hours,
              state.clock,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { id: result.data.id, hours },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { herdId, hours },
                };
          }
          case 'molt': {
            const herdId = stringArgAny(input, 'herdId', 'herd_id');
            const result = startForcedMolt(state, herdId, state.clock);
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
                  .map((herd: HerdState) => ({
                    herdId: herd.id,
                    head: herd.head,
                    moltCount: herd.poultryCycle?.moltCount ?? 0,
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
                        layMultiplier: layerLayMultiplier(batch),
                      }),
                    ),
                  })),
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
