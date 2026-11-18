/** Tools for establishing and managing orchard and vineyard blocks. */
// @lat: [[crops#Orchard and perennial husbandry]]
import {
  establishBlock,
  isPerennialCropId,
  isTrainingSystem,
  perennialBlockAlerts,
  pruneBlock,
  thinFruit,
} from '../../engine/perennial-blocks.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

/** Tool entries for the perennial-block surface. */
export const perennialBlockToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 147,
    tool: {
      name: 'establish_perennial_block',
      domain: 'field_work',
      action: 'establish_perennial_block',
      phase: 'M/A/E',
      description:
        'Establish a priced apple, grape, peach or cherry block with a training system. Orchard ids are block-level and never enter the annual crop catalog.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const cropId = stringArgAny(input, 'cropId', 'crop');
        const trainingSystem = stringArgAny(
          input,
          'trainingSystem',
          'training_system',
        );
        if (!isPerennialCropId(cropId) || !isTrainingSystem(trainingSystem)) {
          return { state, code: 'UNKNOWN_PRODUCT', data: { cropId } };
        }
        const result = establishBlock(
          state,
          fieldId,
          cropId,
          trainingSystem,
          state.clock,
        );
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { fieldId, cropId } };
      },
    },
  },
  {
    order: 148,
    tool: {
      name: 'prune_perennial_block',
      domain: 'field_work',
      action: 'prune_perennial_block',
      phase: 'M/A/E',
      description:
        'Perform one dormant-season pruning pass on a perennial block. Paid, annual and rejected outside the crop dormancy window.',
      invoke: (state, args) => {
        const fieldId = stringArgAny(asRecord(args), 'fieldId', 'field_id');
        const result = pruneBlock(state, fieldId, state.clock);
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { fieldId } };
      },
    },
  },
  {
    order: 149,
    tool: {
      name: 'thin_perennial_fruit',
      domain: 'field_work',
      action: 'thin_perennial_fruit',
      phase: 'M/A/E',
      description:
        'Set a fruit-thinning crop-load percentage on a perennial block within its thinning window. Overloading the block lowers fruit quality.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const cropLoadPct = numberArg(input, 'cropLoadPct', 0);
        const result = thinFruit(state, fieldId, cropLoadPct, state.clock);
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { fieldId, cropLoadPct } };
      },
    },
  },
  {
    order: 150,
    tool: {
      name: 'get_perennial_status',
      domain: 'field_work',
      action: 'get_perennial_status',
      phase: '*',
      readOnly: true,
      description:
        'Report perennial blocks, their training systems, crop load and overdue care. Read-only.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: {
          blocks: state.fields
            .filter((field) => field.perennialBlock !== undefined)
            .map((field) => ({ fieldId: field.id, ...field.perennialBlock })),
          alerts: perennialBlockAlerts(state).length,
        },
      }),
    },
  },
];
