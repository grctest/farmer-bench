/** Defines agent tools for commodity sales, market information, and contracts. */
import { errorMessage } from '../../core/errors.ts';

import {
  type CertificationDefinition,
  resolveCertificationSale,
} from '../../engine/certifications.ts';
import { contractorRate } from '../../engine/commercial-helpers.ts';
import { recordViolation } from '../../engine/compliance.ts';
import {
  clampStanding,
  deliveryWindowStandingDelta,
} from '../../engine/direct-channels.ts';
import { mycotoxinRiskIndex } from '../../engine/drying.ts';
import {
  deliveryDaysLate,
  deliveryWindowMissed,
  ELEVATOR_UNLOADING_RATE_BU_PER_HOUR,
  elevatorDryingFeeCents,
  elevatorQueueCost,
  elevatorQueueWaitHours,
  elevatorScaleShrink,
  queueIdleCostCents,
} from '../../engine/elevator.ts';
import {
  bulkDiscountCents,
  inputAvailability,
} from '../../engine/input-market.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { lienSaleGuard } from '../../engine/lender.ts';
import { saleGateForHerd } from '../../engine/livestock-cohorts.ts';
import { herdQuarantined } from '../../engine/livestock-disease.ts';
import { checkLivestockSaleAllowed } from '../../engine/livestock-health.ts';
import {
  DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD,
  processorDeliverySlots,
} from '../../engine/livestock-processing.ts';
import {
  herdWelfare,
  welfarePremiumMultiplier,
} from '../../engine/livestock-welfare.ts';
import { settledLotPriceCents } from '../../engine/market-sale-paths.ts';
import {
  counterpartySalePriceCents,
  deliveryEnforcementEnabled,
  futuresSettlementEntries,
} from '../../engine/market-system.ts';
import {
  priceHtaContract,
  signForwardContract,
} from '../../engine/marketing-contracts.ts';
import {
  createMarketState,
  FUTURES_INITIAL_MARGIN_RATE,
  type FuturesPosition,
  marketPrice,
  sellSpot,
  sellSpotLot,
} from '../../engine/markets.ts';
import { COUNTERPARTY, recordSaleReputation } from '../../engine/reputation.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  spotSaleFrictionCents,
  transactionRoundTripLossCents,
} from '../../engine/transaction-friction.ts';
import { finishedGoodPriceCentsPerKg } from '../../engine/value-added-processing.ts';
import { sellLivestockProduct } from '../livestock/registry-livestock.ts';
import { manageProcessorQueue } from '../livestock/registry-livestock-depth.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';
import {
  bookedDeliveryBu,
  rankHaulDestinations,
  scheduleHaulBooking,
} from './logistics.ts';

/** Price-like argument names that finished-good sales never honour. */
export const FINISHED_GOOD_PRICE_ARGS: ReadonlySet<string> = new Set([
  'price',
  'priceCents',
  'price_cents',
  'priceCentsPerKg',
  'pricePerKg',
  'unitPriceCents',
]);

/** Sells a finished-good lot at its engine-controlled catalog price.
 *
 * Callers never set the price: revenue comes from the provisional finished-good
 * price register, and the sale is posted and inventory-reduced by `sellSpotLot`.
 */
function sellFinishedGoodLot(
  state: FarmState,
  product: string,
  quantity: number,
  memo: string,
):
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly lotId: string;
      readonly priceCentsPerKg: number;
      readonly revenueCents: number;
    }
  | { readonly ok: false; readonly code: string } {
  const priceCentsPerKg = finishedGoodPriceCentsPerKg(product);
  if (priceCentsPerKg === undefined) {
    return { ok: false, code: 'UNKNOWN_PRODUCT' };
  }
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return { ok: false, code: 'INVALID_SALE' };
  }
  const lot = state.inventory.find(
    (candidate) => candidate.productId === product && candidate.quantity > 0,
  );
  if (lot === undefined || lot.quantity < quantity - 1e-9) {
    return { ok: false, code: 'INSUFFICIENT_INVENTORY' };
  }
  const spoiled = state.extendedSystems?.valueAdded?.batches.some(
    (batch) => batch.outputLotId === lot.id && batch.spoiled,
  );
  if (spoiled === true) return { ok: false, code: 'EXPIRED_PRODUCT' };
  const sale = sellSpotLot(
    state,
    lot.id,
    product,
    quantity,
    priceCentsPerKg,
    state.clock,
    0,
    quantity,
    memo,
  );
  const ledger = sale.state.ledger;
  return {
    ok: true,
    state: {
      ...sale.state,
      finance: {
        ...sale.state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    lotId: lot.id,
    priceCentsPerKg,
    revenueCents: sale.revenueCents,
  };
}

// @lat: [[tool-catalog#Tool catalog#Markets and logistics]]
// @lat: [[tool-domains#Tool domains#Registry groups]]
/** Shared markets tool entries constant used across markets calculations. */
export const marketsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 22,
    tool: {
      name: 'sell_spot',
      domain: 'markets',
      action: 'sell_spot',
      phase: 'E',
      description:
        'Sell at the engine-controlled elevator spot quote; crop-specific drying fees and scale shrink may apply, and severe moisture may be rejected.',
      invoke: (initialState, args, context) => {
        let state = initialState;
        const input = asRecord(args);
        const crop = stringArg(input, 'crop');
        // Lien lock: pledged collateral without a recorded release cannot settle.
        {
          const requestedLot = stringArgAny(input, 'lotId', 'lot_id');
          const lien = lienSaleGuard(
            state.programsState?.applications ?? [],
            requestedLot.length > 0 ? requestedLot : crop,
          );
          if (!lien.allowed) {
            return {
              state,
              code: 'SALE_REQUIRES_LIEN_RELEASE',
              data: { crop, reason: lien.reason },
            };
          }
        }
        if (input['priceCents'] !== undefined) {
          return {
            state,
            code: 'INVALID_SALE',
            data: {
              field: 'priceCents',
              reason: 'spot price is engine-controlled',
            },
          };
        }
        const quantity = numberArg(
          input,
          'quantity',
          numberArg(input, 'qty', 0),
        );
        const marketCrop = crop === 'corn_early' ? 'corn' : crop;
        const quote = counterpartySalePriceCents(
          state,
          COUNTERPARTY.elevator,
          marketCrop,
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
        const enforcementOverride =
          typeof input['enforceDelivery'] === 'boolean'
            ? input['enforceDelivery']
            : undefined;
        const enforceDelivery = deliveryEnforcementEnabled(
          state,
          enforcementOverride,
        );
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
        const explicitDest = stringArgAny(
          input,
          'destination',
          'dest',
          'venue',
          'buyer',
        );
        const deliveryDest =
          explicitDest ||
          rankedDestinations[0]?.buyerId ||
          preflightLot?.storageStructureId ||
          'elevator';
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
                reason:
                  'spot sale requires the lot to be delivered (haul_load/settle_elevator) or scheduleHaul=true',
              },
            };
          }
          const result = scheduleHaulBooking(
            state,
            input,
            preflightLot.id,
            quantity,
            deliveryDest,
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
        const certificationOutcome = resolveCertificationSale({
          state,
          definitions: certificationDefinitions,
          cropId: marketCrop,
          seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
          clock: state.clock,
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
          const handlingProfile = context?.catalog?.grainHandling.profiles.find(
            (profile) =>
              profile.crop_id === crop || profile.crop_id === marketCrop,
          );
          const dryingGate = handlingProfile?.elevator_drying_gate_pct;
          const severeMoistureGate =
            handlingProfile?.elevator_severe_moisture_pct;
          const dryingFeeRate =
            handlingProfile?.elevator_drying_fee_cents_per_bu_per_point;
          const scaleShrinkRate =
            handlingProfile?.elevator_shrink_pct_per_moisture_point;
          if (
            lot !== undefined &&
            lot.unit === 'bu' &&
            (handlingProfile?.handling_class === 'grain' ||
              handlingProfile?.handling_class === 'oilseed') &&
            typeof lot.moisturePct === 'number' &&
            typeof severeMoistureGate === 'number' &&
            lot.moisturePct > severeMoistureGate
          ) {
            return {
              state,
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
          const dryingFeeStatus =
            lot === undefined
              ? 'unavailable'
              : lot.unit !== 'bu' ||
                  (handlingProfile?.handling_class !== 'grain' &&
                    handlingProfile?.handling_class !== 'oilseed')
                ? 'not_applicable'
                : lot.moisturePct === undefined ||
                    lot.moisturePct === null ||
                    typeof dryingGate !== 'number'
                  ? 'unavailable'
                  : lot.moisturePct > dryingGate
                    ? 'charged'
                    : 'not_required';
          const dryingFeeCents =
            dryingFeeStatus === 'charged' &&
            lot !== undefined &&
            typeof lot.moisturePct === 'number' &&
            typeof dryingGate === 'number'
              ? elevatorDryingFeeCents(
                  quantity,
                  lot.moisturePct,
                  dryingGate,
                  dryingFeeRate === null || dryingFeeRate === undefined
                    ? null
                    : (dryingFeeRate.min + dryingFeeRate.max) / 2,
                )
              : 0;
          const scaleSettlement =
            lot !== undefined &&
            lot.unit === 'bu' &&
            (handlingProfile?.handling_class === 'grain' ||
              handlingProfile?.handling_class === 'oilseed') &&
            typeof lot.moisturePct === 'number' &&
            typeof dryingGate === 'number'
              ? elevatorScaleShrink(
                  quantity,
                  lot.moisturePct,
                  dryingGate,
                  scaleShrinkRate === null || scaleShrinkRate === undefined
                    ? null
                    : (scaleShrinkRate.min + scaleShrinkRate.max) / 2,
                )
              : {
                  grossQuantityBu: quantity,
                  paidQuantityBu: quantity,
                  shrinkQuantityBu: 0,
                  shrinkPct: 0,
                };
          // Grade-linked payout plus mycotoxin dockage: wet or long-stored
          // grain is discounted; dry No. 1 lots are unaffected. Grain
          // temperature is provisional (20 C ambient) pending bin sensing.
          const mycotoxinRisk = mycotoxinRiskIndex(
            typeof lot?.moisturePct === 'number' ? lot.moisturePct : 14,
            20,
            lot?.wetHoldingHours ?? 0,
          );
          const mycotoxinSuspect = mycotoxinRisk >= 50;
          const effectiveGrade = mycotoxinSuspect
            ? 'sample'
            : (lot?.grade ?? 'US No. 1');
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
                }
              : {}),
            ...(typeof (lot as { qualityIndex?: unknown } | undefined)
              ?.qualityIndex === 'number'
              ? {
                  qualityIndex: (lot as { qualityIndex?: number | null })
                    .qualityIndex,
                }
              : {}),
            basePriceCentsPerUnit: price,
            grade: mycotoxinSuspect
              ? 'sample'
              : ((lot?.grade as string | null | undefined) ?? undefined),
            marketPriceCentsPerUnit: price,
          });
          const effectivePrice = Math.max(
            1,
            Math.round(
              settledPricing.priceCentsPerUnit *
                (1 + certificationPremiumPct / 100),
            ),
          );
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
                state,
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
                  scaleSettlement.paidQuantityBu,
                )
              : sellSpotLot(
                  state,
                  lot.id,
                  crop,
                  quantity,
                  effectivePrice,
                  state.clock,
                  dryingFeeCents,
                  scaleSettlement.paidQuantityBu,
                );
          let soldState = recordSaleReputation(
            result.state,
            'elevator',
            result.revenueCents,
          );
          // Tool-layer friction: spread + fee + slippage reduce proceeds.
          // The engine settlement is unchanged; the charge posts here.
          const friction = spotSaleFrictionCents({
            quantity: result.paidQuantity,
            bidUnitCents: effectivePrice,
            askUnitCents: price,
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
          const dueDay = numberArg(input, 'deliveryDay', state.clock.day);
          const dueYearIndex = numberArg(
            input,
            'deliveryYearIndex',
            state.clock.yearIndex,
          );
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
          return {
            state: soldState,
            code: 'OK',
            data: {
              priceCentsPerUnit: price,
              effectivePriceCentsPerUnit: effectivePrice,
              grade: effectiveGrade,
              ...(certificationPremiumPct > 0
                ? { certificationPremiumPct }
                : {}),
              ...(certificationOutcome.fraudCaught
                ? { certificationFraudCaught: true }
                : {}),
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
            state,
            code: 'INVALID_SALE',
            data: { message: errorMessage(error) },
          };
        }
      },
    },
  },
  {
    order: 38,
    tool: {
      name: 'get_contractor_rate',
      domain: 'markets',
      action: 'get_contractor_rate',
      phase: '*',
      description: 'Return contractor rate.',
      invoke: (state, args) => {
        const input = asRecord(args);
        try {
          const rate = contractorRate(
            numberArg(input, 'baseCents', 0),
            numberArg(input, 'remainingCapacityPct', 0),
          );
          return { state, code: 'OK', data: { rateCents: rate } };
        } catch (error) {
          return {
            state,
            code: 'CONTRACTOR_UNAVAILABLE',
            data: { message: errorMessage(error) },
          };
        }
      },
    },
  },
  {
    order: 42,
    tool: {
      name: 'get_transaction_friction',
      domain: 'markets',
      action: 'get_friction',
      phase: '*',
      description: 'Return round-trip loss.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const loss = transactionRoundTripLossCents(
          numberArg(input, 'buyCents', 0),
          numberArg(input, 'sellCents', 0),
          numberArg(input, 'feesCents', 0),
        );
        return { state, code: 'OK', data: { lossCents: loss } };
      },
    },
  },
  {
    order: 49,
    tool: {
      name: 'place_limit_order',
      domain: 'markets',
      action: 'place_limit',
      phase: 'M/A/E',
      description:
        'Park a limit order as a dated notice. No intraday price path is modeled, so fills are NOT simulated: this tool records intent only and never moves cash or inventory.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const item = {
          id: `SCHED-${state.scheduled.length + 1}`,
          dueDay: numberArg(input, 'expiresDay', state.clock.day),
          kind: 'limit_order',
          amountCents: numberArg(input, 'priceCents', 0),
        };
        return {
          state: { ...state, scheduled: [...state.scheduled, item] },
          code: 'OK',
          data: {
            ...item,
            status: 'resting',
            fillSimulated: false,
            cashEffectCents: 0,
          },
        };
      },
    },
  },
  {
    order: 37,
    tool: {
      name: 'sign_marketing_contract',
      domain: 'markets',
      action: 'sign_contract',
      phase: 'M/A/E',
      description:
        'Sign an engine-priced crop contract: forward, deferred_pay, hta (price later at delivery or via price_hta), basis (needs basisCentsPerUnit over the delivery reference), or min_price (floor plus provisional fee).',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const cropId = stringArg(input, 'crop');
        const crop = context?.catalog?.crops.crops.find(
          (candidate) => candidate.id === cropId,
        );
        if (crop === undefined || crop.base_price === null) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              crop: cropId,
              reason: 'crop has no contract price profile',
            },
          };
        }
        const buyer = stringArgAny(input, 'buyer', 'buyerId');
        const channel = context?.catalog?.markets.channels.find(
          (candidate) =>
            candidate.id === buyer &&
            (candidate.crop_ids.includes(cropId) ||
              candidate.crop_ids.includes('*')),
        );
        if (channel === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              buyer,
              crop: cropId,
              reason: 'buyer does not offer a contract for this crop',
            },
          };
        }
        const requestedSlot = input['deliverySlot'] ?? input['delivery_slot'];
        const deliverySlot =
          requestedSlot === undefined
            ? channel.delivery_slots[0]
            : requestedSlot;
        if (deliverySlot !== 'morning' && deliverySlot !== 'afternoon') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              buyer: channel.id,
              deliverySlot: requestedSlot,
              reason: 'buyer has no supported delivery slot for this contract',
            },
          };
        }
        if (!channel.delivery_slots.includes(deliverySlot)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              buyer: channel.id,
              deliverySlot,
              reason: 'buyer does not offer this delivery slot',
            },
          };
        }
        const type = input['type'] ?? 'forward';
        if (
          (type !== 'forward' &&
            type !== 'deferred_pay' &&
            type !== 'hta' &&
            type !== 'basis' &&
            type !== 'min_price') ||
          input['price'] !== undefined ||
          input['priceCents'] !== undefined
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason:
                'contract type must be forward, deferred_pay, hta, basis or min_price; prices are engine-set',
            },
          };
        }
        const basisValue = input['basisCentsPerUnit'] ?? input['basis'];
        const floorValue = input['floorPriceCentsPerUnit'] ?? input['floor'];
        const capacityValue = input['capacityBu'] ?? input['capacity'];
        const maxMoistureValue =
          input['maxMoisturePct'] ??
          input['maxMoisture'] ??
          input['max_moisture_pct'];
        return signForwardContract(state, {
          type,
          cropId,
          buyer: channel.id,
          quantity: numberArg(input, 'qty', numberArg(input, 'quantity', 0)),
          unit: crop.base_price.unit,
          basePriceCentsPerUnit: crop.base_price.amount_cents,
          deliveryDay: numberArg(
            input,
            'deliveryDay',
            numberArg(input, 'delivery_day', 0),
          ),
          deliverySlot,
          ...(typeof capacityValue === 'number'
            ? { capacityBu: capacityValue }
            : {}),
          ...(typeof maxMoistureValue === 'number'
            ? { maxMoisturePct: maxMoistureValue }
            : {}),
          ...(type === 'deferred_pay'
            ? {
                paymentDay: numberArg(
                  input,
                  'paymentDay',
                  numberArg(input, 'payment_day', 0),
                ),
              }
            : {}),
          ...(type === 'basis' && typeof basisValue === 'number'
            ? { basisCentsPerUnit: Math.trunc(basisValue) }
            : {}),
          ...(type === 'min_price' && typeof floorValue === 'number'
            ? { floorPriceCentsPerUnit: Math.trunc(floorValue) }
            : {}),
        });
      },
    },
  },
  {
    order: 38,
    tool: {
      name: 'price_hta',
      domain: 'markets',
      action: 'price_hta',
      phase: 'M/A/E',
      description:
        'Lock the delivery reference price on an open HTA contract. Unpriced HTAs settle at the delivery-day spot.',
      invoke: (state, args) => {
        const input = asRecord(args);
        return priceHtaContract(
          state,
          stringArgAny(input, 'contractId', 'contract'),
        );
      },
    },
  },
  {
    order: 51.9,
    tool: {
      name: 'sell_forage',
      domain: 'markets',
      action: 'sell_forage',
      phase: 'M/A/E',
      description:
        'Sell a baled hay or silage inventory lot at its catalog price, adjusted by any recorded forage test RFV. Caller-supplied prices are ignored.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const product = stringArgAny(input, 'product', 'productId', 'crop');
        if (product !== 'hay' && product !== 'silage') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { product, reason: 'product must be hay or silage' },
          };
        }
        const quantity = numberArg(
          input,
          'quantityKg',
          numberArg(input, 'quantity', 0),
        );
        if (!Number.isFinite(quantity) || quantity <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              product,
              quantity,
              reason: 'positive quantityKg is required',
            },
          };
        }
        const lotId = stringArgAny(input, 'lotId', 'inventoryLotId');
        const lot = state.inventory.find((candidate) =>
          lotId.length > 0
            ? candidate.id === lotId
            : candidate.productId === product && candidate.quantity > 0,
        );
        if (
          lot === undefined ||
          lot.productId !== product ||
          lot.quantity < quantity
        ) {
          return {
            state,
            code: 'INVENTORY_SHORT',
            data: { product, lotId, quantity },
          };
        }
        const catalogPrice = context?.catalog?.products.products.find(
          (candidate) => candidate.id === product,
        )?.base_price.amount_cents;
        if (catalogPrice === undefined || catalogPrice <= 0) {
          return { state, code: 'NOT_FOUND', data: { product } };
        }
        const rfv = (lot as { testedRfv?: number }).testedRfv ?? 100;
        const pricePerKg = Math.max(
          1,
          Math.round(catalogPrice * Math.max(0.6, Math.min(1.2, rfv / 100))),
        );
        const sold = sellSpotLot(
          state,
          lot.id,
          product,
          quantity,
          pricePerKg,
          state.clock,
          0,
          quantity,
          `Forage sale: ${product}`,
        );
        return {
          state: sold.state,
          code: 'OK',
          data: {
            product,
            lotId: lot.id,
            quantityKg: quantity,
            priceCentsPerKg: pricePerKg,
            revenueCents: sold.revenueCents,
          },
        };
      },
    },
  },
  {
    order: 52,
    tool: {
      name: 'sell_product',
      domain: 'markets',
      action: 'sell_product',
      phase: 'M/A/E',
      description:
        'Sell livestock products at catalog prices; extracted honey can use a seasonal auction channel. Processed_* finished-good lots also settle here at their provisional product price; caller-supplied prices are ignored.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const product = stringArgAny(
          input,
          'product',
          'productId',
          'crop',
          'product_id',
        );
        if (finishedGoodPriceCentsPerKg(product) !== undefined) {
          const quantity = numberArg(
            input,
            'quantity',
            numberArg(input, 'qty', 0),
          );
          const sold = sellFinishedGoodLot(
            state,
            product,
            quantity,
            `Finished-good sale: ${product}`,
          );
          if (!sold.ok) {
            return { state, code: sold.code, data: { product, quantity } };
          }
          const ignoredArgs = Object.keys(input).filter((key) =>
            FINISHED_GOOD_PRICE_ARGS.has(key),
          );
          return {
            state: sold.state,
            code: 'OK',
            data: {
              product,
              lotId: sold.lotId,
              quantity,
              priceCentsPerKg: sold.priceCentsPerKg,
              revenueCents: sold.revenueCents,
              ignoredArgs,
            },
          };
        }
        // Redirect harvested crops to the crop-sale tools instead of
        // returning an opaque NOT_FOUND from the livestock-only settlement
        // path. Crops are not catalog products, so match crop catalog ids
        // and non-product inventory lots; everything else keeps its existing
        // behavior byte-for-byte.
        const catalogProduct = context?.catalog?.products.products.find(
          (candidate) => candidate.id === product,
        );
        const cropIds: ReadonlySet<string> = new Set(
          (context?.catalog?.crops.crops ?? []).map(
            (candidate) => candidate.id,
          ),
        );
        const hasHarvestLot =
          catalogProduct === undefined &&
          state.inventory.some((lot) => lot.productId === product);
        if (cropIds.has(product) || hasHarvestLot) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              product,
              reason: 'crop products are sold through the crop-sale tools',
              redirect: ['sell_spot', 'settle_elevator'],
            },
          };
        }
        const lien = lienSaleGuard(
          state.programsState?.applications ?? [],
          product,
        );
        if (!lien.allowed) {
          return {
            state,
            code: 'SALE_REQUIRES_LIEN_RELEASE',
            data: { product, reason: lien.reason },
          };
        }
        // sellLivestockProduct reads `product` only; normalize the aliases
        // accepted by this tool before handing arguments to the handler.
        const sold = sellLivestockProduct(
          state,
          { ...input, product },
          context,
        );
        if (sold.code !== 'OK') return sold;
        const data = asRecord(sold.data);
        const revenueCents =
          typeof data['revenueCents'] === 'number' ? data['revenueCents'] : 0;
        const quantity = numberArg(
          input,
          'quantity',
          numberArg(input, 'qty', 0),
        );
        const unitCents =
          quantity > 0 && revenueCents > 0
            ? Math.max(1, Math.round(revenueCents / quantity))
            : Math.max(0, Math.round(revenueCents));
        const friction = spotSaleFrictionCents({
          quantity: Math.max(0, quantity),
          bidUnitCents: unitCents,
          askUnitCents: unitCents,
          revenueCents,
        });
        if (friction.totalCents <= 0 || revenueCents <= 0) return sold;
        const ledger = postLedgerEntry(
          sold.state.ledger,
          sold.state.clock,
          `Product sale friction: ${product}`,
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
        return {
          state: {
            ...sold.state,
            ledger,
            finance: {
              ...sold.state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          },
          code: 'OK',
          data: {
            ...data,
            frictionCents: friction.totalCents,
            netRevenueCents: revenueCents - friction.totalCents,
          },
        };
      },
    },
  },
  {
    order: 63,
    tool: {
      name: 'buy_futures',
      domain: 'markets',
      action: 'buy_futures',
      phase: 'M/A/E',
      description:
        'Open a futures hedge (default long; side=short locks today\u2019s price for future delivery). Posts an 8% initial margin deposit; 4% maintenance with forced Night liquidation.',
      invoke: (state, args, _context) => {
        const input = asRecord(args);
        const crop = stringArg(input, 'crop');
        const marketCrop = crop === 'corn_early' ? 'corn' : crop;
        const market = state.market ?? createMarketState();
        const entryPrice = marketPrice(market, marketCrop);
        if (!(entryPrice > 0)) {
          return {
            state,
            code: 'INVALID_HEDGE',
            data: { crop, reason: 'no futures quote available' },
          };
        }
        const quantityBu = numberArg(
          input,
          'qty',
          numberArg(input, 'quantityBu', 0),
        );
        if (!Number.isFinite(quantityBu) || quantityBu <= 0) {
          return { state, code: 'INVALID_HEDGE', data: { quantityBu } };
        }
        const sideValue = stringArg(input, 'side') || 'long';
        if (sideValue !== 'long' && sideValue !== 'short') {
          return { state, code: 'INVALID_HEDGE', data: { side: sideValue } };
        }
        const side = sideValue as 'long' | 'short';
        const notional = Math.round(quantityBu * entryPrice);
        const marginCents = Math.max(
          1,
          Math.round(notional * FUTURES_INITIAL_MARGIN_RATE),
        );
        if (state.finance.cashCents < marginCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: { requiredCents: marginCents },
          };
        }
        const deliveryDay = numberArg(input, 'deliveryDay', state.clock.day);
        if (
          !Number.isInteger(deliveryDay) ||
          deliveryDay < 1 ||
          deliveryDay > 365
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { deliveryDay },
          };
        }
        const id = `FUT-${state.clock.yearIndex}-${state.clock.day}-${String((market.positions?.length ?? 0) + 1).padStart(3, '0')}`;
        const position: FuturesPosition = {
          id,
          crop: marketCrop,
          expiryDay: deliveryDay,
          expiryYearIndex:
            deliveryDay < state.clock.day
              ? state.clock.yearIndex + 1
              : state.clock.yearIndex,
          quantityBu,
          side,
          entryPriceCents: entryPrice,
          marginCents,
        };
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Futures margin: ${id}`,
          [
            {
              accountId: 'margin',
              direction: 'debit',
              amountCents: marginCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: marginCents,
            },
          ],
        );
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            market: {
              ...market,
              positions: [...(market.positions ?? []), position],
            },
          },
          code: 'OK',
          data: { ...position, notionalCents: notional },
        };
      },
    },
  },
  {
    order: 64,
    tool: {
      name: 'close_position',
      domain: 'markets',
      action: 'close_position',
      phase: 'M/A/E',
      description:
        'Close a futures position at the current quote, settling P&L and releasing margin.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const positionId =
          stringArg(input, 'positionId') || stringArg(input, 'position');
        const market = state.market ?? createMarketState();
        const index = (market.positions ?? []).findIndex(
          (position) => position.id === positionId,
        );
        if (index < 0) {
          return { state, code: 'UNKNOWN_POSITION', data: { positionId } };
        }
        const position = (market.positions ?? [])[index];
        if (position === undefined) {
          return { state, code: 'UNKNOWN_POSITION', data: { positionId } };
        }
        const exitPrice =
          marketPrice(market, position.crop) ?? position.entryPriceCents;
        const direction = position.side === 'long' ? 1 : -1;
        const pnlCents = Math.round(
          (exitPrice - position.entryPriceCents) *
            position.quantityBu *
            direction,
        );
        const entries = futuresSettlementEntries(
          position.marginCents,
          pnlCents,
        );
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Close futures: ${position.id}`,
          entries,
        );
        void context;
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            market: {
              ...market,
              positions: (market.positions ?? []).filter(
                (_, candidate) => candidate !== index,
              ),
            },
          },
          code: 'OK',
          data: {
            positionId: position.id,
            exitPriceCents: exitPrice,
            pnlCents,
            marginReleasedCents: position.marginCents,
          },
        };
      },
    },
  },
  {
    order: 66,
    tool: {
      name: 'send_to_processing',
      domain: 'markets',
      action: 'process',
      phase: 'M/A/E',
      description:
        'Send livestock to processing. Books a carcass/cull receivable (weight-graded for fed species) collected in cash 14 days later.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const species = stringArg(input, 'species');
        const headCount = numberArg(input, 'headCount', 0);
        if (!Number.isSafeInteger(headCount) || headCount <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { headCount },
          };
        }
        const herdIndex = state.livestock.findIndex(
          (herd) => herd.speciesId === species && herd.head >= headCount,
        );
        if (herdIndex < 0) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: { species, headCount },
          };
        }
        const herd = state.livestock[herdIndex];
        if (herd === undefined) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: { species, headCount },
          };
        }
        if (herdQuarantined(herd)) {
          return {
            state,
            code: 'QUARANTINE_BLOCK',
            data: {
              species,
              herdId: herd.id,
              pathogen: herd.disease?.pathogen,
            },
          };
        }
        const eligibility = checkLivestockSaleAllowed(
          herd.id,
          herd.treatments ?? [],
          state.clock.ticks,
        );
        if (!eligibility.allowed) {
          return {
            state,
            code: 'WITHDRAWAL_BLOCKED',
            data: {
              species,
              herdId: herd.id,
              withdrawalTicksRemaining: eligibility.withdrawalTicksRemaining,
              blockingTreatmentId: eligibility.blockingTreatmentId,
            },
          };
        }
        const gate = saleGateForHerd(
          herd,
          herd.treatments ?? [],
          state.clock.ticks,
        );
        if (!gate.allowed) {
          return {
            state,
            code: gate.code,
            data: { species, herdId: herd.id, ...gate },
          };
        }
        const usageKey = `${state.clock.yearIndex}-${state.clock.day}`;
        const usedToday =
          state.extendedSystems?.processorDeliveryUsage?.[usageKey] ?? 0;
        const dailyCapacityHead = DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD;
        const slotPlan = processorDeliverySlots({
          entries: [
            {
              id: herd.id,
              speciesId: herd.speciesId,
              head: headCount,
              readyDay: state.clock.day,
              welfareScore: herdWelfare(state, herd).score,
            },
          ],
          day: state.clock.day,
          dailyCapacityHead: Math.max(0, dailyCapacityHead - usedToday),
        });
        const slot = slotPlan.accepted[0];
        if (slot === undefined || slot.slotDay !== state.clock.day) {
          return {
            state,
            code: 'NO_DELIVERY_SLOT',
            data: {
              species,
              herdId: herd.id,
              headCount,
              dailyCapacityHead,
              usedToday,
              ...slotPlan,
            },
          };
        }
        const products = context?.catalog?.products.products ?? [];
        const priceFor = (id: string): number =>
          products.find((candidate) => candidate.id === id)?.base_price
            .amount_cents ?? 0;
        const avgWeightKg =
          herd.avgWeightKg ??
          (species === 'feedlot'
            ? 500
            : species === 'swine'
              ? 100
              : species === 'broiler'
                ? 2
                : 0);
        const weightLb = avgWeightKg * 2.20462;
        let payoutPerHead: number;
        let payoutBasis: string;
        if (species === 'feedlot') {
          payoutPerHead = Math.round(
            weightLb * 0.62 * priceFor('graded-carcass'),
          );
          payoutBasis = 'graded carcass at 62% dressing per head';
        } else if (species === 'swine') {
          payoutPerHead = Math.round(weightLb * 0.74 * priceFor('pork'));
          payoutBasis = 'pork at 74% dressing per head';
        } else if (species === 'broiler') {
          payoutPerHead = Math.round(
            weightLb * 0.72 * priceFor('meat-chicken'),
          );
          payoutBasis = 'broiler meat at 72% dressing per head';
        } else if (species === 'layer') {
          payoutPerHead = priceFor('spent-hens');
          payoutBasis = 'spent hens per head';
        } else {
          payoutPerHead =
            species === 'sheep' ? 20000 : Math.max(priceFor('cull-cow'), 0);
          payoutBasis = 'cull value per head';
        }
        const payoutCents = payoutPerHead * headCount;
        const transportCondition =
          stringArgAny(input, 'transport', 'transportCondition') || 'standard';
        if (
          transportCondition !== 'standard' &&
          transportCondition !== 'careful' &&
          transportCondition !== 'poor'
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              transportCondition,
              allowed: ['standard', 'careful', 'poor'],
            },
          };
        }
        const transportMultiplier =
          transportCondition === 'careful'
            ? 1.02
            : transportCondition === 'poor'
              ? 0.9
              : 1;
        const welfare = herdWelfare(state, herd);
        const welfareMultiplier =
          welfarePremiumMultiplier(welfare.score) * transportMultiplier;
        const welfareAdjustedPayoutCents = Math.round(
          payoutCents * welfareMultiplier,
        );
        if (
          !Number.isSafeInteger(welfareAdjustedPayoutCents) ||
          welfareAdjustedPayoutCents <= 0
        ) {
          return {
            state,
            code: 'INVALID_SALE',
            data: { species, headCount, payoutCents },
          };
        }
        const livestock = [...state.livestock];
        const remainingHead = herd.head - headCount;
        if (remainingHead <= 0) {
          livestock.splice(herdIndex, 1);
        } else {
          livestock[herdIndex] = { ...herd, head: remainingHead };
        }
        const dueDay = state.clock.day + 14;
        const item = {
          id: `PROC-${state.clock.yearIndex}-${state.clock.day}-${state.scheduled.length + 1}`,
          dueDay: dueDay > 365 ? dueDay - 365 : dueDay,
          kind: 'processing',
          amountCents: welfareAdjustedPayoutCents,
          dueYearIndex:
            dueDay > 365 ? state.clock.yearIndex + 1 : state.clock.yearIndex,
          productId: species,
          quantity: headCount,
          unit: 'head',
        };
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Processor delivery: ${species} x${headCount}`,
          [
            {
              accountId: 'receivables',
              direction: 'debit',
              amountCents: welfareAdjustedPayoutCents,
            },
            {
              accountId: 'livestock_sales',
              direction: 'credit',
              amountCents: welfareAdjustedPayoutCents,
            },
          ],
        );
        return {
          state: {
            ...state,
            livestock,
            ledger,
            scheduled: [...state.scheduled, item],
            extendedSystems: {
              ...state.extendedSystems,
              processorDeliveryUsage: {
                ...(state.extendedSystems?.processorDeliveryUsage ?? {}),
                [usageKey]: usedToday + headCount,
              },
            },
          },
          code: 'OK',
          data: {
            species,
            headCount,
            scheduledId: item.id,
            usedToday,
            remainingToday: Math.max(
              0,
              dailyCapacityHead - usedToday - headCount,
            ),
            payoutCents: welfareAdjustedPayoutCents,
            basePayoutCents: payoutCents,
            payoutBasis,
            welfareScore: welfare.score,
            welfareMultiplier,
            transportCondition,
          },
        };
      },
    },
  },
  {
    order: 74,
    tool: {
      name: 'get_input_market',
      domain: 'markets',
      action: 'get_input_market',
      phase: '*',
      description: 'Return input market availability and discounts.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const available = inputAvailability(
          numberArg(input, 'stock', 0),
          numberArg(input, 'requested', 0),
          numberArg(input, 'reputation', 1),
        );
        const discount = bulkDiscountCents(
          numberArg(input, 'unitPriceCents', 0),
          numberArg(input, 'quantity', 0),
          numberArg(input, 'threshold', 0),
          numberArg(input, 'discountRate', 0),
        );
        return {
          state,
          code: 'OK',
          data: { available, discountCents: discount },
        };
      },
    },
  },
  {
    order: 74.1,
    tool: {
      name: 'get_processor_queue',
      domain: 'markets',
      action: 'get_processor_queue',
      phase: '*',
      readOnly: true,
      description:
        'Read the processor delivery queue and remaining daily slot capacity used by send_to_processing.',
      invoke: (state, args) => manageProcessorQueue(state, args),
    },
  },
];
