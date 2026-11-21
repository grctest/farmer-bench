/** Tools for capital processing lines and value-added batches. */
// @lat: [[crop-operations#Value-added processing]]
import {
  buildProcessingLine,
  finishedGoodPriceCentsPerKg,
  isProcessingLineId,
  processValueAddedBatch,
} from '../../engine/value-added-processing.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

/** Tool entries for the value-added processing surface. */
export const valueAddedToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 144,
    tool: {
      name: 'build_processing_line',
      domain: 'field_work',
      action: 'build_processing_line',
      phase: 'M/A/E',
      description:
        'Buy a cheese, butter, canning, freezing or curing line. Posts capital, adds a NAV-bearing structure and exposes daily capacity.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const kind = stringArgAny(input, 'kind', 'lineKind');
        if (!isProcessingLineId(kind)) {
          return { state, code: 'UNKNOWN_PRODUCT', data: { kind } };
        }
        const result = buildProcessingLine(state, kind, state.clock);
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { kind } };
      },
    },
  },
  {
    order: 145,
    tool: {
      name: 'process_value_added_batch',
      domain: 'field_work',
      action: 'process_value_added_batch',
      phase: 'M/A/E',
      description:
        'Consume one raw kg lot on an owned line and mint a graded finished lot. Charges labour and energy; finished goods spoil after their shelf life. Produce an accepted raw lot with manage_livestock collect (action=collect, product=milk or a lb-meat product, unit=kg), then sell the finished lot with sell_direct or sell_product.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const lineId = stringArgAny(input, 'lineId', 'line_id');
        const lotId = stringArgAny(input, 'lotId', 'lot_id');
        const result = processValueAddedBatch(
          state,
          lineId,
          lotId,
          state.clock,
        );
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { lineId, lotId } };
      },
    },
  },
  {
    order: 146,
    tool: {
      name: 'get_value_added_status',
      domain: 'field_work',
      action: 'get_value_added_status',
      phase: '*',
      readOnly: true,
      description:
        'Report owned processing lines, finished batches, spoilage and each finished lot’s engine-controlled sale price and expected revenue. Read-only.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: {
          lines: state.extendedSystems?.valueAdded?.lines ?? [],
          batches: state.extendedSystems?.valueAdded?.batches ?? [],
          finishedLots: state.inventory
            .filter((lot) => lot.id.startsWith('VAL-LOT-'))
            .map((lot) => {
              const priceCentsPerKg =
                finishedGoodPriceCentsPerKg(lot.productId) ?? 0;
              return {
                ...lot,
                salePriceCentsPerKg: priceCentsPerKg,
                expectedRevenueCents: Math.round(
                  priceCentsPerKg * lot.quantity,
                ),
              };
            }),
        },
      }),
    },
  },
];
