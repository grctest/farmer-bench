/** Tools for capital processing lines and value-added batches. */
// @lat: [[crop-operations#Value-added processing]]
import { FLOWER_SALE_UNIT } from '../../engine/flower-contract.ts';
import {
  buildProcessingLine,
  finishedGoodPriceCentsPerKg,
  isProcessingLineId,
  PROCESSING_LINES,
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
    order: 144.2,
    tool: {
      name: 'build_processing_line',
      domain: 'field_work',
      action: 'build_processing_line',
      phase: 'M/A/E',
      description:
        'Buy a cheese, butter, canning, freezing, curing, bouquet, wreath or dried-flower line. Posts capital, adds a NAV-bearing structure and exposes daily capacity.',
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
    order: 145.2,
    tool: {
      name: 'process_value_added_batch',
      domain: 'field_work',
      action: 'process_value_added_batch',
      phase: 'M/A/E',
      description:
        'Consume one raw kg lot or flower bunch lot on an owned line and mint a graded finished lot. Charges labour and energy; finished goods spoil after their shelf life. Caller grade and price keys are ignored: lot grade and value come from persisted state and the engine register. Produce an accepted raw lot with manage_livestock collect (action=collect, product=milk or a lb-meat product, unit=kg), or harvest ornamental cut flowers into bunches. Sell finished lots with sell_direct; dairy and meat lines can also use sell_product, which is hidden on produce-only farms.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const lineId = stringArgAny(input, 'lineId', 'line_id');
        const lotId = stringArgAny(input, 'lotId', 'lot_id');
        const packaged = input['packaged'] === true;
        const result = processValueAddedBatch(
          state,
          lineId,
          lotId,
          state.clock,
          packaged,
        );
        if (!result.ok) {
          return { state, code: result.code, data: { lineId, lotId } };
        }
        const kind = state.extendedSystems?.valueAdded?.lines.find(
          (line) => line.id === lineId,
        )?.kind;
        const redirect =
          kind === undefined || kind === 'canning' || kind === 'freezing'
            ? { redirect: ['sell_direct'] }
            : {};
        const ignoredArgs = [
          'grade',
          'priceCents',
          'priceCentsPerKg',
          'valueCents',
        ].filter((key) => input[key] !== undefined);
        return {
          state: result.state,
          code: 'OK',
          data: {
            ...result.data,
            ...redirect,
            ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
          },
        };
      },
    },
  },
  {
    order: 146.2,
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
          profiles: PROCESSING_LINES,
          finishedLots: state.inventory
            .filter((lot) => lot.id.startsWith('VAL-LOT-'))
            .map((lot) => {
              const priceCentsPerKg =
                finishedGoodPriceCentsPerKg(lot.productId) ?? 0;
              const flower = lot.storageQuality?.flowerQuality;
              return {
                ...lot,
                salePriceCentsPerKg: priceCentsPerKg,
                expectedRevenueCents: Math.round(
                  priceCentsPerKg * lot.quantity,
                ),
                ...(flower === undefined
                  ? {}
                  : {
                      flowerGrade: lot.grade,
                      vaseLifeDaysRemaining: flower.remainingVaseLifeDays,
                      turgorPct: flower.turgorPct,
                      damagePct: flower.damagePct,
                      sourceUnit: FLOWER_SALE_UNIT,
                      enablingTool: 'process_value_added_batch',
                    }),
              };
            }),
        },
      }),
    },
  },
];
