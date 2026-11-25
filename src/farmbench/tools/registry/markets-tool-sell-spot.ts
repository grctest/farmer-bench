import { errorMessage } from '../../core/errors.ts';
import {
  type CertificationDefinition,
  resolveCertificationSale,
} from '../../engine/certifications.ts';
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
import { lotBinTemperatureC } from '../../engine/food-safety.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { lienSaleGuard } from '../../engine/lender.ts';
import { settledLotPriceCents } from '../../engine/market-sale-paths.ts';
import {
  counterpartySalePriceCents,
  deliveryEnforcementEnabled,
} from '../../engine/market-system.ts';
import {
  IGNORED_SALE_PRICE_ARGS,
  sellSpot,
  sellSpotLot,
} from '../../engine/markets.ts';
import { COUNTERPARTY, recordSaleReputation } from '../../engine/reputation.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { spotSaleFrictionCents } from '../../engine/transaction-friction.ts';
import type { OrderedToolDefinition } from '../registry-types.ts';
import {
  asRecord,
  numberArg,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';
import {
  bookedDeliveryBu,
  rankHaulDestinations,
  scheduleHaulBooking,
} from './logistics.ts';

/**
 * True when the run carries an explicit physical-delivery opt-in. This mirrors
 * the engine's run-level seam WITHOUT the `configId === 'standard'` hard-code,
 * so a plain standard run (no elevator, no delivery flag, no haul work order)
 * can be recognized as having no haul infrastructure.
 *
 * The engine change needed: `deliveryEnforcementEnabled` in
 * engine/market-system.ts must honour an explicit `false` override before (or
 * instead of) returning `true` for `configId === 'standard'`, and read the run
 * flag from `state.runConfig` / `state.configId` rather than forcing every
 * standard run into enforcement. Until then this tool applies the opt-out
 * locally so a no-haul run is not blocked.
 */
function hasDeliveryOptIn(state: FarmState): boolean {
  if (state.elevator !== undefined) return true;
  if (state.configId.toLowerCase().includes('delivery')) return true;
  const root = state as unknown as Record<string, unknown>;
  if (root['deliveryEnforcement'] === true) return true;
  const rootLogistics = root['logistics'];
  if (
    rootLogistics !== null &&
    typeof rootLogistics === 'object' &&
    (rootLogistics as Record<string, unknown>)['enforceDelivery'] === true
  ) {
    return true;
  }
  const extended = state.extendedSystems as unknown as
    | Record<string, unknown>
    | undefined;
  if (extended === undefined) return false;
  const extendedLogistics = extended['logistics'];
  if (
    extendedLogistics !== null &&
    typeof extendedLogistics === 'object' &&
    (extendedLogistics as Record<string, unknown>)['enforceDelivery'] === true
  ) {
    return true;
  }
  const marketSalePaths = extended['marketSalePaths'];
  return (
    marketSalePaths !== null &&
    typeof marketSalePaths === 'object' &&
    (marketSalePaths as Record<string, unknown>)['deliveryEnforcement'] === true
  );
}

/** Caller price marks that spot settlement never honours. */
function attemptedSpotPriceArgs(
  input: Record<string, unknown>,
): readonly string[] {
  return IGNORED_SALE_PRICE_ARGS.filter((key) => input[key] !== undefined);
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
        const explicitOverride =
          typeof input['enforceDelivery'] === 'boolean'
            ? input['enforceDelivery']
            : undefined;
        const noHaulInfrastructure =
          explicitOverride !== true && !hasDeliveryOptIn(state);
        // Explicitly opt a no-haul run out at this seam. The engine must still
        // learn to honour an explicit false (see hasDeliveryOptIn note), so the
        // tool also applies the opt-out locally to keep spot sales reachable.
        const enforcementOverride =
          explicitOverride ?? (noHaulInfrastructure ? false : undefined);
        const engineEnforced = deliveryEnforcementEnabled(
          state,
          enforcementOverride,
        );
        const enforceDelivery = noHaulInfrastructure ? false : engineEnforced;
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
          // grain is discounted; dry No. 1 lots are unaffected. Storage
          // temperature comes from the lot's bin/grain seam and only falls
          // back to the neutral provisional value when none was recorded.
          const mycotoxinRisk = mycotoxinRiskIndex(
            typeof lot?.moisturePct === 'number' ? lot.moisturePct : 14,
            lot === undefined
              ? 20
              : lotBinTemperatureC(lot as Parameters<typeof lotBinTemperatureC>[0]),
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
];
