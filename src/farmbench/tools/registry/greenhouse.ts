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
  MAX_BENEFICIAL_RELEASES_PER_FIELD,
  releaseBeneficials,
} from '../../engine/beneficials.ts';
import {
  activeGreenhouseBeneficialReleaseCount,
  disableGreenhouseClimate,
  enableGreenhouseClimate,
  fieldHasBeneficialTarget,
  greenhouseAlerts,
  greenhouseFor,
  greenhouseSettlementDiseaseFactor,
  releaseGreenhouseBeneficials,
  STICKY_PEST_ALERT_THRESHOLD,
  scoutGreenhouse,
  serviceGreenhouseClimate,
  setGreenhouseClimate,
} from '../../engine/greenhouse-climate.ts';
import { protectedCoverAcres } from '../../engine/protected-cultivation.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { transplantAlerts } from '../../engine/transplants.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationResult,
} from '../registry-types.ts';

// @lat: [[crops#Crops and soil#Greenhouse climate and IPM]]
/** Single entry point for the opt-in greenhouse domain. */
export const greenhouseToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 110.1,
    tool: {
      name: 'manage_greenhouse',
      domain: 'field_work',
      action: 'manage_greenhouse',
      phase: 'M/A/E',
      description:
        'Protected cultivation: enable or disable the climate loop, set vent/heat/closed mode, scout sticky cards, release biologicals (optional lotId consumes a persisted beneficial input lot), service a faulted controller, or read climate status. Incompatible beneficials are rejected before charging. Unmanaged structures keep the flat frost buffer.',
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
              : { state, code: result.code, data: { fieldId } };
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
            const targetHumidityPct = numberArg(input, 'targetHumidityPct', 70);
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
                  data: { fieldId, mode, targetHumidityPct },
                }
              : { state, code: result.code, data: { fieldId } };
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
              : { state, code: result.code, data: { fieldId } };
          }
          case 'beneficials': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const field = state.fields.find((item) => item.id === fieldId);
            if (field === undefined) {
              return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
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
            if (
              activeGreenhouseBeneficialReleaseCount(climate, state.clock) >=
              MAX_BENEFICIAL_RELEASES_PER_FIELD
            ) {
              return {
                state,
                code: 'RECORD_CAP_EXCEEDED',
                data: { fieldId, beneficialId },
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
            const result = releaseGreenhouseBeneficials(paid.state, fieldId);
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
                    return {
                      fieldId: field.id,
                      coveredAcres: protectedCoverAcres(field),
                      mode: climate?.mode ?? null,
                      setpointC: climate?.setpointC ?? null,
                      humidityPct: climate?.humidityPct ?? null,
                      targetHumidityPct: climate?.targetHumidityPct ?? 70,
                      degreeHours: climate?.degreeHours ?? 0,
                      stickyCount: climate?.stickyCount ?? 0,
                      beneficialReleases: climate?.beneficialReleases ?? 0,
                      fault: climate?.fault ?? null,
                      diseaseFactor:
                        climate === undefined
                          ? 1
                          : greenhouseSettlementDiseaseFactor(
                              seed,
                              state.clock.day,
                              climate,
                            ),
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
