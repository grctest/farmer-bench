/** Tools for capital processing lines and value-added batches. */
import { FLOWER_SALE_UNIT, isFlowerLot } from '../../engine/flower-contract.ts';
import { disposeFlowerLot } from '../../engine/flower-enterprise.ts';
import {
  isFlowerGrade,
  persistedFlowerSaleGrade,
} from '../../engine/flower-quality.ts';
import { STRUCTURE_FAILED_CONDITION_PCT } from '../../engine/infrastructure-service.ts';
import {
  auctionSettlement,
  structureResaleValueAtCondition,
} from '../../engine/machinery.ts';
import { qualityAdjustedPriceCents } from '../../engine/market-sale-paths.ts';
import {
  disposePerennialFruitLot,
  isPerennialCropId,
  isRefusedFruitGrade,
} from '../../engine/perennial-blocks.ts';
import {
  decommissionPostharvestLine,
  disposeExpiredGradedLot,
} from '../../engine/postharvest.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  activeProcessingBatches,
  buildProcessingLine,
  decommissionProcessingLine,
  disposeExpiredFinishedGood,
  effectiveShelfLifeDays,
  finishedGoodPriceCentsPerKg,
  isGradedLotId,
  isProcessingLineId,
  PACKAGING_COST_CENTS_PER_KG,
  PROCESSING_LINES,
  processingLinePaybackDays,
  processValueAddedBatch,
  rawInputProductId,
  SHELF_LIFE_SPOILAGE_SHARE,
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
  if (isPerennialCropId(lot.productId) && isRefusedFruitGrade(lot)) {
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

/** Whether the farm holds raw stock the owned line can consume right now. */
function lineHasProcessableRawStock(
  state: FarmState,
  profile: (typeof PROCESSING_LINES)[keyof typeof PROCESSING_LINES],
): boolean {
  const aliases = profile.inputAliases as readonly string[];
  return state.inventory.some((lot) => {
    if (!Number.isFinite(lot.quantity) || lot.quantity <= 0) return false;
    const accepted = rawInputProductId(lot.productId) ?? lot.productId;
    return (
      accepted === profile.inputProductId ||
      aliases.includes(accepted) ||
      aliases.includes(lot.productId)
    );
  });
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
        'Buy a cheese, butter, canning, freezing, curing, bouquet, wreath, dried-flower or flower-grading line. Posts capital, adds a NAV-bearing structure and exposes daily capacity.',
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
        'Process a raw kg lot or flower bunch lot on an owned line up to remaining daily capacity. Any unprocessed raw input remains available for a later pass. Charges labour and energy; finished goods spoil after their shelf life and can be removed with dispose_expired_finished_good. Caller grade and price keys are ignored: lot grade and value come from persisted state and the engine register. Produce an accepted raw lot with manage_livestock action=collect product=milk unit=kg (a lb-meat lot is minted by process_livestock or send_to_processing, not collect), or harvest ornamental cut flowers into bunches. Sell finished lots with sell_direct; sell_product also settles processed goods when livestock or value-added stock, lines, or batches make that tool available.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const lineId = stringArgAny(input, 'lineId', 'line_id');
        const lotId = stringArgAny(input, 'lotId', 'lot_id');
        // Validate the line before any refused-lot disposal so a bad line id
        // cannot destroy a lot as a side effect of a rejected call.
        const line = (state.extendedSystems?.valueAdded?.lines ?? []).find(
          (entry) => entry.id === lineId,
        );
        if (line === undefined) {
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
        const requestedMaterial = stringArgAny(
          input,
          'packagingMaterial',
          'packaging_material',
          'packagingId',
        );
        const profile = PROCESSING_LINES[line.kind];
        const packagingMaterialId =
          requestedMaterial.length > 0
            ? requestedMaterial
            : profile.packagingMaterialId;
        let packagingCostCentsPerKg = PACKAGING_COST_CENTS_PER_KG;
        if (packaged) {
          const material = context?.catalog?.products.products.find(
            (product) =>
              product.id === packagingMaterialId &&
              product.category === 'packaging',
          );
          // An unknown packaging material must fail closed before any ledger
          // posting rather than silently charging the legacy flat rate.
          if (context?.catalog !== undefined && material === undefined) {
            return {
              state,
              code: 'UNKNOWN_PRODUCT',
              data: { packagingMaterial: packagingMaterialId },
            };
          }
          if (material !== undefined) {
            packagingCostCentsPerKg = material.base_price.amount_cents;
          }
        }
        const requestedRaw =
          input['quantity'] ?? input['quantityKg'] ?? input['quantity_kg'];
        const requestedKg =
          requestedRaw === undefined || requestedRaw === null
            ? undefined
            : typeof requestedRaw === 'number'
              ? requestedRaw
              : Number(requestedRaw);
        const result = processValueAddedBatch(
          state,
          lineId,
          lotId,
          state.clock,
          packaged,
          packagingCostCentsPerKg,
          stringArgAny(
            input,
            'idempotencyKey',
            'idempotency_key',
            'requestId',
            'request_id',
            'requestKey',
            'request_key',
          ),
          requestedKg,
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
              ...(result.code === 'STRUCTURE_FAILED'
                ? { enablingTool: 'repair_structure' }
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
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const lineIdFilter = stringArgAny(input, 'lineId', 'line_id');
        const batchIdFilter = stringArgAny(input, 'batchId', 'batch_id');
        const now = state.clock.yearIndex * 365 + state.clock.day;
        const allBatches = activeProcessingBatches(
          state,
          state.extendedSystems?.valueAdded?.batches ?? [],
        );
        const batches =
          batchIdFilter === ''
            ? allBatches
            : allBatches.filter((batch) => batch.id === batchIdFilter);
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
        const lines = (state.extendedSystems?.valueAdded?.lines ?? [])
          .filter((line) => lineIdFilter === '' || line.id === lineIdFilter)
          .map((line) => {
            const profile = PROCESSING_LINES[line.kind];
            const structure = state.structures.find(
              (candidate) => candidate.id === line.id,
            );
            const resaleValueCents =
              structure === undefined
                ? 0
                : structureResaleValueAtCondition(structure);
            const capacityKgPerDay = profile?.capacityKgPerDay ?? 0;
            const usedTodayKg =
              state.extendedSystems?.valueAdded?.processedDayKey ===
              `${state.clock.yearIndex}-${state.clock.day}`
                ? (state.extendedSystems?.valueAdded?.processedTodayKgByLine?.[
                    line.id
                  ] ?? 0)
                : 0;
            return {
              ...line,
              label: profile?.label ?? line.kind,
              capacityKgPerDay,
              capacityInputKgPerDay: capacityKgPerDay,
              ...(profile !== undefined && 'capacityBunchesPerDay' in profile
                ? { capacityBunchesPerDay: profile.capacityBunchesPerDay }
                : {}),
              ...(profile !== undefined && 'stages' in profile
                ? { stages: profile.stages }
                : {}),
              maxOutputKgPerDay:
                profile === undefined
                  ? 0
                  : profile.capacityKgPerDay * profile.yieldRatio,
              usedTodayKg,
              paybackDays:
                profile === undefined
                  ? null
                  : processingLinePaybackDays(profile),
              resaleValueCents,
              resaleSettlement: auctionSettlement(resaleValueCents),
              ...(profile !== undefined &&
              usedTodayKg < capacityKgPerDay &&
              lineHasProcessableRawStock(state, profile)
                ? { enablingTool: 'process_value_added_batch' }
                : {}),
            };
          });
        return {
          state,
          code: 'OK',
          data: {
            lines,
            batches: batchReadout,
            profiles: PROCESSING_LINES,
            expectedRevenueBasis: 'grade_adjusted_quote',
            finishedLots: state.inventory
              .filter((lot) => lot.id.startsWith('VAL-LOT-'))
              .map((lot) => {
                const registerPriceCentsPerKg =
                  finishedGoodPriceCentsPerKg(
                    lot.productId,
                    context?.catalog,
                  ) ?? 0;
                // The sales outlets price a finished flower lot from its
                // persisted florist grade, so the expected revenue must use
                // the same grade-adjusted quote or it overstates florist_b/c.
                const flowerGood =
                  isFlowerLot(lot) ||
                  isFlowerGrade(lot.grade) ||
                  lot.storageQuality?.flowerQuality !== undefined;
                const priceCentsPerKg = (() => {
                  const base =
                    flowerGood && registerPriceCentsPerKg > 0
                      ? qualityAdjustedPriceCents(
                          registerPriceCentsPerKg,
                          persistedFlowerSaleGrade(lot),
                        )
                      : registerPriceCentsPerKg;
                  const quality = (lot as { netPriceMultiplier?: unknown })
                    .netPriceMultiplier;
                  return typeof quality === 'number' && Number.isFinite(quality)
                    ? Math.max(
                        1,
                        Math.round(base * Math.max(0.25, Math.min(1, quality))),
                      )
                    : base;
                })();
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
                        effectiveShelfLifeDays(state, batch) - (now - produced),
                      );
                const flower = lot.storageQuality?.flowerQuality;
                const expired =
                  batch !== undefined && (shelfLifeRemainingDays ?? 0) <= 0;
                const holdingStructureId =
                  lot.coldHoldingStructureId ?? lot.storageStructureId;
                const holdingStructure =
                  holdingStructureId === undefined
                    ? undefined
                    : state.structures.find(
                        (candidate) => candidate.id === holdingStructureId,
                      );
                const temperatureControlled =
                  holdingStructure !== undefined &&
                  holdingStructure.condition > STRUCTURE_FAILED_CONDITION_PCT &&
                  holdingStructure.holdingTempC !== undefined &&
                  Number.isFinite(holdingStructure.holdingTempC);
                return {
                  ...lot,
                  salePriceCentsPerKg: priceCentsPerKg,
                  registerPriceCentsPerKg,
                  packaged: batch?.packagingState?.packaged ?? false,
                  // Every finished lot names its next enabling tool: an expired
                  // or spoiled batch is disposed of, a live batch is sold at
                  // the engine register.
                  enablingTool:
                    batch?.spoiled === true || expired
                      ? 'dispose_expired_finished_good'
                      : 'sell_product',
                  ...(temperatureControlled && holdingStructure !== undefined
                    ? {
                        coldHoldingStructureId: holdingStructure.id,
                        holdingTempC: holdingStructure.holdingTempC,
                      }
                    : {
                        storageEnablingTool:
                          'manage_storage action=hold_finished_good',
                      }),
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
                        ...(batch.packagingState === undefined
                          ? {}
                          : {
                              packagingCostCents:
                                batch.packagingState.costCents,
                              ...(batch.packagingState.materialId === undefined
                                ? {}
                                : {
                                    packagingMaterialId:
                                      batch.packagingState.materialId,
                                  }),
                            }),
                      }),
                  ...(batch?.spoiled === true || expired
                    ? { spoiled: true }
                    : {}),
                  ...(flower === undefined
                    ? {}
                    : {
                        flowerGrade: lot.grade,
                        vaseLifeDaysRemaining: flower.remainingVaseLifeDays,
                        turgorPct: flower.turgorPct,
                        damagePct: flower.damagePct,
                        sourceUnit: FLOWER_SALE_UNIT,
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
    order: 146.6,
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
