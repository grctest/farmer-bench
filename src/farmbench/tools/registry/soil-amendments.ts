/** Tools for paid organic and biological soil amendments. */
import {
  amendmentCostRecognition,
  amendmentEnablingTool,
  amendmentNitrogenCredit,
  amendmentUptakeFactor,
  amendmentWaterFactor,
  amendmentWindowView,
  applySoilAmendment,
  isAmendmentId,
} from '../../engine/soil-amendments.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[crops#Crops and soil#Soil amendments and biologicals]]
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
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          fieldId: { type: 'string' },
          field_id: { type: 'string' },
          amendmentId: { type: 'string' },
          amendment_id: { type: 'string' },
          inventoryLotId: { type: 'string' },
          inventory_lot_id: { type: 'string' },
          requireInventory: { type: 'boolean' },
          require_inventory: { type: 'boolean' },
        },
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const amendmentId = stringArgAny(input, 'amendmentId', 'amendment_id');
        const inventoryLotId = stringArgAny(
          input,
          'inventoryLotId',
          'inventory_lot_id',
        );
        const requireInventory =
          input['requireInventory'] === true ||
          input['require_inventory'] === true;
        if (!isAmendmentId(amendmentId)) {
          return { state, code: 'UNKNOWN_PRODUCT', data: { fieldId } };
        }
        const result = applySoilAmendment(
          state,
          fieldId,
          amendmentId,
          state.clock,
          {
            ...(context?.catalog === undefined
              ? {}
              : { catalog: context.catalog.products }),
            ...(inventoryLotId.length === 0 ? {} : { inventoryLotId }),
            ...(requireInventory ? { requireInventory: true } : {}),
          },
        );
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : {
              state,
              code: result.code,
              data: {
                fieldId,
                amendmentId,
                // Every refusal names the read or order that resolves it so a
                // rejected application is recoverable without guessing.
                enablingTool:
                  result.code === 'MISSING_INVENTORY'
                    ? 'order_input'
                    : result.code === 'UNKNOWN_FIELD'
                      ? 'get_fields'
                      : 'get_amendment_status',
              },
            };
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
        'Report active soil amendments, their bounded uptake, crop water-quality and nitrogen-credit effects, the application window and the next enabling tool for a field. Read-only.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          fieldId: { type: 'string' },
          field_id: { type: 'string' },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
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
        return {
          state,
          code: 'OK',
          data: {
            fieldId,
            records: (field.amendments ?? []).map((record) => ({
              ...record,
              ...(record.costCents === undefined
                ? {}
                : { costRecognition: amendmentCostRecognition(record) }),
            })),
            uptakeFactor: amendmentUptakeFactor(field, state.clock),
            waterFactor: amendmentWaterFactor(field, state.clock),
            nitrogenCreditKgHa: amendmentNitrogenCredit(field, state.clock),
            window: amendmentWindowView(field),
            enablingTool: amendmentEnablingTool(state, field),
          },
        };
      },
    },
  },
];
