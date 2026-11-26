/** Agent tool for greenhouse climate control and under-cover IPM. */
// @lat: [[crops#Greenhouse climate and IPM]]
import {
  type BeneficialId,
  isBeneficialId,
  releaseBeneficials,
} from '../../engine/beneficials.ts';
import {
  enableGreenhouseClimate,
  greenhouseAlerts,
  greenhouseDiseaseFactorForDay,
  greenhouseFor,
  releaseGreenhouseBeneficials,
  scoutGreenhouse,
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
        'Protected cultivation: enable the climate loop, set vent/heat/closed mode, scout sticky cards, release biologicals, or read climate status. Unmanaged structures keep the flat frost buffer.',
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
            const requested = stringArgAny(input, 'beneficialId', 'beneficial');
            const beneficialId: BeneficialId = isBeneficialId(requested)
              ? requested
              : 'lady_beetle';
            const paid = releaseBeneficials(
              state,
              fieldId,
              beneficialId,
              state.clock,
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
                      diseaseFactor:
                        climate === undefined
                          ? 1
                          : greenhouseDiseaseFactorForDay(
                              seed,
                              state.clock.day,
                              climate,
                            ),
                    };
                  }),
                alerts: greenhouseAlerts(state).map((alert) => alert.id),
                transplantAlerts: transplantAlerts(state).map((alert) => ({
                  id: alert.id,
                  message: alert.message,
                  severity: alert.severity,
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
