/** Agent tool for frost nights, stock water, pivot service and drainage. */

import type { FarmState } from '../../engine/state/types.ts';
import { setOutletBlocked } from '../../engine/tile-drainage.ts';
import {
  armFrostProtection,
  checkStockWater,
  installTroughHeater,
  MAX_FROST_ARMS_PER_NIGHT,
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
import { dailyWeather } from '../../engine/weather.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationResult,
} from '../registry-types.ts';
import { createWinteriseIrrigationWorkOrder } from '../registry-work-orders.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';

// @lat: [[catalog-domains#Catalog domains#Water, sensors, and contracts]]
const WATER_OPS_ACTIONS = [
  'frost',
  'trough',
  'heater',
  'pivot',
  'outlet',
  'block',
  'unblock',
  'status',
  'winterise',
] as const;

const waterOpsInputSchema: Record<string, unknown> = (() => {
  const base = schemaWithExtraArgs('manage_water_ops', 'water', {
    targetDay: { type: 'number' },
    target_day: { type: 'number' },
    forecastMinC: { type: 'number' },
    forecast_min_c: { type: 'number' },
  });
  const properties = base['properties'] as Record<string, unknown>;
  const action = { type: 'string', enum: [...WATER_OPS_ACTIONS] };
  return { ...base, properties: { ...properties, action, verb: action } };
})();

function winteriseTargetFieldId(state: FarmState): string {
  const irrigated = state.fields.filter((field) =>
    hasIrrigationSystem({
      ...(state.water === undefined ? {} : { water: state.water }),
      fieldId: field.id,
      ...(field.pivotUniformityPct === undefined
        ? {}
        : { pivotUniformityPct: field.pivotUniformityPct }),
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
        'Water operations: arm frost protection for the next night, check a herd’s stock water, install a trough heater, service a pivot (uniformity only; it does not winterise), winterise an irrigated field ahead of the hard-freeze deadline, set a drainage outlet, block/unblock a tile outlet, or read water-operations status.',
      inputSchema: waterOpsInputSchema,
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
            const eligibility = frostProtectionEligibility({
              ...(frostCropId === undefined ? {} : { cropId: frostCropId }),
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
              frostCropId,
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
            const result = createWinteriseIrrigationWorkOrder(state, {
              ...input,
              fieldId: targetFieldId,
            });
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
                enablingTool:
                  action === 'block'
                    ? 'manage_water_ops action:unblock'
                    : 'manage_water_ops action:block',
              },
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
