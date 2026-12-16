/** Tools for paid organic and biological soil amendments. */
import {
  amendmentNitrogenCredit,
  amendmentUptakeFactor,
  amendmentWaterFactor,
  applySoilAmendment,
  isAmendmentId,
} from '../../engine/soil-amendments.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[crops#Crops and soil#Soil amendments and biologicals]]
/** Canonical names of supplied declared args the amendment handlers do not read. */
function ignoredAmendmentArgs(
  input: Record<string, unknown>,
  groups: readonly (readonly string[])[],
): readonly string[] {
  return groups
    .filter((group) => group.some((key) => input[key] !== undefined))
    .map((group) => group[0] as string);
}

const AMENDMENT_UNMODELLED_ARG_GROUPS: readonly (readonly string[])[] = [
  ['soilMoistureMm', 'soil_moisture_mm'],
  ['soilNSupplyLbAc', 'soil_n_supply_lb_ac'],
  ['soilTempC', 'soil_temp_c'],
  ['weatherRecord', 'weather_record'],
];

const AMENDMENT_STATUS_UNMODELLED_ARG_GROUPS: readonly (readonly string[])[] = [
  ['fromDay', 'from_day'],
  ['toDay', 'to_day'],
  ['limit'],
  ['yearIndex', 'year_index'],
  ['zoneId', 'zone_id'],
];

/** Tool entries for the optional soil-amendment surface. */
export const soilAmendmentToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 24.95,
    tool: {
      name: 'apply_soil_amendment',
      domain: 'field_work',
      action: 'apply_soil_amendment',
      phase: 'M/A/E',
      description:
        'Buy and apply one organic or biological soil amendment. Charges the fertilizer account, stores a bounded dated record and exposes its slow-release and uptake effect.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const amendmentId = stringArgAny(input, 'amendmentId', 'amendment_id');
        const ignoredArgs = ignoredAmendmentArgs(
          input,
          AMENDMENT_UNMODELLED_ARG_GROUPS,
        );
        if (!isAmendmentId(amendmentId)) {
          return { state, code: 'UNKNOWN_PRODUCT', data: { fieldId } };
        }
        const result = applySoilAmendment(
          state,
          fieldId,
          amendmentId,
          state.clock,
        );
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: {
                ...result.data,
                ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
              },
            }
          : { state, code: result.code, data: { fieldId, amendmentId } };
      },
    },
  },
  {
    order: 24.96,
    tool: {
      name: 'get_amendment_status',
      domain: 'field_work',
      action: 'get_amendment_status',
      phase: '*',
      readOnly: true,
      description:
        'Report active soil amendments and their bounded uptake, water-holding and nitrogen-credit effects for a field. Read-only.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const ignoredArgs = ignoredAmendmentArgs(
          input,
          AMENDMENT_STATUS_UNMODELLED_ARG_GROUPS,
        );
        const field = state.fields.find((item) => item.id === fieldId);
        if (field === undefined) {
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
        }
        return {
          state,
          code: 'OK',
          data: {
            fieldId,
            records: field.amendments ?? [],
            uptakeFactor: amendmentUptakeFactor(field, state.clock),
            waterFactor: amendmentWaterFactor(field, state.clock),
            nitrogenCreditKgHa: amendmentNitrogenCredit(field, state.clock),
            ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
          },
        };
      },
    },
  },
];
