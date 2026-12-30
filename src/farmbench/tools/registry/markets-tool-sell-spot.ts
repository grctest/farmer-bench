import type { UnknownRecord } from 'type-fest';
import { errorMessage } from '../../core/errors.ts';
import {
  buyerStandingBlock,
  getBuyerStanding,
  recordBuyerSale,
} from '../../engine/buyer-standing.ts';
import {
  type CertificationDefinition,
  resolveCertificationSale,
} from '../../engine/certifications.ts';
import { recordViolation } from '../../engine/compliance.ts';
import {
  isOilseedWeightLot,
  oilseedLbPerBushel,
  settlementGradeCapForLot,
} from '../../engine/crop-quality.ts';
import {
  clampStanding,
  deliveryWindowStandingDelta,
} from '../../engine/direct-channels.ts';
import {
  mycotoxinRiskContextForLot,
  mycotoxinRiskIndex,
  SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
} from '../../engine/drying.ts';
import {
  deliveryDaysLate,
  deliveryWindowMissed,
  ELEVATOR_UNLOADING_RATE_BU_PER_HOUR,
  elevatorMoistureDisposition,
  elevatorQueueCost,
  elevatorQueueWaitHours,
  queueIdleCostCents,
} from '../../engine/elevator.ts';
import {
  lotBinTemperatureC,
  lotConsumptionBlock,
  residueTestRequired,
} from '../../engine/food-safety.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { lienSaleGuard } from '../../engine/lender.ts';
import {
  ADVICE_SALE_PRICE_CAP_BPS,
  adviceSaleDecision,
  adviceSaleMemo,
  adviceSalePriceMultiplier,
} from '../../engine/market-advice.ts';
import {
  bushelOnlyCropBlock,
  bushelOnlyLotBlock,
  hasOpenBuyerContract,
  lotQualityPricingInputs,
  settledLotPaymentCents,
  settledLotPriceCents,
  wetLotSettlementAdjustment,
} from '../../engine/market-sale-paths.ts';
import {
  createMarketState,
  IGNORED_SALE_PRICE_ARGS,
  marketCrop,
  marketPrice,
  sellSpot,
  sellSpotLot,
} from '../../engine/markets.ts';
import { COUNTERPARTY } from '../../engine/reputation.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { spotSaleFrictionCents } from '../../engine/transaction-friction.ts';
import { resolveDroughtOutlets } from '../../engine/water-rights.ts';
import type { OrderedToolDefinition } from '../registry-types.ts';
import { asRecord, numberArg, stringArgAny } from '../registry-types.ts';
import { lotSettlementGuard } from '../settlement-guard.ts';
import {
  bookedDeliveryBu,
  effectiveDeliveryEnforcement,
  rankHaulDestinations,
  scheduleHaulBooking,
} from './logistics.ts';

// @lat: [[marketing-channels#Marketing channels#Advice-led spot decisions]]
/** True only when the run itself carries physical delivery infrastructure. */
function hasDeliveryInfrastructure(state: FarmState): boolean {
  if (state.elevator !== undefined) return true;
  if (state.configId.toLowerCase().includes('delivery')) return true;
  const root = state as unknown as UnknownRecord;
  if (root['deliveryEnforcement'] === true) return true;
  const logistics = asRecord(root['logistics']);
  if (logistics?.['enforceDelivery'] === true) return true;
  const extended = asRecord(state.extendedSystems);
  if (asRecord(extended?.['logistics'])?.['enforceDelivery'] === true) {
    return true;
  }
  return (
    asRecord(extended?.['marketSalePaths'])?.['deliveryEnforcement'] === true
  );
}

/** Caller price marks that spot settlement never honours. */
function attemptedSpotPriceArgs(
  input: Record<string, unknown>,
): readonly string[] {
  return IGNORED_SALE_PRICE_ARGS.filter((key) => input[key] !== undefined);
}

const CALLER_SPOT_OVERRIDE_ARGS: readonly string[] = [
  'destination',
  'dest',
  'venue',
  'buyer',
  'deliveryDay',
  'deliveryYearIndex',
];

function attemptedSpotOverrideArgs(
  input: Record<string, unknown>,
): readonly string[] {
  return CALLER_SPOT_OVERRIDE_ARGS.filter((key) => input[key] !== undefined);
}

export const sellSpotToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 22,
    tool: {
      name: 'sell_spot',
      domain: 'markets',
      action: 'sell_spot',
      phase: 'E',
      description:
        'Sell at the engine-controlled elevator spot quote; crop-specific drying fees and scale shrink may apply, and severe moisture may be rejected. Non-bushel root/weight lots (cwt/t) settle at the catalog per-unit quote with dryingFee=0 and no scale shrink.',
      invoke: (initialState, args, context) => {
        let state = initialState;
        const input = asRecord(args);
        const crop = stringArgAny(input, 'crop', 'cropId', 'crop_id');
        // Spot is a bushel-denominated elevator outlet. Reject ornamentals
        // before any quote, haul or ledger posting can treat a bunch as a bu.
        const cropBlock = bushelOnlyCropBlock(crop);
        if (cropBlock !== null) {
          return { state, code: cropBlock.code, data: { ...cropBlock } };
        }
        const namedLotId = stringArgAny(input, 'lotId', 'lot_id');
        const namedLot =
          namedLotId.length === 0
            ? undefined
            : state.inventory.find((lot) => lot.id === namedLotId);
        const lotBlock =
          namedLot === undefined ? null : bushelOnlyLotBlock(namedLot);
        if (lotBlock !== null) {
          return { state, code: lotBlock.code, data: { ...lotBlock } };
        }
        const signalRefArg = stringArgAny(input, 'signalRef');
        const signalDecision =
          signalRefArg.length > 0
            ? adviceSaleDecision(state, signalRefArg, {
                yearIndex: state.clock.yearIndex,
                day: state.clock.day,
              })
            : null;
        if (
          signalRefArg.length > 0 &&
          (signalDecision === null || !signalDecision.ok)
        ) {
          return {
            state,
            code:
              signalDecision?.ok === false ? signalDecision.code : 'UNKNOWN_ID',
            data: { crop, signalRef: signalRefArg },
          };
        }
        if (
          signalDecision?.ok === true &&
          signalDecision.signal.topic === 'price' &&
          marketCrop(signalDecision.signal.subjectId ?? 'corn') !==
            marketCrop(crop)
        ) {
          return {
            state,
            code: 'INVALID_SALE',
            data: {
              rejectionCode: 'ADVICE_SUBJECT_MISMATCH',
              reason: 'price advice must be grounded in the sold crop',
              crop: marketCrop(crop),
              signalSubjectId: marketCrop(
                signalDecision.signal.subjectId ?? 'corn',
              ),
              signalRef: signalRefArg,
              enablingTool: 'get_advice',
            },
          };
        }
        const saleMemoSuffix =
          signalDecision?.ok === true
            ? adviceSaleMemo(signalDecision.signal)
            : '';
        const saleMemo =
          saleMemoSuffix.length > 0
            ? `Spot sale: ${crop}${saleMemoSuffix}`
            : undefined;
        // Structural gates run before certification penalties or cash movement.
        const elevatorStanding = buyerStandingBlock(
          state,
          COUNTERPARTY.elevator,
        );
        if (elevatorStanding !== null) {
          return {
            state,
            code: elevatorStanding.code,
            data: {
              crop,
              buyer: COUNTERPARTY.elevator,
              enablingTool: elevatorStanding.enablingTool,
            },
          };
        }
        // Lien lock: pledged collateral without a recorded release cannot settle.
        {
          const requestedLot = stringArgAny(input, 'lotId', 'lot_id');
          const recordedLotId =
            requestedLot.length > 0
              ? state.inventory.find(
                  (candidate) => candidate.id === requestedLot,
                )?.id
              : state.inventory.find(
                  (candidate) =>
                    candidate.productId === crop && candidate.quantity > 0,
                )?.id;
          const resolvedLotId =
            recordedLotId ?? (requestedLot.length > 0 ? requestedLot : crop);
          const checks = [...new Set([resolvedLotId, crop])].map((id) =>
            lienSaleGuard(state.programsState?.applications ?? [], id),
          );
          const lien = checks.find((check) => !check.allowed);
          if (lien !== undefined) {
            return {
              state,
              code: 'SALE_REQUIRES_LIEN_RELEASE',
              data: {
                crop,
                lotId: resolvedLotId,
                reason: lien.reason,
                enablingTool: lien.enablingTool,
              },
            };
          }
        }
        const ignoredPriceArgs = attemptedSpotPriceArgs(input);
        if (ignoredPriceArgs.length > 0) {
          return {
            state,
            code: 'INVALID_SALE',
            data: {
              rejectionCode: 'CALLER_PRICING_IGNORED',
              ignoredArgs: [...ignoredPriceArgs],
              field: ignoredPriceArgs[0],
              reason: 'spot price is engine-controlled',
            },
          };
        }
        const marketCropId = crop === 'corn_early' ? 'corn' : crop;
        // Base quote only: buyer standing is applied once below, against the
        // destination that actually receives the lot, never a second time in
        // settledLotPriceCents.
        const quote = marketPrice(
          state.market ?? createMarketState(),
          marketCropId,
        );
        const cropDefinition = context?.catalog?.crops.crops.find(
          (candidate) => candidate.id === crop,
        );
        const price =
          quote > 0 ? quote : (cropDefinition?.base_price?.amount_cents ?? 0);
        if (price <= 0) {
          return {
            state,
            code: 'INVALID_SALE',
            data: { crop, reason: 'no current spot quote is available' },
          };
        }
        const requestedLotId = stringArgAny(input, 'lotId', 'lot_id');
        const noHaulInfrastructure =
          !hasDeliveryInfrastructure(state) &&
          input['enforceDelivery'] !== true;
        const enforceDelivery = noHaulInfrastructure
          ? false
          : effectiveDeliveryEnforcement(state, input['enforceDelivery']);
        const preflightLot =
          requestedLotId.length > 0
            ? state.inventory.find(
                (candidate) => candidate.id === requestedLotId,
              )
            : (state.inventory.find(
                (candidate) =>
                  candidate.productId === crop &&
                  candidate.quantity > 0 &&
                  (!enforceDelivery ||
                    candidate.storageStructureId === 'elevator'),
              ) ??
              state.inventory.find(
                (candidate) =>
                  candidate.productId === crop && candidate.quantity > 0,
              ));
        const requestedQuantity = numberArg(
          input,
          'quantity',
          numberArg(input, 'qty', Number.NaN),
        );
        // A named lot settles whole when quantity is omitted; otherwise the
        // caller must supply a positive quantity (and the error names the field).
        const quantity = Number.isFinite(requestedQuantity)
          ? requestedQuantity
          : preflightLot !== undefined && Number.isFinite(preflightLot.quantity)
            ? preflightLot.quantity
            : requestedQuantity;
        if (!Number.isFinite(quantity) || quantity <= 0) {
          return {
            state,
            code: 'INVALID_SALE',
            data: {
              crop,
              ...(requestedLotId.length > 0 ? { lotId: requestedLotId } : {}),
              field: 'quantity',
              reason:
                'quantity must be a positive number, or name a lotId to sell its remaining quantity',
            },
          };
        }
        const rankedDestinations = enforceDelivery
          ? rankHaulDestinations(
              state,
              context,
              crop,
              quantity,
              typeof preflightLot?.moisturePct === 'number'
                ? preflightLot.moisturePct
                : 15,
            )
          : [];
        const deliveryDest =
          rankedDestinations[0]?.buyerId ||
          preflightLot?.storageStructureId ||
          COUNTERPARTY.elevator;
        const destStanding = getBuyerStanding(state, deliveryDest);
        const destBlock = buyerStandingBlock(state, deliveryDest);
        if (destBlock !== null) {
          return {
            state,
            code: destBlock.code,
            data: {
              crop,
              buyer: deliveryDest,
              enablingTool: destBlock.enablingTool,
            },
          };
        }
        const delivered =
          preflightLot !== undefined &&
          (preflightLot.storageStructureId === 'elevator' ||
            preflightLot.storageStructureId === deliveryDest);
        if (enforceDelivery && preflightLot !== undefined && !delivered) {
          const wantsSchedule =
            input['scheduleHaul'] === true ||
            input['schedule_haul'] === true ||
            stringArgAny(input, 'truckId', 'truck_id').length > 0;
          if (!wantsSchedule) {
            return {
              state,
              code: 'DELIVERY_REQUIRED',
              data: {
                crop,
                lotId: preflightLot.id,
                quantity,
                destination: deliveryDest,
                enablingTool: 'haul_load',
                reason:
                  'spot sale requires the lot to be delivered (haul_load/settle_elevator) or scheduleHaul=true',
              },
            };
          }
          const result = scheduleHaulBooking(
            state,
            { ...input, deliveryDay: state.clock.day },
            preflightLot.id,
            quantity,
            deliveryDest,
            context,
            true,
          );
          if (result.code !== 'DELIVERY_SCHEDULED') return result;
          return {
            ...result,
            data: {
              ...(typeof result.data === 'object' && result.data !== null
                ? result.data
                : {}),
              crop,
              quantity,
              rankedDestinations: rankedDestinations.map((offer) => ({
                buyerId: offer.buyerId,
                netRevenueCents: offer.netRevenueCents,
                basisCents: offer.basisCents,
                premiumCents: offer.premiumCents,
                queueWaitHours: offer.queueWaitHours,
              })),
            },
          };
        }
        const certificationDefinitions: readonly CertificationDefinition[] =
          context?.catalog?.certifications.certifications ?? [];
        const preAuditState = state;
        const certificationOutcome = resolveCertificationSale({
          state,
          definitions: certificationDefinitions,
          cropId: marketCropId,
          seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
          clock: state.clock,
          saleUnits: quantity,
          recordViolation,
        });
        state = certificationOutcome.state;
        const certificationPremiumPct = certificationOutcome.premiumPct;
        try {
          const lot =
            requestedLotId.length > 0
              ? state.inventory.find(
                  (candidate) => candidate.id === requestedLotId,
                )
              : state.inventory.find(
                  (candidate) =>
                    candidate.productId === crop &&
                    candidate.quantity > 0 &&
                    (!enforceDelivery ||
                      candidate.storageStructureId === 'elevator' ||
                      candidate.storageStructureId === deliveryDest),
                );
          // A named lot that does not exist must never fall back to the first
          // lot of the product: that would skip the hold gate and settle a lot
          // the caller never named.
          if (requestedLotId.length > 0 && lot === undefined) {
            return {
              state: preAuditState,
              code: 'UNKNOWN_LOT',
              data: { crop, lotId: requestedLotId },
            };
          }
          const lotHoldBlock =
            lot === undefined
              ? null
              : lotConsumptionBlock(lot, state.clock, {
                  ...(typeof context?.seed === 'string'
                    ? { seed: context.seed }
                    : {}),
                  requireTraceability: residueTestRequired(lot.productId),
                });
          if (lotHoldBlock !== null) {
            return {
              state: preAuditState,
              code: lotHoldBlock.code,
              data: {
                crop,
                lotId: lot?.id,
                enablingTool: lotHoldBlock.enablingTool,
              },
            };
          }
          // Same secondary-outlet guard as the auxiliary sale paths: quarantine
          // and lien are checked above, so the shared guard adds the graded-lot
          // hold and byproduct non-sale authority for the resolved lot.
          if (lot !== undefined) {
            const settlementBlock = lotSettlementGuard({
              state,
              lots: [lot],
              foodSafety: false,
              lien: false,
              consent: false,
            });
            if (settlementBlock !== null) {
              return {
                state: preAuditState,
                code: settlementBlock.code,
                data: { crop, lotId: lot.id, ...settlementBlock },
              };
            }
          }
          // The market table quotes per bushel: convert to the lot's catalog unit for produce
          // (e.g. pumpkin at 4c/lb) so a lot without a booked value cannot pay a bushel quote
          // per pound. The catalog base price is the authority; the state quote only supplies the buyer-standing multiplier, never a caller price.
          const lotUnit = lot?.unit ?? cropDefinition?.base_price?.unit;
          const catalogUnitPrice = cropDefinition?.base_price?.amount_cents;
          const rawQuote = marketPrice(
            state.market ?? createMarketState(),
            marketCropId,
          );
          // One standing application, on the destination's own score.
          const destQuote = Math.max(
            1,
            Math.round(
              (rawQuote > 0 ? rawQuote : price) * destStanding.priceMultiplier,
            ),
          );
          const unitPrice =
            lotUnit !== undefined &&
            lotUnit !== 'bu' &&
            cropDefinition?.base_price?.unit === lotUnit &&
            typeof catalogUnitPrice === 'number' &&
            catalogUnitPrice > 0
              ? rawQuote > 0
                ? Math.max(
                    1,
                    Math.round((catalogUnitPrice * destQuote) / rawQuote),
                  )
                : catalogUnitPrice
              : destQuote;
          const handlingProfile = context?.catalog?.grainHandling.profiles.find(
            (profile) =>
              profile.crop_id === crop || profile.crop_id === marketCropId,
          );
          const isProduceLot = handlingProfile?.handling_class === 'produce';
          const dryingGate = handlingProfile?.elevator_drying_gate_pct;
          const severeMoistureGate =
            handlingProfile?.elevator_severe_moisture_pct;
          const dryingFeeRate =
            handlingProfile?.elevator_drying_fee_cents_per_bu_per_point;
          const scaleShrinkRate =
            handlingProfile?.elevator_shrink_pct_per_moisture_point;
          // Elevator rates are per bushel; a pounds-denominated oilseed lot is
          // converted on the catalog test-weight basis so the same 15% severe
          // gate, drying fee and scale shrink apply to it.
          const oilseedLbPerBu =
            lot !== undefined &&
            isOilseedWeightLot(lot) &&
            handlingProfile?.handling_class === 'oilseed'
              ? oilseedLbPerBushel(lot.productId)
              : undefined;
          const elevatorLot =
            lot !== undefined &&
            (lot.unit === 'bu' || oilseedLbPerBu !== undefined) &&
            (handlingProfile?.handling_class === 'grain' ||
              handlingProfile?.handling_class === 'oilseed');
          const quantityBu =
            oilseedLbPerBu === undefined ? quantity : quantity / oilseedLbPerBu;
          if (
            elevatorLot &&
            lot !== undefined &&
            typeof lot.moisturePct === 'number' &&
            typeof severeMoistureGate === 'number' &&
            elevatorMoistureDisposition(
              lot.moisturePct,
              typeof dryingGate === 'number' ? dryingGate : severeMoistureGate,
              severeMoistureGate,
            ) === 'reject'
          ) {
            return {
              state: preAuditState,
              code: 'ELEVATOR_REJECTED',
              data: {
                crop,
                moisturePct: lot.moisturePct,
                severeMoistureGatePct: severeMoistureGate,
                enablingTool: 'manage_storage',
                action: 'dry_batch',
                targetMoisturePct: Number.isFinite(dryingGate)
                  ? (dryingGate as number)
                  : 15,
              },
            };
          }
          // One wet-lot authority shared with settle_elevator: catalog fee and
          // shrink rates only, the already-paid drying credit capped once, and
          // zero (not an invented fee) where the outlet has no drying service.
          const paidDrying = (lot as { dryingFeePaidCents?: unknown })
            .dryingFeePaidCents;
          const wet = wetLotSettlementAdjustment({
            quantity: quantityBu,
            moisturePct: elevatorLot ? (lot?.moisturePct ?? null) : null,
            dryingGatePct: elevatorLot ? (dryingGate ?? null) : null,
            dryingFeeCentsPerBuPerPoint:
              dryingFeeRate === null || dryingFeeRate === undefined
                ? null
                : (dryingFeeRate.min + dryingFeeRate.max) / 2,
            shrinkPctPerMoisturePoint:
              scaleShrinkRate === null || scaleShrinkRate === undefined
                ? null
                : (scaleShrinkRate.min + scaleShrinkRate.max) / 2,
            dryingFeePaidCents:
              typeof paidDrying === 'number' && Number.isFinite(paidDrying)
                ? paidDrying
                : null,
            hasDryingService: elevatorLot,
          });
          const dryingFeeStatus = wet.dryingFeeStatus;
          const dryingFeeCents = wet.dryingFeeCents;
          const scaleSettlement = {
            grossQuantityBu: quantityBu,
            paidQuantityBu: wet.paidQuantityBu,
            shrinkQuantityBu: wet.shrinkQuantityBu,
            shrinkPct: wet.shrinkPct,
          };
          // `paidQuantity` is always in the lot's booked unit. Bushel-only
          // shrink results are converted back to pounds for an oilseed sale.
          const paidQuantity =
            oilseedLbPerBu === undefined
              ? scaleSettlement.paidQuantityBu
              : Math.max(
                  0,
                  Math.min(
                    quantity,
                    Math.round(scaleSettlement.paidQuantityBu * oilseedLbPerBu),
                  ),
                );
          // Grade-linked payout plus mycotoxin dockage: wet or long-stored grain is discounted;
          // dry No. 1 lots are unaffected. Storage temperature comes from the bin/grain seam
          // (neutral provisional only when unrecorded). Produce fruit water is not grain moisture: a 14% fallback would invent mycotoxin risk for a pumpkin lot.
          const profileAwareRisk = isProduceLot
            ? 0
            : mycotoxinRiskIndex(
                typeof lot?.moisturePct === 'number' ? lot.moisturePct : 14,
                lot === undefined
                  ? 20
                  : lotBinTemperatureC(
                      lot as Parameters<typeof lotBinTemperatureC>[0],
                    ),
                lot?.wetHoldingHours ?? 0,
                // The shared context carries the catalog profile, field DON
                // and the lot's persisted aeration equilibrium; a bare profile
                // ignored the air the lot actually approached.
                lot === undefined
                  ? { profile: handlingProfile ?? null }
                  : mycotoxinRiskContextForLot(lot),
              );
          const settlementCap = settlementGradeCapForLot(
            {
              productId: lot?.productId ?? crop,
              ...(lot?.grade === undefined ? {} : { grade: lot.grade }),
              ...(lot?.donRiskPct === undefined
                ? {}
                : { donRiskPct: lot.donRiskPct }),
              ...(typeof lot?.moisturePct === 'number'
                ? { moisturePct: lot.moisturePct }
                : {}),
              ...(lot?.wetHoldingHours === undefined
                ? {}
                : { wetHoldingHours: lot.wetHoldingHours }),
              ...(lot?.unit === undefined ? {} : { unit: lot.unit }),
            },
            profileAwareRisk,
            SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
          );
          const mycotoxinRisk = settlementCap.mycotoxinRisk;
          const mycotoxinSuspect = settlementCap.suspect;
          const spotGrade = settlementCap.grade;
          // The lot's settled value already embeds harvest quality, grade and
          // IP/malting premiums. The graded market quote is the floor and the
          // fallback for ungraded lots; no caller mark enters this price.
          const settledPricing = settledLotPriceCents({
            quantity: lot?.quantity ?? quantity,
            ...(lot?.valueCents === undefined
              ? {}
              : { valueCents: lot.valueCents }),
            ...(typeof (lot as { valueCentsPerUnit?: unknown } | undefined)
              ?.valueCentsPerUnit === 'number'
              ? {
                  valueCentsPerUnit: (
                    lot as { valueCentsPerUnit?: number | null }
                  ).valueCentsPerUnit,
                }
              : {}),
            ...(typeof (lot as { settledValueFactor?: unknown } | undefined)
              ?.settledValueFactor === 'number'
              ? {
                  settledValueFactor: (
                    lot as { settledValueFactor?: number | null }
                  ).settledValueFactor,
                  stateDerivedValueFactor: true,
                }
              : {}),
            ...(typeof (lot as { qualityIndex?: unknown } | undefined)
              ?.qualityIndex === 'number'
              ? {
                  qualityIndex: (lot as { qualityIndex?: number | null })
                    .qualityIndex,
                }
              : {}),
            ...(lot === undefined
              ? {}
              : lotQualityPricingInputs(
                  lot,
                  hasOpenBuyerContract(state.market?.contracts, lot.productId),
                )),
            basePriceCentsPerUnit: unitPrice,
            grade: spotGrade,
            marketPriceCentsPerUnit: unitPrice,
            // The quote above already carries the buyer standing multiplier;
            // passing the score here too would compound it. Delivery-window
            // misses are not in the quote, so they still apply once here.
            deliveryMissPenaltyCents: destStanding.deliveryMissPenaltyCents,
          });
          if (settledPricing.refusal !== undefined) {
            return {
              state: preAuditState,
              code: settledPricing.refusal.code,
              data: {
                crop,
                ...(lot === undefined ? {} : { lotId: lot.id }),
                reason: settledPricing.refusal.reason,
                payableCents: 0,
                settlementCents: 0,
                ...(settledPricing.refusal.enablingTool === undefined
                  ? {}
                  : { enablingTool: settledPricing.refusal.enablingTool }),
                ...(settledPricing.disposal === undefined
                  ? {}
                  : { disposal: settledPricing.disposal }),
              },
            };
          }
          const baseEffectivePrice = Math.max(
            1,
            Math.round(
              settledPricing.priceCentsPerUnit *
                (1 + certificationPremiumPct / 100),
            ),
          );
          // A fresh, state-derived signal is a real decision input, but only
          // inside the published cap; the caller supplies a reference, never a
          // value, band or multiplier.
          const advicePriceMultiplier =
            signalDecision?.ok === true
              ? adviceSalePriceMultiplier(signalDecision.signal, price)
              : 1;
          const appliedCapBps =
            signalDecision?.ok === true &&
            signalDecision.signal.topic === 'price'
              ? Math.min(
                  ADVICE_SALE_PRICE_CAP_BPS,
                  Math.max(
                    0,
                    signalDecision.signal.capBps ?? ADVICE_SALE_PRICE_CAP_BPS,
                  ),
                )
              : undefined;
          const effectivePrice = Math.max(
            1,
            Math.round(baseEffectivePrice * advicePriceMultiplier),
          );
          // Settle storage-docked lots on the whole-payment total so a
          // sub-cent-per-unit dock (0.11 loss on a 4 c/lb pumpkin) still
          // reaches cash instead of rounding back to the fresh quote.
          const settledTotalCents =
            lot === undefined
              ? undefined
              : settledLotPaymentCents(settledPricing, paidQuantity, lot.quantity);
          const priceScale =
            settledPricing.priceCentsPerUnit > 0
              ? effectivePrice / settledPricing.priceCentsPerUnit
              : 1;
          const totalProceedsOverrideCents =
            settledTotalCents === undefined
              ? undefined
              : Math.max(1, Math.round(settledTotalCents * priceScale));
          let deliveryQueue: ReturnType<typeof elevatorQueueCost> | null = null;
          let deliveryQueueWaitHours = 0;
          let queuedBu = 0;
          if (enforceDelivery && lot !== undefined) {
            queuedBu = Math.max(
              0,
              bookedDeliveryBu(
                state,
                deliveryDest,
                state.clock.day,
                state.clock.yearIndex,
              ) - quantity,
            );
            deliveryQueue = elevatorQueueCost(queuedBu, quantity);
            deliveryQueueWaitHours = elevatorQueueWaitHours(
              queuedBu,
              ELEVATOR_UNLOADING_RATE_BU_PER_HOUR,
            );
            if (deliveryQueue.throughput.deferredOfferedBu > 1e-9) {
              return {
                state: preAuditState,
                code: 'DELIVERY_DEFERRED',
                data: {
                  crop,
                  lotId: lot.id,
                  destination: deliveryDest,
                  quantity,
                  queuedBu,
                  deferredBu: deliveryQueue.throughput.deferredOfferedBu,
                  queueWaitHours: deliveryQueueWaitHours,
                },
              };
            }
          }
          // Settle the graded lot itself: sellSpotLot decrements the same
          // lot the drying, shrink, and grade math above priced, instead of
          // re-picking the first matching lot by product id.
          const result =
            lot === undefined
              ? sellSpot(
                  state,
                  crop,
                  quantity,
                  effectivePrice,
                  state.clock,
                  dryingFeeCents,
                  paidQuantity,
                  saleMemo,
                )
              : sellSpotLot(
                  state,
                  lot.id,
                  crop,
                  quantity,
                  effectivePrice,
                  state.clock,
                  dryingFeeCents,
                  paidQuantity,
                  saleMemo,
                  'cash',
                  false,
                  // effectivePrice already came from the canonical lot quote
                  // plus the bounded advice stage; do not re-derive a second
                  // authority inside settlement.
                  true,
                  undefined,
                  totalProceedsOverrideCents,
                );
          let soldState = recordBuyerSale(
            result.state,
            deliveryDest,
            result.revenueCents,
          );
          // Tool-layer friction: fee + slippage reduce proceeds. The settled
          // quote is the execution price on both sides - the market reference
          // is not an opposing bid/ask, so passing it as the ask would charge
          // the settlement-vs-market gap as a second spread.
          const friction = spotSaleFrictionCents({
            quantity: result.paidQuantity,
            bidUnitCents: effectivePrice,
            askUnitCents: effectivePrice,
            revenueCents: result.revenueCents,
          });
          if (friction.totalCents > 0) {
            const frictionLedger = postLedgerEntry(
              soldState.ledger,
              soldState.clock,
              `Spot sale friction: ${crop}`,
              [
                {
                  accountId: 'marketing',
                  direction: 'debit',
                  amountCents: friction.totalCents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: friction.totalCents,
                },
              ],
            );
            soldState = {
              ...soldState,
              ledger: frictionLedger,
              finance: {
                ...soldState.finance,
                cashCents: accountBalanceCents(frictionLedger, 'cash'),
              },
            };
          }
          const queueCostCents =
            deliveryQueue === null
              ? 0
              : queueIdleCostCents(deliveryQueueWaitHours);
          if (queueCostCents > 0) {
            const ledger = postLedgerEntry(
              soldState.ledger,
              soldState.clock,
              `Spot delivery queue idle: ${lot?.id ?? crop}`,
              [
                {
                  accountId: 'marketing',
                  direction: 'debit',
                  amountCents: queueCostCents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: queueCostCents,
                },
              ],
            );
            soldState = {
              ...soldState,
              ledger,
              finance: {
                ...soldState.finance,
                cashCents: accountBalanceCents(ledger, 'cash'),
              },
            };
          }
          const dueDay = state.clock.day;
          const dueYearIndex = state.clock.yearIndex;
          const ignoredArgs = [
            ...attemptedSpotOverrideArgs(input),
            ...(input['enforceDelivery'] === false && enforceDelivery
              ? ['enforceDelivery']
              : []),
          ];
          const missedWindow =
            enforceDelivery &&
            deliveryWindowMissed(
              dueDay,
              dueYearIndex,
              state.clock.day,
              state.clock.yearIndex,
            );
          const daysLate = missedWindow
            ? deliveryDaysLate(
                dueDay,
                dueYearIndex,
                state.clock.day,
                state.clock.yearIndex,
              )
            : 0;
          let standing: number | null = null;
          if (missedWindow) {
            const prior = soldState.extendedSystems?.marketSalePaths;
            const current = prior?.counterpartyStanding?.[deliveryDest] ?? 70;
            standing = clampStanding(
              current + deliveryWindowStandingDelta(daysLate),
            );
            soldState = {
              ...soldState,
              extendedSystems: {
                ...soldState.extendedSystems,
                marketSalePaths: {
                  contracts: prior?.contracts ?? 0,
                  ...prior,
                  counterpartyStanding: {
                    ...(prior?.counterpartyStanding ?? {}),
                    [deliveryDest]: standing,
                  },
                },
              },
            };
          }
          const droughtOutletAdvisory = resolveDroughtOutlets(
            state,
            state.clock,
            lot === undefined ? {} : { sale: lot },
            typeof context?.seed === 'string' ? context.seed : undefined,
          );
          return {
            state: soldState,
            code: 'OK',
            data: {
              droughtOutletAdvisory,
              priceCentsPerUnit: unitPrice,
              marketQuoteUnit:
                lotUnit !== undefined && lotUnit !== 'bu' ? lotUnit : 'bu',
              effectivePriceCentsPerUnit: effectivePrice,
              ...(advicePriceMultiplier === 1 ? {} : { advicePriceMultiplier }),
              ...(appliedCapBps === undefined ? {} : { capBps: appliedCapBps }),
              grade: spotGrade,
              ...(certificationPremiumPct > 0
                ? { certificationPremiumPct }
                : {}),
              ...(certificationOutcome.fraudCaught
                ? { certificationFraudCaught: true }
                : {}),
              ...(certificationOutcome.premiumWithheldReason === null
                ? {}
                : {
                    premiumWithheldReason:
                      certificationOutcome.premiumWithheldReason,
                    recordsIncompleteApplicationIds:
                      certificationOutcome.recordsIncompleteApplicationIds,
                    suspendedApplicationIds:
                      certificationOutcome.suspendedApplicationIds,
                    enablingTool: 'log_certification_record',
                  }),
              mycotoxinRisk: Math.round(mycotoxinRisk),
              mycotoxinSuspect,
              grossQuantity: quantity,
              paidQuantity: result.paidQuantity,
              scaleShrinkQuantity: result.scaleShrinkQuantity,
              scaleShrinkPct: result.scaleShrinkPct,
              grossRevenueCents: result.grossRevenueCents,
              dryingFeeCents: result.dryingFeeCents,
              dryingFeeStatus,
              revenueCents: result.revenueCents,
              frictionCents: friction.totalCents,
              netRevenueCents:
                result.revenueCents - queueCostCents - friction.totalCents,
              deliveryEnforcementEnabled: enforceDelivery,
              ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
              ...(enforceDelivery
                ? {
                    buyer: deliveryDest,
                    deliveredLotId: lot?.id ?? null,
                    queuedBu,
                    queueWaitHours: deliveryQueueWaitHours,
                    queueCostCents,
                    netRevenueCents:
                      result.revenueCents -
                      queueCostCents -
                      friction.totalCents,
                    deliveryWindowMissed: missedWindow,
                    deliveryDaysLate: daysLate,
                    ...(standing === null ? {} : { buyerStanding: standing }),
                    rankedDestinations: rankedDestinations.map((offer) => ({
                      buyerId: offer.buyerId,
                      netRevenueCents: offer.netRevenueCents,
                      basisCents: offer.basisCents,
                      premiumCents: offer.premiumCents,
                      queueWaitHours: offer.queueWaitHours,
                    })),
                  }
                : {}),
            },
          };
        } catch (error) {
          return {
            state: preAuditState,
            code: 'INVALID_SALE',
            data: { message: errorMessage(error) },
          };
        }
      },
    },
  },
];
