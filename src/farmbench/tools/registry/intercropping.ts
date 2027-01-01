/** Tools for companion crops and cover-crop grazing. */
import {
  grazeCoverCrop,
  INTERCROP_MIN_TERMINATION_AGE_DAYS,
  intercropAlerts,
  intercropSummaryFor,
  isIntercropId,
  plantIntercrop,
  RUMINANT_SPECIES,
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
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const companionId = stringArgAny(input, 'companionId', 'companion_id');
        if (!isIntercropId(companionId)) {
          return { state, code: 'UNKNOWN_PRODUCT', data: { companionId } };
        }
        const result = plantIntercrop(
          state,
          fieldId,
          companionId,
          state.clock,
          context?.catalog?.products,
        );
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
      available: (state) =>
        state.livestock.some((herd) => RUMINANT_SPECIES.has(herd.speciesId)),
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
        const field = state.fields.find(
          (candidate) => candidate.id === fieldId,
        );
        if (field === undefined) {
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
        }
        const companionField =
          field.intercrop !== undefined &&
          field.intercrop.terminatedYearIndex === undefined;
        if (!companionField) {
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
      invoke: (state, _args, context) => {
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        return {
          state,
          code: 'OK',
          data: {
            fields: state.fields
              .filter((field) => field.intercrop !== undefined)
              .flatMap((field) => {
                const summary = intercropSummaryFor(
                  field,
                  state,
                  state.clock,
                  seed,
                );
                if (summary === undefined) return [];
                return [
                  {
                    fieldId: field.id,
                    ...field.intercrop,
                    ...summary,
                    minimumTerminationAgeDays:
                      INTERCROP_MIN_TERMINATION_AGE_DAYS,
                  },
                ];
              }),
            alerts: intercropAlerts(state),
          },
        };
      },
    },
  },
];
