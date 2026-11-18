/** Tools for paid organic and biological soil amendments. */
// @lat: [[crops#Soil amendments and biologicals]]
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
          ? { state: result.state, code: 'OK', data: result.data }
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
          },
        };
      },
    },
  },
];
