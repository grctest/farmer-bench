/** Agent tool for frost nights, stock water, pivot service and drainage. */
// @lat: [[land-water#Water operations]]

import type { FarmState } from '../../engine/state/types.ts';
import {
  armFrostProtection,
  checkStockWater,
  installTroughHeater,
  servicePivot,
  setDrainageBlocked,
  setDrainageOutlet,
  waterOpsAlerts,
  waterOpsFor,
} from '../../engine/water-operations.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationResult,
} from '../registry-types.ts';

/** Single entry point for the opt-in water-operations domain. */
export const waterOpsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 105.1,
    tool: {
      name: 'manage_water_ops',
      domain: 'water',
      action: 'manage_water',
      phase: 'M/A/E',
      description:
        'Water operations: arm frost protection for the next night, check a herd’s stock water, install a trough heater, service a pivot, set a drainage outlet, block/unblock a tile outlet, or read water-operations status.',
      invoke: (
        state: FarmState,
        args: unknown,
        context?: { seed?: string },
      ): ToolInvocationResult => {
        const input = asRecord(args);
        const action = stringArgAny(input, 'action', 'verb');
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        switch (action) {
          case 'frost': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const result = armFrostProtection(state, fieldId, state.clock);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { id: result.data.id },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { fieldId, ...result.data },
                };
          }
          case 'trough': {
            const herdId = stringArgAny(input, 'herdId', 'herd_id');
            const result = checkStockWater(state, herdId, state.clock, seed);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { id: result.data.id },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { herdId, ...result.data },
                };
          }
          case 'heater': {
            const herdId = stringArgAny(input, 'herdId', 'herd_id');
            const result = installTroughHeater(state, herdId, state.clock);
            if (!result.ok) {
              return {
                state: result.state,
                code: result.code,
                data: { herdId, ...result.data },
              };
            }
            const livestock = result.state.livestock.map((herd) =>
              herd.id === herdId
                ? {
                    ...herd,
                    waterQuality: {
                      ...(herd.waterQuality ?? {}),
                      qualityScore: herd.waterQuality?.qualityScore ?? 1,
                      heated: true,
                      frozenFraction: 0,
                    },
                  }
                : herd,
            );
            return {
              state: { ...result.state, livestock },
              code: 'OK' as const,
              data: { herdId, heated: true, frozenFraction: 0 },
            };
          }
          case 'pivot': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const result = servicePivot(state, fieldId, state.clock);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { id: result.data.id },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { fieldId, ...result.data },
                };
          }
          case 'outlet': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const mode = stringArgAny(input, 'mode');
            if (mode !== 'free' && mode !== 'controlled') {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: { fieldId, mode },
              };
            }
            const result = setDrainageOutlet(state, fieldId, mode);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { fieldId, mode },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { fieldId, ...result.data },
                };
          }
          case 'block':
          case 'unblock': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const result = setDrainageBlocked(
              state,
              fieldId,
              action === 'block',
            );
            return {
              state: result.state,
              code: result.ok ? ('OK' as const) : result.code,
              data: { fieldId, ...result.data },
            };
          }
          case 'status': {
            const ops = waterOpsFor(state);
            return {
              state,
              code: 'OK' as const,
              data: {
                frostArms: ops.frostArms,
                troughChecks: ops.troughChecks.slice(-3),
                heatedTroughs: ops.heatedTroughs,
                pivots: state.fields
                  .filter((field) => field.pivotUniformityPct !== undefined)
                  .map((field) => ({
                    fieldId: field.id,
                    uniformityPct: field.pivotUniformityPct ?? null,
                  })),
                outlets: state.fields
                  .filter(
                    (field) => field.drainage?.outletControl !== undefined,
                  )
                  .map((field) => ({
                    fieldId: field.id,
                    mode: field.drainage?.outletControl ?? null,
                    setDay: field.drainage?.outletSetDay ?? null,
                  })),
                alerts: waterOpsAlerts(state).map((alert) => alert.id),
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
