/** Tools for companion crops and cover-crop grazing. */
import {
  coverTerminationReady,
  grazeCoverCrop,
  INTERCROP_MIN_TERMINATION_AGE_DAYS,
  INTERCROP_PROFILES,
  intercropAlerts,
  intercropFactor,
  isIntercropId,
  plantIntercrop,
  terminateIntercrop,
} from '../../engine/intercropping.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[crops#Crops and soil#Intercropping and polyculture]]
/** Tool entries for the intercropping surface. */
export const intercroppingToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 151,
    tool: {
      name: 'plant_intercrop',
      domain: 'field_work',
      action: 'plant_intercrop',
      phase: 'M/A/E',
      description:
        'Plant a priced clover, vetch, cereal rye, oats-nurse or cover_mix interseed companion. Creates standing forage that can be grazed or terminated for a nitrogen credit; cover_mix uses the catalog 70/16/7 blend and is the only interseed-allowed crop.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const companionId = stringArgAny(input, 'companionId', 'companion_id');
        if (!isIntercropId(companionId)) {
          return { state, code: 'UNKNOWN_PRODUCT', data: { companionId } };
        }
        const result = plantIntercrop(state, fieldId, companionId, state.clock);
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { fieldId, companionId } };
      },
    },
  },
  {
    order: 152,
    tool: {
      name: 'graze_cover_crop',
      domain: 'field_work',
      action: 'graze_cover_crop',
      phase: 'M/A/E',
      available: (state) => state.livestock.length > 0,
      prerequisite: 'livestock',
      description:
        'Graze standing cover forage into a herd feed reserve. Paid, rest-limited and returns manure nutrients to the field.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const herdId = stringArgAny(input, 'herdId', 'herd_id');
        const days = numberArg(input, 'days', 1);
        const result = grazeCoverCrop(
          state,
          fieldId,
          herdId,
          days,
          state.clock,
          typeof context?.seed === 'string' ? context.seed : 'farmbench',
        );
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : {
              state,
              code: result.code,
              data: {
                fieldId,
                herdId,
                ...(result.code === 'UNSUPPORTED_SPECIES'
                  ? { enablingTool: 'buy_livestock' }
                  : {}),
              },
            };
      },
    },
  },
  {
    order: 153,
    tool: {
      name: 'terminate_intercrop',
      domain: 'field_work',
      action: 'terminate_intercrop',
      phase: 'M/A/E',
      description:
        'Terminate a companion crop, returning biomass nitrogen to soil and residue to the field.',
      invoke: (state, args) => {
        const fieldId = stringArgAny(asRecord(args), 'fieldId', 'field_id');
        const companionField = state.fields.find(
          (field) =>
            field.id === fieldId &&
            field.intercrop !== undefined &&
            field.intercrop.terminatedYearIndex === undefined,
        );
        const boundTerminate =
          companionField === undefined
            ? state.workOrders.find(
                (order) =>
                  order.fieldId === fieldId &&
                  order.operation === 'terminate_cover' &&
                  order.machineId !== null &&
                  (order.status === 'active' || order.status === 'reserved'),
              )
            : undefined;
        if (companionField === undefined && boundTerminate === undefined) {
          return {
            state,
            code: 'ENABLING_TOOL_REQUIRED',
            data: {
              fieldId,
              enablingTool: 'terminate_crop',
              alternativeTool: 'start_work_order',
              workOrderOperation: 'terminate_cover',
            },
          };
        }
        const result = terminateIntercrop(state, fieldId, state.clock);
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { fieldId } };
      },
    },
  },
  {
    order: 154,
    tool: {
      name: 'get_intercrop_status',
      domain: 'field_work',
      action: 'get_intercrop_status',
      phase: '*',
      readOnly: true,
      description:
        'Report companion crops, grazing bouts, quality factor and standing alerts. Read-only.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: {
          fields: state.fields
            .filter((field) => field.intercrop !== undefined)
            .map((field) => {
              const intercrop = field.intercrop;
              const age =
                (state.clock.yearIndex - (intercrop?.plantedYearIndex ?? 0)) *
                  365 +
                state.clock.day -
                (intercrop?.plantedDay ?? 1);
              const lastGrazing = intercrop?.grazing.at(-1);
              const restDays =
                lastGrazing === undefined
                  ? null
                  : (state.clock.yearIndex - lastGrazing.yearIndex) * 365 +
                    state.clock.day -
                    lastGrazing.day;
              const profile =
                intercrop === undefined
                  ? undefined
                  : INTERCROP_PROFILES[
                      intercrop.companionId as keyof typeof INTERCROP_PROFILES
                    ];
              return {
                fieldId: field.id,
                ...intercrop,
                ageDays: intercrop === undefined ? 0 : age,
                forageKgHa: field.forageKgHa ?? 0,
                nitrogenCreditKgHa: profile?.nitrogenCreditKgHa ?? 0,
                restDays,
                parasiteLoad:
                  (
                    field as typeof field & {
                      readonly coverGrazingPaddock?: {
                        readonly parasiteLoad?: number;
                      };
                    }
                  ).coverGrazingPaddock?.parasiteLoad ?? 0,
                minimumTerminationAgeDays: INTERCROP_MIN_TERMINATION_AGE_DAYS,
                terminationEligible: coverTerminationReady(field, state.clock),
                qualityFactor: intercropFactor(field, state.clock),
              };
            }),
          alerts: intercropAlerts(state).length,
        },
      }),
    },
  },
];
