/** Tools for capital processing lines and value-added batches. */
import { FLOWER_SALE_UNIT, isFlowerLot } from '../../engine/flower-contract.ts';
import { disposeFlowerLot } from '../../engine/flower-enterprise.ts';
import { persistedFlowerSaleGrade } from '../../engine/flower-quality.ts';
import {
  auctionSettlement,
  structureResaleValueAtCondition,
} from '../../engine/machinery.ts';
import {
  disposePerennialFruitLot,
  FRUIT_REFUSED_GRADES,
  isPerennialCropId,
} from '../../engine/perennial-blocks.ts';
import {
  decommissionPostharvestLine,
  disposeExpiredGradedLot,
} from '../../engine/postharvest.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  buildProcessingLine,
  decommissionProcessingLine,
  disposeExpiredFinishedGood,
  finishedGoodPriceCentsPerKg,
  isGradedLotId,
  isProcessingLineId,
  PROCESSING_LINES,
  processValueAddedBatch,
  SHELF_LIFE_SPOILAGE_SHARE,
  effectiveShelfLifeDays,
} from '../../engine/value-added-processing.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[crop-operations#Crop operations#Value-added processing]]
/**
 * Paid disposal exit for quality-refused fruit/flower lots at processing.
 * Purpose: refused lots cannot be processed into finished goods; they exit
 * through the single costed losses posting (2,500c fruit, 25c per bunch)
 * with no minting. Idempotent: missing lot returns NO_SUCH_LOT.
 */
function disposeRefusedLotForProcessing(
  state: FarmState,
  lotId: string,
):
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: Record<string, unknown>;
    }
  | { readonly ok: false; readonly code: string }
  | null {
  const lot = state.inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined) return null;
  if (
    isPerennialCropId(lot.productId) &&
    FRUIT_REFUSED_GRADES.includes(lot.grade ?? '')
  ) {
    const disposed = disposePerennialFruitLot(state, lot.id, state.clock);
    if (!disposed.ok) return { ok: false as const, code: disposed.code };
    return {
      ok: true as const,
      state: disposed.state,
      data: { ...disposed.data, disposal: true, outlet: 'processing' },
    };
  }
  if (
    isFlowerLot(lot) &&
    lot.unit === FLOWER_SALE_UNIT &&
    persistedFlowerSaleGrade(lot) === 'cull'
  ) {
    const bunches = Math.max(
      1,
      Math.min(lot.quantity, Math.floor(lot.quantity)),
    );
    const disposed = disposeFlowerLot(state, lot.id, bunches);
    if (!disposed.ok) return { ok: false as const, code: disposed.code };
    return {
      ok: true as const,
      state: disposed.state,
      data: { ...disposed.data, disposal: true, outlet: 'processing' },
    };
  }
  return null;
}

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
        'Process a raw kg lot or flower bunch lot on an owned line up to remaining daily capacity. Any unprocessed source quantity remains available for a later pass. Charges labour and energy; finished goods spoil after their shelf life and can be removed with dispose_expired_finished_good. Caller grade and price keys are ignored: lot grade and value come from persisted state and the engine register. Produce an accepted raw lot with manage_livestock collect (action=collect, product=milk or a lb-meat product, unit=kg), or harvest ornamental cut flowers into bunches. Sell finished lots with sell_direct; sell_product also settles processed goods when livestock or value-added stock, lines, or batches make that tool available.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const lineId = stringArgAny(input, 'lineId', 'line_id');
        const lotId = stringArgAny(input, 'lotId', 'lot_id');
        // Validate the line before any refused-lot disposal so a bad line id
        // cannot destroy a lot as a side effect of a rejected call.
        const lineOwned = (state.extendedSystems?.valueAdded?.lines ?? []).some(
          (line) => line.id === lineId,
        );
        if (!lineOwned) {
          return { state, code: 'UNKNOWN_ID', data: { lineId, lotId } };
        }
        const refusedDisposal = disposeRefusedLotForProcessing(state, lotId);
        if (refusedDisposal !== null) {
          return refusedDisposal.ok
            ? {
                state: refusedDisposal.state,
                code: 'QUALITY_REFUSED',
                data: refusedDisposal.data,
              }
            : { state, code: refusedDisposal.code, data: { lineId, lotId } };
        }
        const packaged = input['packaged'] === true;
        const result = processValueAddedBatch(
          state,
          lineId,
          lotId,
          state.clock,
          packaged,
        );
        if (!result.ok) {
          return {
            state,
            code: result.code,
            data: {
              lineId,
              lotId,
              ...(result.code === 'EXPIRED_PRODUCT'
                ? { enablingTool: 'dispose_expired_finished_good' }
                : {}),
            },
          };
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
      invoke: (state) => {
        const now = state.clock.yearIndex * 365 + state.clock.day;
        const batches = state.extendedSystems?.valueAdded?.batches ?? [];
        const batchReadout = batches.map((batch) => {
          const produced = batch.producedYearIndex * 365 + batch.producedDay;
          const ageDays = Math.max(0, now - produced);
          const effectiveDays = effectiveShelfLifeDays(state, batch);
          const shelfLifeRemainingDays = Math.max(0, effectiveDays - ageDays);
          const expired = ageDays >= effectiveDays;
          return {
            ...batch,
            batchId: batch.id,
            ageDays,
            effectiveShelfLifeDays: effectiveDays,
            shelfLifeRemainingDays,
            spoilageSharePct:
              batch.spoiled || expired
                ? Math.round(SHELF_LIFE_SPOILAGE_SHARE * 100)
                : 0,
            packagingCostCents: batch.packagingState?.costCents ?? 0,
          };
        });
        const lines = (state.extendedSystems?.valueAdded?.lines ?? []).map(
          (line) => {
            const structure = state.structures.find(
              (candidate) => candidate.id === line.id,
            );
            const resaleValueCents =
              structure === undefined
                ? 0
                : structureResaleValueAtCondition(structure);
            return {
              ...line,
              label: PROCESSING_LINES[line.kind]?.label ?? line.kind,
              capacityKgPerDay:
                PROCESSING_LINES[line.kind]?.capacityKgPerDay ?? 0,
              usedTodayKg:
                state.extendedSystems?.valueAdded?.processedDayKey ===
                `${state.clock.yearIndex}-${state.clock.day}`
                  ? (state.extendedSystems?.valueAdded
                      ?.processedTodayKgByLine?.[line.id] ?? 0)
                  : 0,
              resaleValueCents,
              resaleSettlement: auctionSettlement(resaleValueCents),
            };
          },
        );
        return {
          state,
          code: 'OK',
          data: {
            lines,
            batches: batchReadout,
            profiles: PROCESSING_LINES,
            expectedRevenueBasis: 'register_gross',
            finishedLots: state.inventory
              .filter((lot) => lot.id.startsWith('VAL-LOT-'))
              .map((lot) => {
                const priceCentsPerKg =
                  finishedGoodPriceCentsPerKg(lot.productId) ?? 0;
                const batch = batches.find(
                  (entry) => entry.outputLotId === lot.id,
                );
                const produced =
                  batch === undefined
                    ? undefined
                    : batch.producedYearIndex * 365 + batch.producedDay;
                const shelfLifeRemainingDays =
                  batch === undefined || produced === undefined
                    ? undefined
                    : Math.max(
                        0,
                        effectiveShelfLifeDays(state, batch) -
                          (now - produced),
                      );
                const flower = lot.storageQuality?.flowerQuality;
                const expired =
                  batch !== undefined && (shelfLifeRemainingDays ?? 0) <= 0;
                return {
                  ...lot,
                  salePriceCentsPerKg: priceCentsPerKg,
                  expectedRevenueCents:
                    batch?.spoiled === true || expired
                      ? 0
                      : Math.round(priceCentsPerKg * lot.quantity),
                  ...(batch === undefined
                    ? {}
                    : {
                        batchId: batch.id,
                        shelfLifeDays: effectiveShelfLifeDays(state, batch),
                        shelfLifeRemainingDays,
                        spoilageSharePct:
                          batch.spoiled === true ||
                          (shelfLifeRemainingDays ?? 0) <= 0
                            ? Math.round(SHELF_LIFE_SPOILAGE_SHARE * 100)
                            : 0,
                      }),
                  ...(batch?.spoiled === true
                    ? {
                        spoiled: true,
                        enablingTool: 'dispose_expired_finished_good',
                      }
                    : {}),
                  ...(flower === undefined
                    ? {}
                    : {
                        flowerGrade: lot.grade,
                        vaseLifeDaysRemaining: flower.remainingVaseLifeDays,
                        turgorPct: flower.turgorPct,
                        damagePct: flower.damagePct,
                        sourceUnit: FLOWER_SALE_UNIT,
                        enablingTool:
                          batch?.spoiled === true
                            ? 'dispose_expired_finished_good'
                            : 'process_value_added_batch',
                      }),
                };
              }),
          },
        };
      },
    },
  },
  {
    order: 146.3,
    tool: {
      name: 'dispose_expired_finished_good',
      domain: 'markets',
      action: 'dispose_expired_finished_good',
      phase: 'M/A/E',
      description:
        'Dispose of one expired processed or post-harvest graded lot. Writes off its remaining book value and posts the standard disposal charge; processed-lot disposal also frees its finished-batch record.',
      invoke: (state, args) => {
        const lotId = stringArgAny(asRecord(args), 'lotId', 'lot_id');
        const result = isGradedLotId(lotId)
          ? disposeExpiredGradedLot(state, lotId, state.clock)
          : disposeExpiredFinishedGood(state, lotId, state.clock);
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { lotId } };
      },
    },
  },
  {
    order: 146.4,
    tool: {
      name: 'decommission_postharvest_line',
      domain: 'operations',
      action: 'decommission_postharvest_line',
      phase: 'M/A/E',
      description:
        'Decommission one installed post-harvest line so its structure can be released and sold with sell_structure. Caller ids are resolved against persisted lines only.',
      invoke: (state, args) => {
        const lineId = stringArgAny(asRecord(args), 'lineId', 'line_id');
        const result = decommissionPostharvestLine(state, lineId);
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: { ...result.data, enablingTool: 'sell_structure' },
            }
          : {
              state,
              code: result.code,
              data: { lineId, ...(result.data ?? {}) },
            };
      },
    },
  },
  {
    order: 146.5,
    tool: {
      name: 'decommission_processing_line',
      domain: 'operations',
      action: 'decommission_processing_line',
      phase: 'M/A/E',
      description:
        'Decommission one installed processing line so its structure can be released and sold with sell_structure. Refuses while the line still holds live batches.',
      invoke: (state, args) => {
        const lineId = stringArgAny(asRecord(args), 'lineId', 'line_id');
        const result = decommissionProcessingLine(state, lineId);
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: { ...result.data, enablingTool: 'sell_structure' },
            }
          : {
              state,
              code: result.code,
              data: { lineId, ...(result.data ?? {}) },
            };
      },
    },
  },
];
