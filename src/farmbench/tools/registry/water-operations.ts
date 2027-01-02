/** Agent tool for frost nights, stock water, pivot service and drainage. */

import type { FarmState } from '../../engine/state/types.ts';
import {
  effectiveDrainageCoefficientMmPerDay,
  recordTileInspection,
} from '../../engine/tile-drainage.ts';
import {
  armFrostProtection,
  checkStockWater,
  installTroughHeater,
  MAX_FROST_ARMS_PER_NIGHT,
  replantFieldWorkOrderAlias,
  servicePivot,
  setDrainageBlocked,
  setDrainageOutlet,
  waterOpsAlerts,
  waterOpsFor,
} from '../../engine/water-operations.ts';
import {
  cropDayOrdinal,
  frostGuardActiveOn,
  frostProtectionEligibility,
  hasIrrigationSystem,
  winterisationStatus,
} from '../../engine/water-rights.ts';
import {
  dailyWeather,
  fieldWeatherProfileForField,
  weatherForField,
} from '../../engine/weather.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';
import { createWinteriseIrrigationWorkOrder } from '../registry-work-orders.ts';

// @lat: [[catalog-domains#Catalog domains#Water, sensors, and contracts]]
const WATER_OPS_ACTIONS = [
  'frost',
  'trough',
  'heater',
  'pivot',
  'outlet',
  'block',
  'unblock',
  'inspect',
  'status',
  'winterise',
  'replant',
] as const;

const waterOpsInputSchema: Record<string, unknown> = (() => {
  const action = { type: 'string', enum: [...WATER_OPS_ACTIONS] };
  return {
    type: 'object',
    additionalProperties: false,
    properties: {
      action,
      verb: action,
      fieldId: { type: 'string' },
      field_id: { type: 'string' },
      herdId: { type: 'string' },
      herd_id: { type: 'string' },
      mode: { type: 'string' },
      targetDay: { type: 'number' },
      target_day: { type: 'number' },
      forecastMinC: { type: 'number' },
      forecast_min_c: { type: 'number' },
      machineId: { type: 'string' },
      machine_id: { type: 'string' },
      operator: { type: 'string' },
      operator_id: { type: 'string' },
    },
  };
})();

function winteriseTargetFieldId(state: FarmState): string {
  const irrigated = state.fields.filter((field) =>
    hasIrrigationSystem({
      ...(state.water === undefined ? {} : { water: state.water }),
      fieldId: field.id,
      ...(field.pivotUniformityPct === undefined
        ? {}
        : { pivotUniformityPct: field.pivotUniformityPct }),
      ...(field.parcelFeatures === undefined
        ? {}
        : { parcelFeatures: field.parcelFeatures }),
    }),
  );
  const pending = irrigated.find(
    (field) =>
      !winterisationStatus({
        ...(field.winterisedYearIndex === undefined
          ? {}
          : { winterisedYearIndex: field.winterisedYearIndex }),
        ...(field.winterisedDay === undefined
          ? {}
          : { winterisedDay: field.winterisedDay }),
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
      }).winterised,
  );
  return (pending ?? irrigated[0])?.id ?? '';
}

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
        'Water operations: arm frost protection for the next night, check a herd’s stock water, install a trough heater, service a pivot (uniformity only; it does not winterise), winterise an irrigated field ahead of the hard-freeze deadline, set a drainage outlet, block/unblock a tile outlet, inspect a tile run to stamp the last-inspection record, replant a failed stand with replacement seed, or read water-operations status.',
      inputSchema: waterOpsInputSchema,
      invoke: (
        state: FarmState,
        args: unknown,
        context?: ToolInvocationContext,
      ): ToolInvocationResult => {
        const input = asRecord(args);
        const action = stringArgAny(input, 'action', 'verb');
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        switch (action) {
          case 'frost': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const field = state.fields.find((item) => item.id === fieldId);
            // An annual stand names its crop; a dedicated perennial block has
            // no cropStand but still carries a hardiness-table crop id.
            const frostCropId =
              field?.cropStand?.cropId ?? field?.perennialBlock?.cropId;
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
            // Seeded fallback resolves the field's own microclimate so the
            // arming verdict agrees with get_weather_forecast /
            // get_field_microclimate (FR-04).
            const seededForecastMinC =
              field === undefined
                ? dailyWeather(seed, forecastDay).tMinC
                : weatherForField({
                    seed,
                    ...(state.climate === undefined
                      ? {}
                      : { climate: state.climate }),
                    yearIndex: state.clock.yearIndex,
                    day: forecastDay,
                    fieldId: field.id,
                    profile: fieldWeatherProfileForField(field),
                  }).tMinC;
            // The seeded run weather is the only frost authority: a caller
            // cannot forge a -50C forecast to buy a guard on a warm night.
            const ignoredArgs: string[] =
              forecastMinC !== undefined &&
              Math.abs(forecastMinC - seededForecastMinC) > 1e-9
                ? ['forecastMinC']
                : [];
            const eligibility = frostProtectionEligibility({
              ...(frostCropId === undefined ? {} : { cropId: frostCropId }),
              forecastMinC: seededForecastMinC,
            });
            if (!eligibility.eligible) {
              return {
                state,
                code: eligibility.code,
                data: {
                  fieldId,
                  thresholdC: eligibility.thresholdC ?? null,
                  forecastMinC: seededForecastMinC,
                  ...(ignoredArgs.length === 0
                    ? {}
                    : { ignoredArgs, callerForecastMinC: forecastMinC }),
                },
              };
            }
            const result = armFrostProtection(
              state,
              fieldId,
              state.clock,
              frostCropId,
              {
                ...(targetDay === undefined ? {} : { targetDay }),
                forecastMinC: seededForecastMinC,
              },
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    ...result.data,
                    ...(ignoredArgs.length === 0
                      ? {}
                      : { ignoredArgs, callerForecastMinC: forecastMinC }),
                  },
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
                  // Publish the whole round outcome: the agent must be able to
                  // tell a frozen trough from a clear one and see what it paid.
                  data: { ...result.data },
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
                    stockWaterClearDay: state.clock.day,
                  }
                : herd,
            );
            return {
              state: { ...result.state, livestock },
              code: 'OK' as const,
              data: {
                herdId,
                heated: true,
                frozenFraction: 0,
                costCents: result.data.costCents,
              },
            };
          }
          case 'pivot': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const result = servicePivot(state, fieldId, state.clock);
            const field = state.fields.find((item) => item.id === fieldId);
            const winterisation =
              field === undefined
                ? undefined
                : winterisationStatus({
                    ...(field.winterisedYearIndex === undefined
                      ? {}
                      : { winterisedYearIndex: field.winterisedYearIndex }),
                    ...(field.winterisedDay === undefined
                      ? {}
                      : { winterisedDay: field.winterisedDay }),
                    yearIndex: state.clock.yearIndex,
                    day: state.clock.day,
                  });
            // Service does not winterise: past the hard-freeze deadline the
            // agent is pointed at the priced close-out instead of paying the
            // same fee and staying exposed to the burst bill.
            const overdue =
              winterisation?.overdue === true
                ? {
                    winterisation,
                    warnings: [
                      `winterisation_overdue:pivot_service_does_not_winterise; hard-freeze deadline day ${winterisation.dueDay}`,
                    ],
                    enablingTool: 'winterise_irrigation',
                  }
                : {};
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { id: result.data.id, ...overdue },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { fieldId, ...result.data, ...overdue },
                };
          }
          case 'winterise': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const targetFieldId =
              fieldId.length > 0 ? fieldId : winteriseTargetFieldId(state);
            if (targetFieldId.length === 0) {
              return {
                state,
                code: 'NO_IRRIGATION_SYSTEM',
                data: {
                  fieldId: '',
                  reason: 'field has no irrigation system to winterise',
                },
              };
            }
            const result = createWinteriseIrrigationWorkOrder(
              state,
              {
                ...input,
                fieldId: targetFieldId,
              },
              context,
            );
            return {
              state: result.state,
              code: result.code,
              data: { fieldId: targetFieldId, ...asRecord(result.data) },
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
            return {
              state: result.state,
              code: 'OK' as const,
              data: {
                fieldId,
                ...result.data,
                outletBlocked: action === 'block',
                enablingTool:
                  action === 'block'
                    ? 'manage_water_ops action:unblock'
                    : 'manage_water_ops action:block',
              },
            };
          }
          case 'inspect': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const field = state.fields.find((item) => item.id === fieldId);
            if (field === undefined) {
              return {
                state,
                code: 'UNKNOWN_FIELD',
                data: { fieldId, enablingTool: 'get_fields' },
              };
            }
            if (field.drainage?.tileInstalled !== true) {
              return {
                state,
                code: 'NOT_FOUND',
                data: {
                  fieldId,
                  reason:
                    'tile drainage must be installed before an inspection',
                  enablingTool: 'install_tile',
                  enablingArgs: { fieldId },
                },
              };
            }
            const drainage = recordTileInspection(field.drainage, state.clock);
            return {
              state: {
                ...state,
                fields: state.fields.map((item) =>
                  item.id === fieldId ? { ...item, drainage } : item,
                ),
              },
              code: 'OK' as const,
              data: {
                fieldId,
                tileConditionPct: Math.round(
                  (drainage.tileCondition ?? 1) * 100,
                ),
                tileBlowout: drainage.tileBlowout === true,
                effectiveDrainageMmPerDay: effectiveDrainageCoefficientMmPerDay(
                  drainage,
                  state.clock.day,
                ),
                lastTileInspectionDay: state.clock.day,
                lastTileInspectionYear: state.clock.yearIndex,
                enablingTool:
                  drainage.tileBlowout === true
                    ? 'repair_tile'
                    : 'manage_water_ops action:outlet',
              },
            };
          }
          case 'replant': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const result = replantFieldWorkOrderAlias(
              state,
              fieldId,
              state.clock,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { ...result.data, enablingTool: 'get_field_status' },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { fieldId, ...(result.data ?? {}) },
                };
          }
          case 'status': {
            const ops = waterOpsFor(state);
            const nowOrdinal = cropDayOrdinal(
              state.clock.yearIndex,
              state.clock.day,
            );
            const pendingTonight = ops.frostArms.filter(
              (arm) =>
                !arm.resolved &&
                cropDayOrdinal(arm.targetYearIndex, arm.targetDay) ===
                  nowOrdinal,
            );
            const pendingArms = ops.frostArms.filter((arm) => !arm.resolved);
            const pendingByTargetDay = [
              ...new Set(pendingArms.map((arm) => arm.targetDay)),
            ]
              .sort((left, right) => left - right)
              .map((targetDay) => ({
                targetDay,
                pending: pendingArms.filter(
                  (arm) => arm.targetDay === targetDay,
                ).length,
              }));
            return {
              state,
              code: 'OK' as const,
              data: {
                frostArms: ops.frostArms,
                // Remaining arming capacity is part of the orientation read,
                // not something an agent only learns from a failed arm.
                frostArmCapacity: {
                  max: MAX_FROST_ARMS_PER_NIGHT,
                  used: pendingTonight.length,
                  remaining: Math.max(
                    0,
                    MAX_FROST_ARMS_PER_NIGHT - pendingTonight.length,
                  ),
                  targetDay: state.clock.day,
                  // Future-night capacity so a pre-armed target day is visible.
                  pendingByTargetDay,
                },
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
                    (field) =>
                      field.drainage?.outletControl !== undefined ||
                      field.drainage?.outletBlocked === true,
                  )
                  .map((field) => ({
                    fieldId: field.id,
                    mode: field.drainage?.outletControl ?? null,
                    setDay: field.drainage?.outletSetDay ?? null,
                    outletBlocked: field.drainage?.outletBlocked === true,
                    blockedSinceDay:
                      field.drainage?.outletBlockedSinceDay ?? null,
                    effectiveDrainageMmPerDay:
                      field.drainage === undefined
                        ? 0
                        : Math.round(
                            effectiveDrainageCoefficientMmPerDay(
                              field.drainage,
                              state.clock.day,
                            ) * 10,
                          ) / 10,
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
