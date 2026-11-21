/** Tools for companion crops and cover-crop grazing. */
// @lat: [[crops#Intercropping and polyculture]]
import {
  grazeCoverCrop,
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
        'Plant a priced clover, vetch or cereal rye companion crop. Creates standing forage that can be grazed or terminated for a nitrogen credit.',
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
      invoke: (state, args) => {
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
        );
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { fieldId, herdId } };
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
            .map((field) => ({
              fieldId: field.id,
              ...field.intercrop,
              qualityFactor: intercropFactor(field, state.clock),
            })),
          alerts: intercropAlerts(state).length,
        },
      }),
    },
  },
];
