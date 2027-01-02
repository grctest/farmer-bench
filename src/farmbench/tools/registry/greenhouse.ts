/** Agent tool for greenhouse climate control and under-cover IPM.
 * Purpose: the under-cover IPM action shares the engine release seam so a
 * protected-crop release cannot bypass the crop/pest gate or skip an input lot.
 * Owner: tools/registry; Sync: `beneficialId`, `lotId` and the incompatibility
 * code must stay registered in `tool-codes.ts`. */
import {
  type BeneficialId,
  beneficialReleasedToday,
  beneficialTargetsCrop,
  isBeneficialId,
  releaseBeneficials,
} from '../../engine/beneficials.ts';
import {
  disableGreenhouseClimate,
  enableGreenhouseClimate,
  fieldHasBeneficialTarget,
  greenhouseAlerts,
  greenhouseEnergyRateForDay,
  greenhouseFor,
  greenhouseSettlementDiseaseFactor,
  releaseGreenhouseBeneficials,
  STICKY_PEST_ALERT_THRESHOLD,
  scoutGreenhouse,
  serviceGreenhouseClimate,
  setGreenhouseClimate,
} from '../../engine/greenhouse-climate.ts';
import {
  protectedCoverAcres,
  protectedCoverShare,
} from '../../engine/protected-cultivation.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  transplantAlerts,
  transplantBenchCapacityCells,
} from '../../engine/transplants.ts';
import { dailyWeather, weatherForStateRead } from '../../engine/weather.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationResult,
} from '../registry-types.ts';

// @lat: [[crops#Crops and soil#Greenhouse climate and IPM]]
const GREENHOUSE_ACTIONS = [
  'enable',
  'disable',
  'service',
  'climate',
  'scout',
  'beneficials',
  'status',
] as const;

/** Single entry point for the opt-in greenhouse domain. */
export const greenhouseToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 110.1,
    tool: {
      name: 'manage_greenhouse',
      domain: 'field_work',
      action: 'manage_greenhouse',
      actions: GREENHOUSE_ACTIONS,
      phase: 'M/A/E',
      description:
        'Protected cultivation: enable or disable the climate loop, set vent/heat/closed mode, scout sticky cards, release biologicals (optional lotId consumes a persisted beneficial input lot), service a faulted controller, or read climate status. Incompatible beneficials are rejected before charging. Unmanaged structures keep the flat frost buffer.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          action: { type: 'string', enum: [...GREENHOUSE_ACTIONS] },
          verb: { type: 'string', enum: [...GREENHOUSE_ACTIONS] },
          fieldId: { type: 'string' },
          field_id: { type: 'string' },
          mode: { type: 'string', enum: ['vent', 'heat', 'closed'] },
          setpointC: { type: 'number', minimum: 2, maximum: 40 },
          targetHumidityPct: { type: 'number', minimum: 30, maximum: 95 },
          beneficialId: { type: 'string' },
          beneficial: { type: 'string' },
          beneficial_id: { type: 'string' },
          lotId: { type: 'string' },
          lot_id: { type: 'string' },
        },
      },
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
          case 'enable': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const result = enableGreenhouseClimate(state, fieldId, state.clock);
            return result.ok
              ? { state: result.state, code: 'OK' as const, data: { fieldId } }
              : {
                  state,
                  code: result.code,
                  data: {
                    fieldId,
                    ...(result.enablingTool === undefined
                      ? {}
                      : { enablingTool: result.enablingTool }),
                    ...(result.reason === undefined
                      ? {}
                      : { reason: result.reason }),
                  },
                };
          }
          case 'disable': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const result = disableGreenhouseClimate(state, fieldId);
            return result.ok
              ? { state: result.state, code: 'OK' as const, data: { fieldId } }
              : { state, code: result.code, data: { fieldId } };
          }
          case 'service': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const result = serviceGreenhouseClimate(
              state,
              fieldId,
              state.clock,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { fieldId, costCents: result.data.costCents },
                }
              : { state, code: result.code, data: { fieldId } };
          }
          case 'climate': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const mode = stringArgAny(input, 'mode') as
              | 'vent'
              | 'heat'
              | 'closed';
            const setpointC = numberArg(input, 'setpointC', 18);
            const targetHumidityArg = input['targetHumidityPct'];
            const targetHumidityPct =
              typeof targetHumidityArg === 'number' &&
              Number.isFinite(targetHumidityArg)
                ? targetHumidityArg
                : undefined;
            const result = setGreenhouseClimate(
              state,
              fieldId,
              mode,
              setpointC,
              targetHumidityPct,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    fieldId,
                    mode,
                    targetHumidityPct:
                      greenhouseFor(result.state, fieldId)?.targetHumidityPct ??
                      targetHumidityPct ??
                      70,
                  },
                }
              : {
                  state,
                  code: result.code,
                  data: {
                    fieldId,
                    ...(result.enablingTool === undefined
                      ? {}
                      : { enablingTool: result.enablingTool }),
                    ...(result.reason === undefined
                      ? {}
                      : { reason: result.reason }),
                  },
                };
          }
          case 'scout': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const result = scoutGreenhouse(state, fieldId, state.clock, seed);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    id: result.data.id,
                    stickyCount:
                      greenhouseFor(result.state, fieldId)?.stickyCount ?? 0,
                  },
                }
              : {
                  state,
                  code: result.code,
                  data: {
                    fieldId,
                    ...(result.enablingTool === undefined
                      ? {}
                      : { enablingTool: result.enablingTool }),
                    ...(result.reason === undefined
                      ? {}
                      : { reason: result.reason }),
                  },
                };
          }
          case 'beneficials': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const field = state.fields.find((item) => item.id === fieldId);
            if (field === undefined) {
              return {
                state,
                code: 'UNKNOWN_FIELD',
                data: {
                  message: 'unknown field',
                  enablingTool: 'get_fields',
                  fieldId,
                },
              };
            }
            if (field.cropStand === undefined) {
              return { state, code: 'NO_ACTIVE_CROP', data: { fieldId } };
            }
            const requested = stringArgAny(
              input,
              'beneficialId',
              'beneficial',
              'beneficial_id',
            );
            if (!isBeneficialId(requested)) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: { fieldId, requested },
              };
            }
            const beneficialId: BeneficialId = requested;
            if (!beneficialTargetsCrop(beneficialId, field.cropStand.cropId)) {
              return {
                state,
                code: 'INCOMPATIBLE_BENEFICIAL',
                data: { fieldId, beneficialId },
              };
            }
            const climate = greenhouseFor(state, fieldId);
            if (climate === undefined) {
              return {
                state,
                code: 'ENABLING_TOOL_REQUIRED',
                data: {
                  fieldId,
                  enablingTool: 'manage_greenhouse',
                  requiredAction: 'enable',
                },
              };
            }
            if (beneficialReleasedToday(field, beneficialId, state.clock)) {
              return {
                state,
                code: 'PRECONDITION_FAILED',
                data: {
                  fieldId,
                  beneficialId,
                  code: 'DUPLICATE_RELEASE',
                  reason:
                    'a release of this beneficial is already recorded today',
                },
              };
            }
            const lotId = stringArgAny(input, 'lotId', 'lot_id');
            const paid = releaseBeneficials(
              state,
              fieldId,
              beneficialId,
              state.clock,
              {
                cropId: field.cropStand.cropId,
                ...(lotId.length === 0 ? {} : { lotId }),
              },
            );
            if (!paid.ok) {
              return { state, code: paid.code, data: { fieldId } };
            }
            // Mirror the single field record's expiry into the climate seam so
            // the pest-suppression and disease-pressure windows cannot diverge.
            const recorded = (
              paid.state.fields.find((candidate) => candidate.id === fieldId)
                ?.beneficials ?? []
            ).find((release) => release.id === paid.releaseId);
            const expiresOrdinal =
              recorded === undefined
                ? undefined
                : recorded.releasedYearIndex * 365 + recorded.untilDay;
            const result = releaseGreenhouseBeneficials(
              paid.state,
              fieldId,
              expiresOrdinal === undefined ? {} : { expiresOrdinal },
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { fieldId, beneficialId, costCents: paid.costCents },
                }
              : { state, code: result.code, data: { fieldId } };
          }
          case 'status': {
            return {
              state,
              code: 'OK' as const,
              data: {
                fields: state.fields
                  .filter((field) => field.greenhouseClimate !== undefined)
                  .map((field) => {
                    const climate = greenhouseFor(state, field.id);
                    const weather =
                      weatherForStateRead({
                        seed,
                        climate: state.climate,
                        yearIndex: state.clock.yearIndex,
                        day: state.clock.day,
                      }) ?? dailyWeather(seed, state.clock.day);
                    const coverShare =
                      field.protectedStructure === undefined
                        ? 1
                        : protectedCoverShare(field);
                    const diseaseFactor =
                      climate === undefined
                        ? 1
                        : 1 +
                          (greenhouseSettlementDiseaseFactor(
                            seed,
                            state.clock.day,
                            climate,
                            weather,
                          ) -
                            1) *
                            coverShare;
                    return {
                      fieldId: field.id,
                      coveredAcres: protectedCoverAcres(field),
                      transplantBenchCells: transplantBenchCapacityCells(field),
                      mode: climate?.mode ?? null,
                      setpointC: climate?.setpointC ?? null,
                      humidityPct: climate?.humidityPct ?? null,
                      targetHumidityPct: climate?.targetHumidityPct ?? 70,
                      degreeHours: climate?.degreeHours ?? 0,
                      stickyCount: climate?.stickyCount ?? 0,
                      beneficialReleases: climate?.beneficialReleases ?? 0,
                      fault: climate?.fault ?? null,
                      energyRateCentsPerNight:
                        climate === undefined
                          ? null
                          : greenhouseEnergyRateForDay(
                              seed,
                              state.clock.day,
                              climate,
                              weather,
                            ) * Math.max(1, protectedCoverAcres(field)),
                      diseaseFactor,
                      nextTool:
                        climate !== undefined &&
                        climate.fault !== undefined &&
                        state.clock.yearIndex * 365 + state.clock.day <=
                          climate.fault.untilDay
                          ? 'manage_greenhouse action=service'
                          : (climate?.stickyCount ?? 0) >=
                              STICKY_PEST_ALERT_THRESHOLD
                            ? fieldHasBeneficialTarget(field)
                              ? 'manage_greenhouse action=beneficials'
                              : 'manage_greenhouse action=scout'
                            : 'manage_greenhouse action=climate',
                    };
                  }),
                transplantBatches: (
                  state.extendedSystems?.transplants?.batches ?? []
                ).map((batch) => ({
                  batchId: batch.id,
                  cropId: batch.cropId,
                  nurseryFieldId: batch.fieldId,
                  cells: batch.cells,
                  healthPct: batch.healthPct ?? 100,
                  readyYearIndex: batch.readyYearIndex,
                  readyDay: batch.readyDay,
                  readyThroughYearIndex: batch.readyThroughYearIndex,
                  readyThroughDay: batch.readyThroughDay,
                })),
                alerts: greenhouseAlerts(state).map((alert) => alert.id),
                transplantAlerts: transplantAlerts(state).map((alert) => ({
                  id: alert.id,
                  message: alert.message,
                  severity: alert.severity,
                  requires: alert.requires,
                  enablingTool: alert.enablingTool,
                })),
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
