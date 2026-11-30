/** Agent tool for frost nights, stock water, pivot service and drainage. */
// @lat: [[land-water#Water operations]]

import type { FarmState } from '../../engine/state/types.ts';
import { setOutletBlocked } from '../../engine/tile-drainage.ts';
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
  frostGuardActiveOn,
  frostProtectionEligibility,
} from '../../engine/water-rights.ts';
import { dailyWeather } from '../../engine/weather.ts';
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
            const field = state.fields.find((item) => item.id === fieldId);
            const targetRaw = input['targetDay'] ?? input['target_day'];
            const targetDay =
              typeof targetRaw === 'number' ? targetRaw : undefined;
            if (
              targetDay !== undefined &&
              (!Number.isInteger(targetDay) ||
                targetDay < state.clock.day ||
                targetDay > 365)
            ) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: { fieldId, targetDay },
              };
            }
            const forecastRaw =
              input['forecastMinC'] ?? input['forecast_min_c'];
            const forecastMinC =
              typeof forecastRaw === 'number' && Number.isFinite(forecastRaw)
                ? forecastRaw
                : undefined;
            const forecastDay = targetDay ?? state.clock.day;
            const eligibility = frostProtectionEligibility({
              ...(field?.cropStand === undefined
                ? {}
                : { cropId: field.cropStand.cropId }),
              forecastMinC:
                forecastMinC ?? dailyWeather(seed, forecastDay).tMinC,
            });
            if (!eligibility.eligible) {
              return {
                state,
                code: eligibility.code,
                data: { fieldId, thresholdC: eligibility.thresholdC ?? null },
              };
            }
            const result = armFrostProtection(
              state,
              fieldId,
              state.clock,
              field?.cropStand?.cropId,
              {
                ...(targetDay === undefined ? {} : { targetDay }),
                ...(forecastMinC === undefined ? {} : { forecastMinC }),
              },
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { ...result.data },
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
            if (!result.ok) {
              return {
                state: result.state,
                code: result.code,
                data: { fieldId, ...result.data },
              };
            }
            // The pure tile helper is the single writer of the blocked-outlet
            // seam; `setDrainageBlocked` only locates and validates the field.
            const fields = result.state.fields.map((field) =>
              field.id === fieldId && field.drainage !== undefined
                ? {
                    ...field,
                    drainage: setOutletBlocked(
                      field.drainage,
                      action === 'block',
                    ),
                  }
                : field,
            );
            return {
              state: { ...result.state, fields },
              code: 'OK' as const,
              data: {
                fieldId,
                ...result.data,
                outletBlocked: action === 'block',
                enablingTool: action === 'block' ? 'unblock' : 'block',
              },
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
                frostGuards: state.fields
                  .filter((field) =>
                    frostGuardActiveOn(
                      field.frostGuardOrdinal,
                      state.clock.yearIndex,
                      state.clock.day,
                    ),
                  )
                  .map((field) => ({
                    fieldId: field.id,
                    survivalFactor: field.frostGuardSurvivalFactor ?? null,
                  })),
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
