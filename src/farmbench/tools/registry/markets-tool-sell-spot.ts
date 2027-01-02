import { DAYS_PER_CROP_YEAR } from '../../core/calendar.ts';
import { errorMessage } from '../../core/errors.ts';
import {
  buyerStandingBlock,
  getBuyerStanding,
  recordBuyerSale,
} from '../../engine/buyer-standing.ts';
import { resolveCertificationSale } from '../../engine/certifications.ts';
import { recordViolation } from '../../engine/compliance.ts';
import {
  grainGradeAfterDrying,
  grainMoistureBandsForCrop,
  grainWeightLbPerBushel,
  isGrainWeightLot,
  settlementGradeCapForLot,
} from '../../engine/crop-quality.ts';
import {
  mycotoxinRiskContextForLot,
  mycotoxinRiskIndex,
  SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
  settlementGradeForLot,
} from '../../engine/drying.ts';
import {
  ELEVATOR_OPERATING_HOURS_PER_DAY,
  elevatorMoistureDisposition,
  elevatorQueueCost,
  elevatorQueueWaitHours,
  queueIdleCostCents,
} from '../../engine/elevator.ts';
import {
  lotBinTemperatureC,
  lotConsumptionBlock,
  residueTestRequired,
  traceabilityComplete,
} from '../../engine/food-safety.ts';
import {
  farmTradeableSubjectIds,
  resolveBriefingRumour,
  rumourSalePriceMultiplier,
} from '../../engine/info-network.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { lienSaleGuard } from '../../engine/lender.ts';
import {
  ADVICE_SALE_PRICE_CAP_BPS,
  ADVICE_SALE_PRICE_CAP_MAX_BPS,
  adviceSaleDecision,
  adviceSaleMemo,
  adviceSalePriceMultiplier,
  adviceSaleSharePct,
  isPriceDecisionAdviceTopic,
} from '../../engine/market-advice.ts';
import {
  bushelOnlyCropBlock,
  bushelOnlyLotBlock,
  hasOpenBuyerContract,
  lotQualityPricingInputs,
  maltingBarleyPriceAdjustment,
  qualityAdjustedPriceCents,
  settledLotPaymentCents,
  settledLotPriceCents,
  wetLotSettlementAdjustment,
  withSaleRefusalPersisted,
} from '../../engine/market-sale-paths.ts';
import {
  cachedPriceResolver,
  forecastSkillBps,
} from '../../engine/marketing-plan.ts';
import {
  counterpartySalePriceCents,
  createMarketState,
  IGNORED_SALE_PRICE_ARGS,
  marketCrop,
  marketPrice,
  reportLiftedCrop,
  sellSpot,
  sellSpotLot,
} from '../../engine/markets.ts';
import { COUNTERPARTY } from '../../engine/reputation.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { storagePestBuyerGate } from '../../engine/storage-logistics.ts';
import { spotSaleFrictionCents } from '../../engine/transaction-friction.ts';
import {
  finishedGoodSaleGate,
  finishedGoodSaleRefusal,
  gradedLotPriceCentsPerUnit,
  isGradedLotId,
} from '../../engine/value-added-processing.ts';
import { resolveDroughtOutlets } from '../../engine/water-rights.ts';
import type { OrderedToolDefinition } from '../registry-types.ts';
import {
  asRecord,
  callerAttestationIgnoredArgs,
  numberArg,
  stringArgAny,
} from '../registry-types.ts';
import { lotSettlementGuard } from '../settlement-guard.ts';
import { certificationDefinitionsFor } from './certification.ts';
import {
  bookedDeliveryBu,
  deliverySlotsForDest,
  deliveryWithinHours,
  effectiveDeliveryEnforcement,
  rankHaulDestinations,
  receivingUnloadingRateBuPerHour,
  scheduleHaulBooking,
} from './logistics.ts';

// @lat: [[marketing-channels#Marketing channels#Advice-led spot decisions]]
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

/**
 * Resolves the exact inventory lot a spot sale will settle. The lien guard,
 * hold checks, valuation, delivery queue and settlement all use this single
 * selection so the gate and the money movement can never pick different lots.
 */
export function resolveSpotSaleLot(
  state: FarmState,
  crop: string,
  requestedLotId: string,
  enforceDelivery: boolean,
): FarmState['inventory'][number] | undefined {
  if (requestedLotId.length > 0) {
    return state.inventory.find((candidate) => candidate.id === requestedLotId);
  }
  const matching = state.inventory.filter(
    (candidate) => candidate.productId === crop && candidate.quantity > 0,
  );
  if (enforceDelivery) {
    const delivered = matching.find(
      (candidate) => candidate.storageStructureId === 'elevator',
    );
    if (delivered !== undefined) return delivered;
  }
  return matching[0];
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
        "Sell at the engine-controlled elevator spot quote; crop-specific drying fees and scale shrink may apply, and severe moisture may be rejected. Reports both marketQuoteCentsPerUnit (the engine market quote) and effectivePriceCentsPerUnit (the price paid, which is priceCentsPerUnit); a harvested lot is capped at its stored book value until a favorable scheduled market report or an active price-spike event lifts the crop, and the response publishes bookValueCentsPerUnit (the cost-basis ceiling) and maxPayableCentsPerUnit (the highest per-unit price this close can pay). The evening quote is the previous day's close: the evening close prints at the end of the evening phase. When the run enforces physical delivery (see get_observation sales.deliveryEnforcementEnabled) an undelivered lot is refused with DELIVERY_REQUIRED naming haul_load; haul it first with schedule_delivery + haul_load, or pass scheduleHaul=true to book the haul inline (DELIVERY_SCHEDULED) or enforceDelivery=true to opt in on a non-enforced run. Non-bushel root/weight lots (cwt/t) settle at the catalog per-unit quote with dryingFee=0 and no scale shrink. Optionally pass signalRef (delivered advice) or rumourRef (a seeded price rumour from get_observation) to move the quote inside its published bounded cap; verified accurate price forecasts also earn a bounded forecast-skill adjustment inside the same cap. Pass liquidation=true to realize at the forced-liquidation mark (book value times the published bucket haircut), capped by the quote.",
      invoke: (initialState, args, context) => {
        let state = initialState;
        const input = asRecord(args);
        const liquidationMode = input['liquidation'] === true;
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
        const requestedLotId = stringArgAny(input, 'lotId', 'lot_id');
        // Delivery enforcement is a run-level, state-derived, escalate-only
        // rule shared with `haul_load`/`settle_elevator`; a caller cannot opt a
        // standard run out of it by passing `enforceDelivery: false`.
        const enforceDelivery = effectiveDeliveryEnforcement(
          state,
          input['enforceDelivery'],
        );
        const saleLot = resolveSpotSaleLot(
          state,
          crop,
          requestedLotId,
          enforceDelivery,
        );
        // A pest-contaminated lot is refused before the delivery routing check:
        // the shared buyer gate names the paid bait recovery, so the agent is
        // never told to haul a lot that cannot legally leave the farm.
        if (saleLot !== undefined) {
          const pestGate = storagePestBuyerGate(state, saleLot.id);
          if (!pestGate.ok) {
            return {
              state,
              code: pestGate.code,
              data: { ...pestGate.data },
            };
          }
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
          const pendingRequest =
            signalDecision?.ok === false
              ? signalDecision.pendingRequest
              : undefined;
          return {
            state,
            code:
              signalDecision?.ok === false ? signalDecision.code : 'UNKNOWN_ID',
            data: {
              crop,
              signalRef: signalRefArg,
              ...(signalDecision?.ok === false
                ? { reason: signalDecision.reason }
                : {}),
              ...(pendingRequest === undefined
                ? {}
                : {
                    sourceId: pendingRequest.sourceId,
                    topic: pendingRequest.topic,
                    requestedAt: pendingRequest.requestedAt,
                    dueAt: pendingRequest.dueAt,
                    pending: true,
                    enablingTool: 'get_advice',
                  }),
            },
          };
        }
        if (
          signalDecision?.ok === true &&
          isPriceDecisionAdviceTopic(signalDecision.signal.topic) &&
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
        // A seeded briefing rumour is a second bounded decision input: the
        // caller names a rumour id generated for this run/day, never a price.
        const rumourRefArg = stringArgAny(input, 'rumourRef');
        const rumourSeed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const rumourDecision =
          rumourRefArg.length > 0
            ? resolveBriefingRumour(
                rumourSeed,
                state.clock.yearIndex,
                state.clock.day,
                rumourRefArg,
                state.market,
                farmTradeableSubjectIds(state),
              )
            : null;
        if (rumourRefArg.length > 0 && rumourDecision === null) {
          return {
            state,
            code: 'UNKNOWN_ID',
            data: {
              crop,
              rumourRef: rumourRefArg,
              reason: 'no seeded briefing rumour matches this id and day',
              enablingTool: 'get_observation',
            },
          };
        }
        if (
          rumourDecision !== null &&
          rumourDecision.claim !== undefined &&
          marketCrop(rumourDecision.claim.subjectId) !== marketCrop(crop)
        ) {
          return {
            state,
            code: 'INVALID_SALE',
            data: {
              rejectionCode: 'RUMOUR_SUBJECT_MISMATCH',
              reason: 'price rumour must be grounded in the sold crop',
              crop: marketCrop(crop),
              rumourSubjectId: marketCrop(rumourDecision.claim.subjectId),
              rumourRef: rumourRefArg,
              enablingTool: 'get_observation',
            },
          };
        }
        const saleMemoSuffix =
          signalDecision?.ok === true
            ? adviceSaleMemo(signalDecision.signal)
            : '';
        const rumourMemoSuffix =
          rumourDecision === null || rumourDecision.claim === undefined
            ? ''
            : ` rumour=${rumourRefArg} rel=${rumourDecision.reliability} dir=${rumourDecision.claim.direction}`;
        const saleMemo =
          saleMemoSuffix.length > 0 || rumourMemoSuffix.length > 0
            ? `Spot sale: ${crop}${saleMemoSuffix}${rumourMemoSuffix}`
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
        // The guard checks the exact lot the settlement will consume; a bare
        // crop key is not a collateral id and is only a legacy fallback when no
        // lot exists at all.
        {
          const resolvedLotId =
            saleLot?.id ?? (requestedLotId.length > 0 ? requestedLotId : crop);
          const guardIds =
            saleLot !== undefined ? [saleLot.id] : [resolvedLotId];
          const checks = guardIds.map((id) =>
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
          const ignoredArgs = [
            ...new Set([
              ...ignoredPriceArgs,
              ...callerAttestationIgnoredArgs(input),
            ]),
          ];
          return {
            state,
            code: 'INVALID_SALE',
            data: {
              rejectionCode: 'CALLER_PRICING_IGNORED',
              ignoredArgs,
              retryWithoutArgs: ignoredArgs,
              field: ignoredPriceArgs[0],
              reason: 'spot price is engine-controlled',
              enablingTool: 'sell_spot',
            },
          };
        }
        const marketCropId = crop === 'corn_early' ? 'corn' : crop;
        const requestedQuantity = numberArg(
          input,
          'quantity',
          numberArg(input, 'qty', Number.NaN),
        );
        // A named lot settles whole when quantity is omitted; otherwise the
        // caller must supply a positive quantity (and the error names the field).
        const quantityIsExplicit = Number.isFinite(requestedQuantity);
        let quantity = quantityIsExplicit
          ? requestedQuantity
          : saleLot !== undefined && Number.isFinite(saleLot.quantity)
            ? saleLot.quantity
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
        // A fresh, crop-matched price signal is a bounded decision input on how
        // much of the lot to sell when the caller did not name a quantity.
        let saleSharePct = 100;
        if (
          !quantityIsExplicit &&
          signalDecision?.ok === true &&
          isPriceDecisionAdviceTopic(signalDecision.signal.topic)
        ) {
          const shareQuote = marketPrice(
            state.market ?? createMarketState(),
            marketCropId,
          );
          const share = adviceSaleSharePct(signalDecision.signal, shareQuote);
          if (share < 100) {
            saleSharePct = share;
            quantity = Math.max(1, Math.floor((quantity * share) / 100));
          }
        }
        const rankedDestinations = enforceDelivery
          ? rankHaulDestinations(
              state,
              context,
              crop,
              quantity,
              typeof saleLot?.moisturePct === 'number'
                ? saleLot.moisturePct
                : 15,
            )
          : [];
        const deliveryDest =
          rankedDestinations[0]?.buyerId ||
          saleLot?.storageStructureId ||
          COUNTERPARTY.elevator;
        // The destination buyer is refused before any market quote is read.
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
        const destStanding = getBuyerStanding(state, deliveryDest);
        const delivered =
          saleLot !== undefined &&
          (saleLot.storageStructureId === 'elevator' ||
            saleLot.storageStructureId === deliveryDest);
        if (enforceDelivery && saleLot !== undefined && !delivered) {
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
                lotId: saleLot.id,
                quantity,
                destination: deliveryDest,
                enablingTool: 'haul_load',
                reason:
                  'spot sale requires the lot to be delivered (haul_load/settle_elevator) or scheduleHaul=true',
              },
            };
          }
          const deliverySlots = deliverySlotsForDest(
            context?.catalog,
            deliveryDest,
          );
          // sell_spot is an evening outlet; when the current phase is outside
          // the receiver's hours the booking targets the next receiving day so
          // the work order can be activated in slot instead of missing today.
          const bookingDay = deliveryWithinHours(
            state.clock.phase,
            deliverySlots,
          )
            ? state.clock.day
            : state.clock.day >= DAYS_PER_CROP_YEAR
              ? 1
              : state.clock.day + 1;
          const result = scheduleHaulBooking(
            state,
            { ...input, deliveryDay: bookingDay },
            saleLot.id,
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
        const certificationDefinitions = certificationDefinitionsFor(context);
        const preAuditState = state;
        const certificationOutcome = resolveCertificationSale({
          state,
          definitions: certificationDefinitions,
          cropId: marketCropId,
          seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
          clock: state.clock,
          saleUnits: quantity,
          saleValueCents: Math.max(1, Math.round(price * quantity)),
          recordViolation,
        });
        state = certificationOutcome.state;
        const certificationPremiumPct = certificationOutcome.premiumPct;
        try {
          const lot =
            saleLot === undefined
              ? undefined
              : state.inventory.find(
                  (candidate) => candidate.id === saleLot.id,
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
          // Selling inventory the farm does not hold is refused here so no
          // downstream lot read sees an undefined lot and the caller gets a
          // stable business code instead of an implementation message.
          if (saleLot === undefined) {
            return {
              state: preAuditState,
              code: 'INSUFFICIENT_INVENTORY',
              data: { crop, quantity, enablingTool: 'harvest' },
            };
          }
          const lotHoldBlock =
            lot === undefined
              ? null
              : lotConsumptionBlock(lot, state.clock, {
                  state,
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
              consent: true,
            });
            if (settlementBlock !== null) {
              return {
                state: preAuditState,
                code: settlementBlock.code,
                data: { crop, lotId: lot.id, ...settlementBlock },
              };
            }
            // Outlet parity: a processed_* finished lot must clear the same
            // spoilage/withdrawal/lineage hold at spot that sell_product and
            // sell_direct enforce, even though no crop quote currently lets
            // one reach this exit.
            const finishedBlock = finishedGoodSaleGate(state, lot, state.clock);
            if (finishedBlock !== null) {
              const refusal = finishedGoodSaleRefusal(finishedBlock, lot.id);
              if (refusal !== null) {
                return {
                  state: preAuditState,
                  code: refusal.code,
                  data: {
                    crop,
                    lotId: lot.id,
                    reason: refusal.reason,
                    enablingTool: refusal.enablingTool,
                  },
                };
              }
            }
          }
          // Unit integrity: the spot quote is published per the crop's catalog
          // base unit. A lot carried in a different unit cannot be priced off
          // that quote (a kg potato must not settle at the cwt quote); the only
          // allowance is the documented oilseed lb test-weight conversion.
          const catalogQuoteUnit = cropDefinition?.base_price?.unit;
          if (
            lot !== undefined &&
            catalogQuoteUnit !== undefined &&
            lot.unit !== catalogQuoteUnit &&
            !(isGrainWeightLot(lot) && catalogQuoteUnit === 'bu')
          ) {
            return {
              state: preAuditState,
              code: 'UNIT_MISMATCH',
              data: {
                crop,
                lotId: lot.id,
                expectedUnit: catalogQuoteUnit,
                actualUnit: lot.unit,
                reason: 'lot unit does not match the catalog quote unit',
                enablingTool: 'get_inventory',
              },
            };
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
          // One standing application, on the destination's own score. The
          // published quote authority derives the standing-adjusted price so
          // this outlet and any other reader agree on the premium.
          const standingQuote = counterpartySalePriceCents(
            state,
            deliveryDest,
            marketCropId,
          );
          const destQuote =
            standingQuote > 0
              ? standingQuote
              : Math.max(
                  1,
                  Math.round(
                    (rawQuote > 0 ? rawQuote : price) *
                      destStanding.priceMultiplier,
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
          // Pre-standing base quote in the lot's own unit: the lot-value cap is
          // compared against this book value, then the buyer standing
          // multiplier is applied after the cap so a trusted buyer's premium is
          // never swallowed by a harvested lot's cost basis.
          const lotBaseQuote =
            lotUnit !== undefined &&
            lotUnit !== 'bu' &&
            cropDefinition?.base_price?.unit === lotUnit &&
            typeof catalogUnitPrice === 'number' &&
            catalogUnitPrice > 0
              ? catalogUnitPrice
              : rawQuote > 0
                ? rawQuote
                : price;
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
            isGrainWeightLot(lot) &&
            (handlingProfile?.handling_class === 'grain' ||
              handlingProfile?.handling_class === 'oilseed')
              ? grainWeightLbPerBushel(lot.productId)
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
          // One settlement-grade authority across every outlet: the shared
          // gate adds the co-storage bin-mixing spread so a lot cannot grade
          // higher at spot than at the elevator.
          const spotGrade =
            lot === undefined
              ? settlementCap.grade
              : settlementGradeForLot(state, lot);
          // The lot's settled value already embeds harvest quality, grade and
          // IP/malting premiums. The graded market quote is the floor and the
          // fallback for ungraded lots; no caller mark enters this price.
          const graded = lot !== undefined && isGradedLotId(lot.id);
          const gradedRegisterPrice =
            lot === undefined ? undefined : gradedLotPriceCentsPerUnit(lot);
          const settledPricing = settledLotPriceCents({
            quantity: lot?.quantity ?? quantity,
            ...(lot === undefined
              ? {}
              : { traceable: traceabilityComplete(lot) }),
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
            basePriceCentsPerUnit: lotBaseQuote,
            grade: spotGrade,
            // A graded post-harvest lot carries an engine-owned register price
            // that includes the packhouse premium: its book value is a cost
            // basis, and the outlet must not cap it at the raw market quote.
            marketPriceCentsPerUnit:
              graded && gradedRegisterPrice !== undefined
                ? Math.max(lotBaseQuote, gradedRegisterPrice)
                : lotBaseQuote,
            ...(graded || reportLiftedCrop(state, crop)
              ? { bookValueIsCostBasisOnly: true }
              : {}),
            // The standing multiplier is applied after the lot-value cap, so
            // a trusted buyer's premium survives a harvested lot's cost basis.
            counterpartyPriceMultiplier: destStanding.priceMultiplier,
            // An active market event lifts the lot-value cap by the same
            // published multiplier as the quote, so a price spike reaches cash.
            eventPriceMultiplier: state.market?.spikeMultiplier ?? 1,
            liquidation: liquidationMode,
          });
          if (settledPricing.refusal !== undefined) {
            return {
              state: withSaleRefusalPersisted(
                preAuditState,
                lot?.id,
                settledPricing.refusal,
              ),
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
          const maltingAdjustment =
            (crop === 'barley' || lot?.productId === 'barley') &&
            (spotGrade === 'malting' || spotGrade === 'feed')
              ? maltingBarleyPriceAdjustment({
                  grade: spotGrade,
                  proteinPct: lot?.proteinPct ?? lot?.harvestReport?.proteinPct,
                  moisturePct:
                    typeof lot?.moisturePct === 'number'
                      ? lot.moisturePct
                      : null,
                  germinationPct:
                    (lot as { readonly germinationPct?: number } | undefined)
                      ?.germinationPct ?? lot?.harvestReport?.germinationPct,
                  donRiskPct: lot?.donRiskPct,
                  fusariumRejected: lot?.fusariumRejected,
                })
              : null;
          // The in-spec malting premium (and the off-spec feed deduction) is
          // added after the lot-value cap, matching settle_elevator so a
          // malting lot is never capped back to par by its book value.
          const settledPriceAfterMalting = Math.max(
            1,
            settledPricing.priceCentsPerUnit +
              (maltingAdjustment === null
                ? 0
                : maltingAdjustment.premiumCentsPerBu -
                  maltingAdjustment.feedDiscountCentsPerBu),
          );
          const baseEffectivePrice = Math.max(
            1,
            Math.round(
              settledPriceAfterMalting * (1 + certificationPremiumPct / 100),
            ),
          );
          // A fresh, state-derived signal is a real decision input, but only
          // inside the published cap; the caller supplies a reference, never a
          // value, band or multiplier.
          const advicePriceMultiplier =
            signalDecision?.ok === true
              ? adviceSalePriceMultiplier(signalDecision.signal, price)
              : 1;
          // A resolved briefing price rumour is a second bounded decision
          // input: at most RUMOUR_SALE_PRICE_CAP_BPS weighted by its published
          // reliability band, never a caller-supplied multiplier.
          const rumourPriceMultiplier =
            rumourDecision === null
              ? 1
              : rumourSalePriceMultiplier(rumourDecision, price);
          const forecastSkillCapApplied =
            lot === undefined
              ? 0
              : forecastSkillBps(
                  state.extendedSystems?.infoNetwork?.forecastSubmissions,
                  state.clock,
                  rumourSeed,
                  crop,
                  price,
                  cachedPriceResolver(state.market?.closeHistory),
                );
          const forecastPriceMultiplier =
            forecastSkillCapApplied === 0
              ? 1
              : 1 + forecastSkillCapApplied / 10_000;
          const appliedCapBps =
            signalDecision?.ok === true &&
            isPriceDecisionAdviceTopic(signalDecision.signal.topic)
              ? Math.min(
                  ADVICE_SALE_PRICE_CAP_MAX_BPS,
                  Math.max(
                    0,
                    signalDecision.signal.capBps ?? ADVICE_SALE_PRICE_CAP_BPS,
                  ),
                )
              : undefined;
          const combinedPriceMultiplier =
            advicePriceMultiplier *
            rumourPriceMultiplier *
            forecastPriceMultiplier;
          const cappedPriceMultiplier = Math.max(
            1 - ADVICE_SALE_PRICE_CAP_MAX_BPS / 10_000,
            Math.min(
              1 + ADVICE_SALE_PRICE_CAP_MAX_BPS / 10_000,
              combinedPriceMultiplier,
            ),
          );
          const quotedEffectivePrice = Math.max(
            1,
            Math.round(baseEffectivePrice * cappedPriceMultiplier),
          );
          // Liquidation sales never exceed the published forced bucket mark,
          // even after an advice/certification premium.
          const effectivePrice =
            liquidationMode && settledPricing.forcedLiquidation !== undefined
              ? Math.min(quotedEffectivePrice, settledPricing.priceCentsPerUnit)
              : quotedEffectivePrice;
          // Settle storage-docked lots on the whole-payment total so a
          // sub-cent-per-unit dock (0.11 loss on a 4 c/lb pumpkin) still
          // reaches cash instead of rounding back to the fresh quote.
          const settledTotalCents =
            lot === undefined
              ? undefined
              : settledLotPaymentCents(
                  settledPricing,
                  paidQuantity,
                  lot.quantity,
                );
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
            // Throughput is the destination's own daily receiving band, the
            // same authority the booking gate and elevator matrix read.
            const deliveryRate = receivingUnloadingRateBuPerHour(
              context?.catalog,
              deliveryDest,
            );
            deliveryQueue = elevatorQueueCost(
              queuedBu,
              quantity,
              deliveryRate,
              ELEVATOR_OPERATING_HOURS_PER_DAY,
            );
            deliveryQueueWaitHours = elevatorQueueWaitHours(
              queuedBu,
              deliveryRate,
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
          // Defense in depth: the settlement consumes `lot` (or falls back to
          // the crop), so re-check the lien on that exact id right before the
          // money moves. A lot selected differently than the precheck can
          // never settle while pledged.
          if (lot !== undefined) {
            const finalLien = lienSaleGuard(
              state.programsState?.applications ?? [],
              lot.id,
            );
            if (!finalLien.allowed) {
              return {
                state: preAuditState,
                code: 'SALE_REQUIRES_LIEN_RELEASE',
                data: {
                  crop,
                  lotId: lot.id,
                  reason: finalLien.reason,
                  enablingTool: finalLien.enablingTool,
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
          const ignoredArgs = [
            ...attemptedSpotOverrideArgs(input),
            ...callerAttestationIgnoredArgs(input),
            ...(input['enforceDelivery'] === false && enforceDelivery
              ? ['enforceDelivery']
              : []),
          ];
          // A spot sale settles immediately and only after the lot is at the
          // buyer, so there is no delivery window to miss here: the single
          // miss authority is Night `applyDeliveryWindowMisses`.
          const droughtOutletAdvisory = resolveDroughtOutlets(
            state,
            state.clock,
            lot === undefined ? {} : { sale: lot },
            typeof context?.seed === 'string' ? context.seed : undefined,
          );
          // Wet elevator grain can be dried at settlement (shrinking the load
          // and charging a fee) while still taking the moisture grade haircut.
          // Disclose the grade the same lot would earn after drying so the
          // agent can compare against `manage_storage dry_batch` directly.
          const dryingFirstAdvisory = (() => {
            if (
              lot === undefined ||
              !elevatorLot ||
              wet.dryingFeeStatus !== 'charged' ||
              spotGrade !== 'high moisture'
            ) {
              return null;
            }
            const bands = grainMoistureBandsForCrop(lot.productId);
            const postDryingGrade = grainGradeAfterDrying(
              spotGrade,
              dryingGate ?? bands.safeMaxPct ?? 15,
              bands.safeMaxPct,
            );
            if (postDryingGrade === null || postDryingGrade === spotGrade) {
              return null;
            }
            const priceNow = qualityAdjustedPriceCents(unitPrice, spotGrade);
            const priceAfter = qualityAdjustedPriceCents(
              unitPrice,
              postDryingGrade,
            );
            const gainPerUnit = Math.max(0, priceAfter - priceNow);
            return {
              postDryingGrade,
              dryingFirstPriceGainCentsPerUnit: gainPerUnit,
              dryingFirstSavesCents: Math.round(
                gainPerUnit * result.paidQuantity,
              ),
              dryingFirstTool: 'manage_storage',
              dryingFirstAction: 'dry_batch',
            };
          })();
          return {
            state: soldState,
            code: 'OK',
            data: {
              droughtOutletAdvisory,
              ...(dryingFirstAdvisory === null ? {} : dryingFirstAdvisory),
              marketQuoteCentsPerUnit: unitPrice,
              priceCentsPerUnit: effectivePrice,
              bookCapped: settledPricing.bookCapped === true,
              ...(settledPricing.settledValueCentsPerUnit === null
                ? {}
                : {
                    bookValueCentsPerUnit:
                      settledPricing.settledValueCentsPerUnit,
                  }),
              ...(settledPricing.maxPayableCentsPerUnit === undefined
                ? {}
                : {
                    maxPayableCentsPerUnit:
                      settledPricing.maxPayableCentsPerUnit,
                  }),
              eventAdjusted: settledPricing.eventAdjusted === true,
              ...(liquidationMode &&
              settledPricing.forcedLiquidation !== undefined
                ? {
                    liquidation: settledPricing.forcedLiquidation,
                  }
                : {}),
              marketQuoteUnit:
                lotUnit !== undefined && lotUnit !== 'bu' ? lotUnit : 'bu',
              effectivePriceCentsPerUnit: effectivePrice,
              ...(maltingAdjustment !== null && maltingAdjustment.applied
                ? {
                    maltingApplied: maltingAdjustment.specsMet,
                    maltingPremiumCentsPerBu:
                      maltingAdjustment.premiumCentsPerBu,
                    maltingFeedDiscountCentsPerBu:
                      maltingAdjustment.feedDiscountCentsPerBu,
                  }
                : {}),
              ...(advicePriceMultiplier === 1 ? {} : { advicePriceMultiplier }),
              ...(forecastSkillCapApplied === 0
                ? {}
                : {
                    forecastSkillBps: forecastSkillCapApplied,
                    forecastSkillMultiplier: forecastPriceMultiplier,
                  }),
              ...(saleSharePct === 100
                ? {}
                : {
                    saleSharePct,
                    sellTiming: 'partial_lot',
                    signalRef: signalRefArg,
                  }),
              ...(appliedCapBps === undefined ? {} : { capBps: appliedCapBps }),
              ...(signalDecision?.ok === true &&
              isPriceDecisionAdviceTopic(signalDecision.signal.topic)
                ? {
                    signalValue: signalDecision.signal.observation.value,
                    signalErrorBand:
                      signalDecision.signal.observation.errorBand,
                  }
                : {}),
              ...(rumourDecision === null
                ? {}
                : {
                    rumourRef: rumourRefArg,
                    rumourReliability: rumourDecision.reliability,
                    ...(rumourPriceMultiplier === 1
                      ? {}
                      : { rumourPriceMultiplier }),
                  }),
              grade: spotGrade,
              ...(certificationPremiumPct > 0
                ? { certificationPremiumPct }
                : {}),
              enrolledAcres: certificationOutcome.enrolledAcres,
              certificationSaleUnits: certificationOutcome.saleUnits,
              certificationProrationBasis: certificationOutcome.prorationBasis,
              certificationAnnualValueCapCents:
                certificationOutcome.annualEligibleValueCents,
              certificationEligibleSaleValueCents:
                certificationOutcome.eligibleSaleValueCents,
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
                    queueIdleCostCents: queueCostCents,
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
