/** Defines direct/CSA sale, contract-appeal and market-standing tools. */
import { findCropDefinition } from '../../catalog/crops.ts';
import { errorMessage } from '../../core/errors.ts';

import { rngPhaseCoordinate, uniform } from '../../core/rng.ts';
import {
  buyerStandingBlock,
  getBuyerStanding,
  recordBuyerSale,
} from '../../engine/buyer-standing.ts';
import {
  activeCertifications,
  type CertificationDefinition,
  resolveCertificationSale,
} from '../../engine/certifications.ts';
import { recordViolation } from '../../engine/compliance.ts';
import { contractReviewBlock } from '../../engine/consultation.ts';
import { oilseedLbPerBushel } from '../../engine/crop-quality.ts';
import {
  acceptCustomJob,
  quoteCustomJob,
} from '../../engine/custom-job-market.ts';
import {
  CULL_GRADE,
  channelAcceptsGrade,
  channelPremiumPct,
  channelSaleUnit,
  clampStanding,
  directCapacityRemaining,
  directDeliveryOutcome,
  directLabourCostCents,
  directSalePriceCents,
  directSalesCounterKey,
  directStandingDelta,
  isCullChannel,
} from '../../engine/direct-channels.ts';
import { byproductSaleGate } from '../../engine/diversified-enterprises.ts';
import { effectiveGradeForLot } from '../../engine/drying.ts';
import { assertLotSaleable } from '../../engine/elevator.ts';
import { isFlowerCropId, isFlowerLot } from '../../engine/flower-contract.ts';
import { disposeFlowerLot } from '../../engine/flower-enterprise.ts';
import {
  isFlowerGrade,
  persistedFlowerSaleGrade,
} from '../../engine/flower-quality.ts';
import {
  apiarySaleBlocked,
  disposeRefusedLot,
  honeyResidueViolationActive,
  ignoredLotOutletArgs,
  lotConsumptionBlock,
  lotGradeHoldQuarantineBlock,
  type RefusedLotDisposal,
  refusedLotDisposal,
} from '../../engine/food-safety.ts';
import { fuelLotOutletGate } from '../../engine/fuel-pricing.ts';
import {
  flowerLotCoolingGate,
  flowerLotHoldingFailed,
} from '../../engine/infrastructure-assets.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { lienSaleStatusForLot } from '../../engine/lender.ts';
import {
  bushelOnlyLotBlock,
  hasOpenBuyerContract,
  lotQualityPricingInputs,
  settledLotPaymentCents,
  settledLotPriceCents,
  UNIT_MISMATCH_CODE,
  wetLotSettlementAdjustment,
} from '../../engine/market-sale-paths.ts';
import {
  appealEvidenceSatisfied,
  clearBuyerDefaultMarkers,
  restoreDefaultReputation,
} from '../../engine/marketing-contracts.ts';
import {
  createMarketState,
  IGNORED_SALE_PRICE_ARGS,
  marketCrop,
  marketPrice,
  marketPriceUnit,
  sellSpotLot,
} from '../../engine/markets.ts';
import {
  disposePerennialFruitLot,
  FRUIT_REFUSED_GRADES,
  isPerennialCropId,
} from '../../engine/perennial-blocks.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  finishedGoodPriceCentsPerKg,
  finishedGoodSaleGate,
  gradedLotPriceCentsPerKg,
  gradedLotSaleGate,
  isGradedLotId,
} from '../../engine/value-added-processing.ts';
import {
  sellLivestockProduct,
  speciesForLivestockProduct,
} from '../livestock/registry-livestock.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';
import { lotSettlementGuard } from '../settlement-guard.ts';
import { FINISHED_GOOD_PRICE_ARGS } from './markets.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';

/**
 * Shared refusal envelope for a settlement that would move pledged
 * collateral. Purpose: every newly guarded outlet in this file reports the
 * same SALE_REQUIRES_LIEN_RELEASE code and next-tool guidance instead of
 * drifting into an untyped error.
 */
function pledgedLotRefusal(
  state: FarmState,
  lien: ReturnType<typeof lienSaleStatusForLot>,
  data: Record<string, unknown>,
) {
  return {
    state,
    code: lien.code,
    data: {
      ...data,
      reason: 'lender is co-payee on pledged proceeds',
      enablingTool: lien.enablingTool,
    },
  };
}

/** Clears the residual violation count left by a reversed buyer default. */
function clearReputationViolations(state: FarmState, buyer: string): FarmState {
  const record = state.reputation?.counterparties?.[buyer];
  if (record === undefined || record.violations === 0) return state;
  return {
    ...state,
    reputation: {
      counterparties: {
        ...(state.reputation?.counterparties ?? {}),
        [buyer]: { ...record, violations: 0 },
      },
    },
  };
}

/**
 * Persisted grade for a finished good. Purpose: a finished flower good is
 * priced from the florist grade stamped on the lot at processing (or its
 * flower-quality snapshot), never from the raw input's market label; other
 * finished goods keep their lot grade. Owner: tools/registry/market-channels.ts.
 * Sync: `persistedFlowerSaleGrade` is the single flower-grade authority.
 */
function finishedGoodSaleGrade(lot: {
  readonly grade?: string | null;
  readonly productId?: string;
  readonly storageQuality?: {
    readonly handlingClass?: string | null;
    readonly flowerQuality?: { readonly grade?: string | null } | null;
  } | null;
}): string {
  const flowerGood =
    isFlowerLot(lot) ||
    isFlowerGrade(lot.grade) ||
    lot.storageQuality?.flowerQuality !== undefined;
  return flowerGood ? persistedFlowerSaleGrade(lot) : (lot.grade ?? '');
}

/**
 * State-derived grade used by direct settlement. Purpose: a caller `grade`
 * alias can never upgrade a cull bunch or launder a mycotoxin downgrade into
 * a premium florist grade. Owner: tools/registry/market-channels.ts.
 * Sync: reads persisted lot grade plus the same mycotoxin gates as sell_spot.
 */
function directSaleEffectiveGrade(
  state: FarmState,
  lot: Parameters<typeof effectiveGradeForLot>[0] & {
    readonly fusariumRejected?: boolean;
    readonly moisturePct?: number | null;
    readonly wetHoldingHours?: number;
    readonly donRiskPct?: number | null;
    readonly storageQuality?: {
      readonly handlingClass?: string | null;
      readonly flowerQuality?: { readonly grade?: string | null } | null;
    } | null;
  },
  finishedPrice?: number,
): string {
  if (finishedPrice !== undefined) return finishedGoodSaleGrade(lot);
  const isFlower =
    isFlowerLot(lot) ||
    isFlowerGrade(lot.grade) ||
    lot.storageQuality?.flowerQuality !== undefined;
  // A flower lot whose holding cooler failed has already been downgraded to
  // cull by the same authority the florist-demand settlement reads.
  if (isFlower) {
    const storageStructureId = (
      lot as { storageStructureId?: string | null }
    ).storageStructureId;
    if (
      flowerLotHoldingFailed(
        state,
        storageStructureId === undefined ? {} : { storageStructureId },
      )
    )
      return CULL_GRADE;
  }
  // One sale-grade authority: the shared gate already scores the lot's bin
  // temperature, aeration equilibrium, catalog profile and field DON. A local
  // 20 C re-derivation here ignored all of that and disagreed with every other
  // outlet on the same lot.
  const effectiveGrade = effectiveGradeForLot(lot);
  // A flower lot may carry its grade only in the persisted flower-quality
  // snapshot; use the canonical flower reader so eligibility agrees with the
  // florist-demand and cull paths instead of reading a missing lot label.
  const flowerGrade = isFlower
    ? persistedFlowerSaleGrade(lot)
    : undefined;
  return lot.fusariumRejected === true || effectiveGrade === 'sample'
    ? 'sample'
    : (flowerGrade ?? effectiveGrade);
}

// @lat: [[tool-catalog#Tool catalog#Markets and logistics]]
/**
 * Paid disposal exit for quality-refused fruit/flower lots at forced sale.
 * Purpose: refused lots cannot settle for cash here; they exit through the
 * single costed losses posting (2,500c fruit, 25c per bunch) with no minting.
 * Idempotent: a missing lot returns NO_SUCH_LOT with no second charge.
 */
function disposeRefusedLotForForcedSale(
  state: FarmState,
  lotId: string,
  requestedQuantity?: number,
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
      data: { ...disposed.data, disposal: true, outlet: 'forced_sale' },
    };
  }
  if (isFlowerLot(lot) && persistedFlowerSaleGrade(lot) === 'cull') {
    const requested =
      requestedQuantity !== undefined &&
      Number.isFinite(requestedQuantity) &&
      requestedQuantity > 0
        ? requestedQuantity
        : lot.quantity;
    const bunches = Math.max(
      1,
      Math.min(lot.quantity, Math.floor(requested)),
    );
    const disposed = disposeFlowerLot(state, lot.id, bunches);
    if (!disposed.ok) return { ok: false as const, code: disposed.code };
    return {
      ok: true as const,
      state: disposed.state,
      data: { ...disposed.data, disposal: true, outlet: 'forced_sale' },
    };
  }
  // Any other refused/condemned lot pays zero at this weaker outlet too. The
  // shared fallback supplies the once-only integer-cent charge; no caller
  // grade or price key can turn it into a premium settlement.
  const disposal: RefusedLotDisposal | null = refusedLotDisposal(
    lotGradeHoldQuarantineBlock(lot, state.clock),
  );
  if (disposal === null) return null;
  const disposed = disposeRefusedLot(state, lot.id, state.clock);
  if (!disposed.ok) return { ok: false as const, code: disposed.code };
  return {
    ok: true as const,
    state: disposed.state,
    data: { ...disposed.data, disposal: true, outlet: 'forced_sale' },
  };
}

// @lat: [[flowers#Ornamental flower enterprise#Markets and settlement]]
/** Shared market channels tool entries constant used across market channels calculations. */
export const marketChannelsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 79,
    tool: {
      name: 'appeal_contract_default',
      domain: 'markets',
      action: 'appeal_default',
      phase: 'M/A/E',
      description:
        'Appeal a blacklist after a forward-contract default. Costs a filing fee and requires an evidence argument backed by recorded default evidence; a granted appeal restores the buyer relationship, reputation and standing.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const buyer = stringArgAny(input, 'buyer', 'buyerId');
        const evidenceKeys = ['evidence', 'evidenceType', 'notes', 'reason'];
        const evidenceValue = evidenceKeys
          .map((alias) => input[alias])
          .find(
            (value) => typeof value === 'string' && value.trim().length > 0,
          );
        const evidence = typeof evidenceValue === 'string' ? evidenceValue : '';
        const prior = state.extendedSystems?.marketSalePaths;
        if (
          prior === undefined ||
          !(prior.blacklistedBuyers ?? []).includes(buyer)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { buyer, reason: 'buyer is not blacklisted' },
          };
        }
        if (!appealEvidenceSatisfied(state, evidence, { buyer })) {
          return {
            state,
            code: 'APPEAL_DENIED',
            data: {
              buyer,
              reason:
                'an appeal requires an evidence argument corroborated by recorded default evidence',
              evidenceTool: 'file_force_majeure',
            },
          };
        }
        const feeCents = 25_000;
        if (state.finance.cashCents < feeCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: feeCents,
            },
          };
        }
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const draw = uniform(
          seed,
          'events',
          state.clock.day,
          rngPhaseCoordinate(
            state.clock.yearIndex,
            state.clock.phase,
            'contract_appeal',
            buyer,
          ),
          0,
        );
        // The seeded draw is the decision authority: a symmetric threshold
        // keeps the appeal from being a guaranteed grant, and no evidence kind
        // is given a fabricated probability weight. Evidence only decides
        // whether the appeal is admissible at all.
        const granted = draw < 0.5;
        const ignoredArgs = [
          'filed',
          'inspectorSignoff',
          'weatherRecord',
        ].filter((argKey) => typeof input[argKey] === 'boolean');
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Contract-default appeal: ${buyer}`,
          [
            {
              accountId: 'marketing',
              direction: 'debit',
              amountCents: feeCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: feeCents,
            },
          ],
        );
        const standing = prior.counterpartyStanding?.[buyer] ?? 70;
        const nextStanding = clampStanding(
          granted ? standing + 10 : standing - 5,
        );
        const blacklistedBuyers = granted
          ? (prior.blacklistedBuyers ?? []).filter(
              (candidate) => candidate !== buyer,
            )
          : (prior.blacklistedBuyers ?? []);
        // Appeal mirror for the buyer-default cascade: a granted appeal also
        // clears this buyer's buyer_default markers, so the slate is clean on
        // both the seller and buyer sides.
        const contracts = state.market?.contracts ?? [];
        const applications =
          granted && (state.programsState?.applications ?? []).length > 0
            ? clearBuyerDefaultMarkers(
                state.programsState?.applications ?? [],
                contracts,
                buyer,
              )
            : (state.programsState?.applications ?? []);
        const appealed: typeof state = {
          ...state,
          ledger,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          programsState: {
            applications,
            funds: state.programsState?.funds ?? {},
          },
          extendedSystems: {
            ...state.extendedSystems,
            marketSalePaths: {
              ...prior,
              contracts: prior.contracts,
              blacklistedBuyers,
              counterpartyStanding: {
                ...(prior.counterpartyStanding ?? {}),
                [buyer]: nextStanding,
              },
            },
          },
          notices: granted
            ? [
                ...state.notices,
                {
                  id: `NOTICE-APPEAL-GRANTED-${state.clock.yearIndex}-${state.clock.day}-${buyer}`,
                  day: state.clock.day,
                  yearIndex: state.clock.yearIndex,
                  phase: state.clock.phase,
                  code: 'APPEAL_GRANTED',
                  message: `Contract-default appeal granted for ${buyer}; buyer relationship, reputation and standing restored`,
                },
              ]
            : state.notices,
        };
        return {
          state: granted
            ? clearReputationViolations(
                restoreDefaultReputation(appealed, buyer, state.clock),
                buyer,
              )
            : appealed,
          code: 'OK',
          data: {
            buyer,
            feeCents,
            granted,
            standing,
            nextStanding,
            blacklistedBuyers,
            priorReputationViolations:
              state.reputation?.counterparties?.[buyer]?.violations ?? 0,
            evidence,
            reviewDraw: draw,
            ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
          },
        };
      },
    },
  },
  {
    order: 80,
    tool: {
      name: 'get_market_standing',
      domain: 'markets',
      action: 'get_market_standing',
      phase: '*',
      description:
        'Read per-buyer contract standing, blacklist and direct-channel sales.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: {
          defaults: state.extendedSystems?.marketSalePaths?.defaults ?? 0,
          blacklistedBuyers:
            state.extendedSystems?.marketSalePaths?.blacklistedBuyers ?? [],
          counterpartyStanding:
            state.extendedSystems?.marketSalePaths?.counterpartyStanding ?? {},
          directSales:
            state.extendedSystems?.marketSalePaths?.directSales ?? {},
        },
      }),
    },
  },
  {
    order: 78,
    tool: {
      name: 'sell_direct',
      domain: 'markets',
      action: 'sell_direct',
      phase: 'M/A/E',
      description:
        'Sell to a direct/CSA or food-hub channel. Pays a standing-scaled premium over spot but has daily volume limits, packing labour and optional certification requirements; a failed delivery costs standing. Processed_* finished goods are accepted at their provisional product price; caller-supplied prices are ignored.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const channelId = stringArgAny(input, 'channel', 'buyer', 'buyerId');
        const crop = stringArgAny(input, 'crop', 'cropId');
        const saleGate = byproductSaleGate(crop);
        if (!saleGate.sellable) {
          return {
            state,
            code: 'NOT_SELLABLE',
            data: {
              crop,
              reason: saleGate.reason,
              ...(saleGate.enablingTool === undefined
                ? {}
                : { enablingTool: saleGate.enablingTool }),
            },
          };
        }
        const channelBlock = buyerStandingBlock(state, channelId);
        if (channelBlock !== null) {
          return {
            state,
            code: channelBlock.code,
            data: {
              channel: channelId,
              crop,
              enablingTool: channelBlock.enablingTool,
            },
          };
        }
        const reviewBlock = contractReviewBlock(state);
        if (reviewBlock !== null) {
          return {
            state,
            code: reviewBlock.code,
            data: {
              channel: channelId,
              crop,
              enablingTool: reviewBlock.enablingTool,
              reason: reviewBlock.reason,
            },
          };
        }
        const finishedPrice = finishedGoodPriceCentsPerKg(crop);
        const channel = context?.catalog?.markets.channels.find(
          (candidate) => candidate.id === channelId,
        );
        if (channel === undefined) {
          return {
            state,
            code: 'UNKNOWN_CHANNEL',
            data: { channel: channelId },
          };
        }
        if (
          channel.channel_type !== 'direct' &&
          channel.channel_type !== 'contract'
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              channel: channelId,
              reason: 'channel is not a direct or food-hub sale channel',
            },
          };
        }
        const livestockProduct = speciesForLivestockProduct(crop) !== null;
        if (
          !channel.crop_ids.includes('*') &&
          !channel.crop_ids.includes(crop) &&
          !(livestockProduct && channel.channel_type === 'direct') &&
          !(finishedPrice !== undefined && channel.channel_type === 'direct')
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              channel: channelId,
              crop,
              reason: 'channel does not accept this crop',
            },
          };
        }
        const definitions: readonly CertificationDefinition[] =
          context?.catalog?.certifications.certifications ?? [];
        if (channel.requires_certification !== undefined) {
          const active = activeCertifications(
            state.extendedSystems?.certifications,
            definitions,
            state.clock,
          );
          if (
            !active.some(
              ({ definition }) =>
                definition.id === channel.requires_certification,
            )
          ) {
            return {
              state,
              code: 'CERTIFICATION_REQUIRED',
              data: {
                channel: channelId,
                required: channel.requires_certification,
              },
            };
          }
        }
        const quantity = numberArg(
          input,
          'quantity',
          numberArg(input, 'qty', 0),
        );
        if (!Number.isFinite(quantity) || quantity <= 0) {
          return {
            state,
            code: 'INVALID_SALE',
            data: { quantity },
          };
        }
        const requestedLotId =
          stringArgAny(input, 'lotId', 'lot_id') || undefined;
        // Capacity and settlement share the channel's declared unit. A flower
        // crop always resolves to bunches from the flower contract even if a
        // channel forgot to declare one; otherwise the crop catalog's own sale
        // unit wins, and legacy channels keep the bu default.
        const cropSaleUnit =
          context?.catalog === undefined
            ? undefined
            : findCropDefinition(context.catalog.crops, crop)?.base_price.unit;
        const saleUnit = channelSaleUnit(channel, crop, cropSaleUnit);
        const unitDeclared =
          channel.capacity_unit !== undefined ||
          channel.unit_by_crop?.[crop] !== undefined;
        const expectedUnit =
          unitDeclared || isFlowerCropId(crop) ? saleUnit : undefined;
        const matchingLots = state.inventory.filter(
          (candidate) =>
            candidate.productId === crop &&
            candidate.quantity > 0 &&
            (expectedUnit === undefined || candidate.unit === expectedUnit) &&
            (livestockProduct ||
              finishedPrice !== undefined ||
              candidate.quantity >= quantity - 1e-9),
        );
        const requestedLot =
          requestedLotId === undefined
            ? undefined
            : (matchingLots.find(
                (candidate) => candidate.id === requestedLotId,
              ) ??
              state.inventory.find(
                (candidate) => candidate.id === requestedLotId,
              ));
        if (requestedLotId !== undefined && requestedLot === undefined) {
          return {
            state,
            code: 'NO_SUCH_LOT',
            data: { channel: channelId, crop, lotId: requestedLotId, quantity },
          };
        }
        // A named lot in the wrong unit is rejected before any price, grade or
        // capacity counter can be applied to it.
        if (
          requestedLot !== undefined &&
          expectedUnit !== undefined &&
          requestedLot.unit !== expectedUnit
        ) {
          return {
            state,
            code: UNIT_MISMATCH_CODE,
            data: {
              channel: channelId,
              crop,
              lotId: requestedLot.id,
              expectedUnit,
              actualUnit: requestedLot.unit,
            },
          };
        }
        // An ornamental bunch cannot enter an oilseed/food channel by naming
        // its lot id under a compatible-looking crop label.
        if (
          requestedLot !== undefined &&
          isFlowerLot(requestedLot) &&
          !isFlowerCropId(crop)
        ) {
          return {
            state,
            code: UNIT_MISMATCH_CODE,
            data: {
              channel: channelId,
              crop,
              lotId: requestedLot.id,
              expectedUnit: expectedUnit ?? saleUnit,
              actualUnit: requestedLot.unit,
              reason: 'ornamental bunches cannot enter a non-flower channel',
            },
          };
        }
        const gradeOf = (candidate: (typeof matchingLots)[number]): string =>
          directSaleEffectiveGrade(state, candidate, finishedPrice);
        const gradeAccepted = (
          candidate: (typeof matchingLots)[number],
        ): boolean => {
          const grade = gradeOf(candidate);
          if (grade === CULL_GRADE && !isCullChannel(channel)) return false;
          if (
            bushelOnlyLotBlock(candidate) !== null &&
            (expectedUnit === undefined || expectedUnit === 'bu')
          ) {
            return false;
          }
          return channelAcceptsGrade(channel, grade);
        };
        const eligibleLots = matchingLots.filter(gradeAccepted);
        const lot = requestedLot ?? eligibleLots[0];
        if (lot?.productId === 'diesel') {
          const fuelGate = fuelLotOutletGate(lot, 'sale', input);
          if (!fuelGate.allowed) {
            return {
              state,
              code: fuelGate.code ?? 'FUEL_CONTAMINATED',
              data: {
                channel: channelId,
                crop,
                lotId: lot.id,
                detail: fuelGate.detail,
                enablingTool:
                  fuelGate.disposal?.enablingTool ?? 'get_inventory',
                payableCents: 0,
                disposalCostCents: fuelGate.disposal?.disposalCostCents ?? 0,
                ignoredArgs: fuelGate.ignoredArgs,
              },
            };
          }
        }
        if (lot === undefined) {
          const refusedCandidate = matchingLots.find(
            (candidate) =>
              (isPerennialCropId(candidate.productId) &&
                FRUIT_REFUSED_GRADES.includes(candidate.grade ?? '')) ||
              (isFlowerLot(candidate) && gradeOf(candidate) === CULL_GRADE),
          );
          if (refusedCandidate !== undefined) {
            // The forced-sale disposal permanently removes the lot, so a
            // pledged lot is refused here exactly like a cash sale.
            const lien = lienSaleStatusForLot(state, refusedCandidate.id);
            if (lien.saleBlocked) {
              return pledgedLotRefusal(state, lien, {
                channel: channelId,
                crop,
                lotId: refusedCandidate.id,
              });
            }
            const refusedDisposal = disposeRefusedLotForForcedSale(
              state,
              refusedCandidate.id,
              quantity,
            );
            if (refusedDisposal !== null) {
              const flowerRefusal = isFlowerLot(refusedCandidate);
              return refusedDisposal.ok
                ? {
                    state: refusedDisposal.state,
                    code: flowerRefusal ? 'UNACCEPTED_GRADE' : 'OK',
                    data: refusedDisposal.data,
                  }
                : {
                    state,
                    code: refusedDisposal.code,
                    data: { lotId: refusedCandidate.id },
                  };
            }
          }
          const available = state.inventory
            .filter((candidate) => candidate.productId === crop)
            .reduce((total, candidate) => total + candidate.quantity, 0);
          return matchingLots.length > 0
            ? {
                state,
                code: 'UNACCEPTED_GRADE',
                data: {
                  channel: channelId,
                  crop,
                  quantity,
                  available,
                  accepted: channel.accepted_grades ?? [],
                  cullOutlet: isCullChannel(channel),
                },
              }
            : {
                state,
                code: 'INSUFFICIENT_INVENTORY',
                data: { crop, quantity, available },
              };
        }
        if (!gradeAccepted(lot)) {
          // Disposal below removes the lot and posts its cost, so the lien
          // lock applies before the outlet decides it is unsaleable.
          const lien = lienSaleStatusForLot(state, lot.id);
          if (lien.saleBlocked) {
            return pledgedLotRefusal(state, lien, {
              channel: channelId,
              crop,
              lotId: lot.id,
            });
          }
          const refusedDisposal = disposeRefusedLotForForcedSale(
            state,
            lot.id,
            quantity,
          );
          if (refusedDisposal !== null) {
            const flowerRefusal = isFlowerLot(lot);
            return refusedDisposal.ok
              ? {
                  state: refusedDisposal.state,
                  code: flowerRefusal ? 'UNACCEPTED_GRADE' : 'OK',
                  data: refusedDisposal.data,
                }
              : { state, code: refusedDisposal.code, data: { lotId: lot.id } };
          }
          return {
            state,
            code: 'UNACCEPTED_GRADE',
            data: {
              channel: channelId,
              crop,
              lotId: lot.id,
              grade: gradeOf(lot),
              accepted: channel.accepted_grades ?? [],
              cullOutlet: isCullChannel(channel),
            },
          };
        }
        // Cooling gates only lots that can actually sell: a refused lot was
        // already disposed above, and disposal must not need a cooler.
        if (isFlowerLot(lot)) {
          const cooling = flowerLotCoolingGate(state, lot);
          if (!cooling.ok) {
            return {
              state,
              code: cooling.code,
              data: {
                channel: channelId,
                crop,
                lotId: lot.id,
                reason: cooling.data.reason,
                enablingTool: cooling.data.enablingTool,
              },
            };
          }
        }
        // Lien lock: collateral is pledged by lot id, so the resolved sale lot
        // (not the descriptive product id) is the only correct guard key. A
        // pledged finished/graded lot can no longer slip through this outlet.
        const lien = lienSaleStatusForLot(state, lot.id);
        if (lien.saleBlocked) {
          return pledgedLotRefusal(state, lien, {
            channel: channelId,
            crop,
            lotId: lot.id,
          });
        }
        const moistureSaleGate = assertLotSaleable(
          lot,
          context?.catalog?.grainHandling,
        );
        // The shared elevator gate also flags ornamental lots. A bunch buyer
        // is the intended outlet for those, so only a bushel-denominated
        // channel treats that flag as a rejection; moisture gates still bind.
        const ornamentalGate =
          moistureSaleGate !== null &&
          'code' in moistureSaleGate &&
          typeof moistureSaleGate.code === 'string';
        if (
          moistureSaleGate !== null &&
          !(ornamentalGate && expectedUnit === 'bunch')
        ) {
          const blockCode = ornamentalGate ? moistureSaleGate.code : undefined;
          return {
            state,
            code: blockCode ?? 'ELEVATOR_REJECTED',
            data: { lotId: lot.id, crop, ...moistureSaleGate },
          };
        }
        // Graded lots are priced from their engine-controlled booked value
        // (the packhouse premium stamp) and gated here rather than skipped as
        // a non-`processed_*` lot. Caller price marks never reach this path.
        const graded = isGradedLotId(lot.id);
        const gradedRegisterPrice = gradedLotPriceCentsPerKg(lot);
        if (graded) {
          const gradedBlock = gradedLotSaleGate(state, lot, state.clock);
          if (gradedBlock !== null) {
            return {
              state,
              code: gradedBlock,
              data: {
                channel: channelId,
                crop,
                lotId: lot.id,
                reason: `graded-lot sale blocked: ${gradedBlock.toLowerCase().replaceAll('_', ' ')}`,
                ...(gradedBlock === 'WITHDRAWAL_ACTIVE'
                  ? { enablingTool: 'get_food_safety_status' }
                  : { enablingTool: 'process_harvest_lot' }),
              },
            };
          }
        }
        // Outlet parity with sell_spot/settle_elevator: a hot or long-held
        // grain lot is downgraded to sample here too, and a persisted DON
        // rejection cannot keep a premium grade through a direct channel.
        // The same state-derived grade already gated lot eligibility above.
        const directEffectiveGrade = gradeOf(lot);
        if (finishedPrice !== undefined) {
          const block = finishedGoodSaleGate(state, lot, state.clock);
          if (block !== null) {
            return {
              state,
              code: block,
              data: {
                crop,
                lotId: lot.id,
                reason: `finished-good sale blocked: ${block.toLowerCase().replaceAll('_', ' ')}`,
                enablingTool:
                  block === 'EXPIRED_PRODUCT'
                    ? 'get_food_safety_status'
                    : 'process_value_added_batch',
                settlementCents: 0,
              },
            };
          }
        }
        if (finishedPrice === undefined && !livestockProduct && !graded) {
          const holdBlock = lotConsumptionBlock(lot, state.clock, {
            ...(typeof context?.seed === 'string'
              ? { seed: context.seed }
              : {}),
            requireTraceability: false,
          });
          if (holdBlock !== null) {
            const disposal = refusedLotDisposal(
              holdBlock,
              ignoredLotOutletArgs(input),
            );
            return {
              state,
              code: holdBlock.code,
              data: {
                channel: channelId,
                crop,
                lotId: lot.id,
                enablingTool: holdBlock.enablingTool,
                payableCents: 0,
                disposalCostCents: disposal?.disposalCostCents ?? 0,
                ignoredArgs: disposal?.ignoredArgs ?? [],
              },
            };
          }
        }
        // Secondary-outlet parity with the spot/elevator paths: quarantine,
        // lien and the finished-good hold are resolved above; the shared guard
        // closes the graded-lot (any id form) and byproduct non-sale gaps.
        const settlementBlock = lotSettlementGuard({
          state,
          lots: [lot],
          foodSafety: false,
          lien: false,
          consent: false,
        });
        if (settlementBlock !== null) {
          return {
            state,
            code: settlementBlock.code,
            data: {
              channel: channelId,
              crop,
              lotId: lot.id,
              ...settlementBlock,
            },
          };
        }
        // Caller price and grade labels are echoed as ignored; the settlement
        // price and the accepted-grade gate above come only from state/catalog.
        const ignoredInputArgs = new Set([
          ...FINISHED_GOOD_PRICE_ARGS,
          ...IGNORED_SALE_PRICE_ARGS,
          'grade',
          'gradeId',
        ]);
        const ignoredArgs = Object.keys(input).filter((key) =>
          ignoredInputArgs.has(key),
        );
        const priorSales = state.extendedSystems?.marketSalePaths;
        const sameDay =
          priorSales?.directSalesDay === state.clock.day &&
          priorSales?.directSalesYearIndex === state.clock.yearIndex;
        const directSales = sameDay ? (priorSales?.directSales ?? {}) : {};
        // Day-scoped counter: the published channel:crop:unit key alone can be
        // exhausted by a prior day's sales when readouts keep stale counters.
        const key = `${directSalesCounterKey(channelId, crop, saleUnit)}:${state.clock.yearIndex}:${state.clock.day}`;
        const soldToday = directSales[key] ?? 0;
        // The published daily cap is per channel, not per crop: aggregate the
        // channel's day-scoped counters across every crop/unit bucket.
        const channelPrefix = `${channelId}:`;
        const channelSoldToday = Object.entries(directSales)
          .filter(([entryKey]) => entryKey.startsWith(channelPrefix))
          .reduce(
            (total, [, value]) =>
              total + (typeof value === 'number' ? value : 0),
            0,
          );
        const deliveryOutcome = directDeliveryOutcome(
          state,
          channelId,
          quantity,
        );
        // Capacity and labour constants are per channel sale unit; a legacy
        // channel may accept a lot carried in another unit, so convert once
        // on the shared lb/bu authority and publish what was applied.
        const channelQuantity = (() => {
          const lotUnit = lot?.unit;
          if (lotUnit === undefined || lotUnit === saleUnit) return quantity;
          const lbPerBu = oilseedLbPerBushel(crop);
          if (!(typeof lbPerBu === 'number' && lbPerBu > 0)) return quantity;
          if (saleUnit === 'bu' && lotUnit === 'lb') return quantity / lbPerBu;
          if (saleUnit === 'bu' && lotUnit === 'kg') {
            return (quantity * 2.2046226218487757) / lbPerBu;
          }
          if (saleUnit === 'lb' && lotUnit === 'bu') return quantity * lbPerBu;
          return quantity;
        })();
        const capacity = channel.daily_capacity_units;
        if (
          capacity !== undefined &&
          directCapacityRemaining(capacity, channelSoldToday) <
            channelQuantity - 1e-9
        ) {
          return {
            state,
            code: 'CAPACITY_EXCEEDED',
            data: {
              channel: channelId,
              crop,
              requested: quantity,
              remaining: directCapacityRemaining(
                capacity,
                channelSoldToday,
              ),
              reason:
                'channel daily capacity is filled for this channel and day',
              enablingTool: 'end_day',
            },
          };
        }
        const buyerStanding = getBuyerStanding(state, channelId);
        const standing = buyerStanding.score;
        if (livestockProduct) {
          if (apiarySaleBlocked(state, crop)) {
            const residueViolation = honeyResidueViolationActive(state);
            return {
              state,
              code: residueViolation
                ? 'HONEY_RESIDUE_VIOLATION'
                : 'HONEY_WITHDRAWAL_ACTIVE',
              data: {
                channel: channelId,
                crop,
                enablingTool: residueViolation
                  ? 'clear_honey_residue'
                  : 'manage_bees action=harvest after withdrawal clears',
              },
            };
          }
          const labourMinutes = channel.labour_minutes_per_unit ?? 0;
          const labourCents = directLabourCostCents(
            labourMinutes,
            channelQuantity,
          );
          if (labourCents > state.finance.cashCents) {
            return {
              state,
              code: 'INSUFFICIENT_FUNDS',
              data: {
                enablingTool: 'borrow_operating_line',
                requiredCents: labourCents,
                labourCents,
              },
            };
          }
          // sellLivestockProduct draws from every matching product lot, not
          // only the resolved `lot` guarded above, so each lot it can consume
          // is lien-checked before any cash or inventory moves.
          const productDefinition = context?.catalog?.products.products.find(
            (candidate) => candidate.id === crop,
          );
          const inventoryUnit =
            crop === 'eggs' && productDefinition?.base_price.unit === 'dozen'
              ? 'egg'
              : productDefinition?.base_price.unit;
          const settlementLots = state.inventory.filter(
            (candidate) =>
              candidate.productId === crop &&
              candidate.quantity > 0 &&
              (inventoryUnit === undefined || candidate.unit === inventoryUnit),
          );
          for (const settlementLot of settlementLots) {
            const lien = lienSaleStatusForLot(state, settlementLot.id);
            if (lien.saleBlocked) {
              return pledgedLotRefusal(state, lien, {
                channel: channelId,
                crop,
                lotId: settlementLot.id,
              });
            }
          }
          // Reuse the ordinary livestock-product path so quarantine, residue
          // testing, certification and welfare pricing stay identical.
          const sold = sellLivestockProduct(
            state,
            { ...input, product: crop, qty: quantity },
            context,
          );
          if (sold.code !== 'OK') return sold;
          const soldData = sold.data as Record<string, unknown>;
          const baseRevenue =
            typeof soldData['revenueCents'] === 'number'
              ? soldData['revenueCents']
              : 0;
          const premiumPct = channelPremiumPct(channel.price_premium_pct);
          const channelRevenue = Math.round(
            baseRevenue * (1 + premiumPct / 100),
          );
          const adjustment = channelRevenue - baseRevenue;
          let working = sold.state;
          if (adjustment > 0) {
            const ledger = postLedgerEntry(
              working.ledger,
              working.clock,
              `Direct-channel premium: ${channel.name}`,
              [
                {
                  accountId: 'cash',
                  direction: 'debit',
                  amountCents: adjustment,
                },
                {
                  accountId: 'livestock_sales',
                  direction: 'credit',
                  amountCents: adjustment,
                },
              ],
            );
            working = {
              ...working,
              ledger,
              finance: {
                ...working.finance,
                cashCents: accountBalanceCents(ledger, 'cash'),
              },
            };
          }
          if (labourCents > 0) {
            const ledger = postLedgerEntry(
              working.ledger,
              working.clock,
              `Direct-market labour: ${channel.name}`,
              [
                {
                  accountId: 'labor',
                  direction: 'debit',
                  amountCents: labourCents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: labourCents,
                },
              ],
            );
            working = {
              ...working,
              ledger,
              finance: {
                ...working.finance,
                cashCents: accountBalanceCents(ledger, 'cash'),
              },
            };
          }
          const nextStanding = clampStanding(
            standing +
              directStandingDelta(
                deliveryOutcome.fulfilled,
                deliveryOutcome.deliveredOnTime,
              ),
          );
          working = {
            ...working,
            extendedSystems: {
              ...working.extendedSystems,
              marketSalePaths: {
                contracts:
                  working.extendedSystems?.marketSalePaths?.contracts ?? 0,
                ...working.extendedSystems?.marketSalePaths,
                directSales: {
                  ...directSales,
                  [key]: soldToday + quantity,
                },
                directSalesDay: working.clock.day,
                directSalesYearIndex: working.clock.yearIndex,
                counterpartyStanding: {
                  ...(working.extendedSystems?.marketSalePaths
                    ?.counterpartyStanding ?? {}),
                  [channelId]: nextStanding,
                },
              },
            },
          };
          working = recordBuyerSale(
            working,
            channelId,
            Math.max(0, channelRevenue - labourCents),
          );
          return {
            state: working,
            code: 'OK',
            data: {
              ...soldData,
              channel: channelId,
              crop,
              quantity,
              standing,
              nextStanding,
              labourCents,
              channelPremiumPct: premiumPct,
              grossChannelRevenueCents: channelRevenue,
              revenueCents: channelRevenue - labourCents,
              saleUnit,
              ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
              remainingCapacity:
                capacity === undefined
                  ? null
                  : directCapacityRemaining(
                      capacity,
                      channelSoldToday + quantity,
                    ),
            },
          };
        }
        const market = state.market ?? createMarketState();
        const quoteUnit = marketPriceUnit(crop, market.priceProfiles);
        const rawBasePrice =
          finishedPrice ??
          (marketPrice(market, marketCrop(crop)) ||
            context?.catalog?.crops.crops.find(
              (candidate) => candidate.id === crop,
            )?.base_price?.amount_cents ||
            0);
        // An oil manufacturer buys pounds while the engine quotes oilseed per
        // bushel. Convert on the catalog test-weight basis; the lot itself
        // stays lb, and bunches were already rejected by the unit gate.
        const oilseedLbPerBu =
          finishedPrice === undefined &&
          expectedUnit === 'lb' &&
          quoteUnit === 'bu'
            ? oilseedLbPerBushel(crop)
            : undefined;
        const basePrice =
          oilseedLbPerBu !== undefined && oilseedLbPerBu > 0
            ? Math.max(1, Math.round(rawBasePrice / oilseedLbPerBu))
            : rawBasePrice;
        if (!(basePrice > 0)) {
          return {
            state,
            code: 'INVALID_SALE',
            data: { crop, reason: 'no reference price available' },
          };
        }
        const preAuditState = state;
        const certificationOutcome = resolveCertificationSale({
          state,
          definitions,
          cropId: crop,
          seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
          clock: state.clock,
          saleUnits: quantity,
          ...(channel.requires_certification === undefined
            ? {}
            : { outletCertification: channel.requires_certification }),
          recordViolation,
        });
        let working = certificationOutcome.state;
        const channelPrice = directSalePriceCents(
          basePrice,
          channelPremiumPct(channel.price_premium_pct),
          standing,
        );
        // A finished flower good prices from its persisted florist grade. The booked lot
        // value (input plus labour) is below the register quote, so a payable cap would
        // swallow the grade haircut; it stays accounting-only, the shared settlement authority prices the grade-adjusted quote, and a caller `grade` label never enters.
        const finishedFlowerGrade =
          finishedPrice !== undefined && isFlowerGrade(directEffectiveGrade)
            ? directEffectiveGrade
            : undefined;
        const settledPricing = settledLotPriceCents({
          quantity: lot.quantity,
          ...(finishedFlowerGrade === undefined
            ? { valueCents: lot.valueCents }
            : {}),
          ...(finishedPrice === undefined || finishedFlowerGrade !== undefined
            ? { grade: directEffectiveGrade }
            : {}),
          ...lotQualityPricingInputs(
            lot,
            hasOpenBuyerContract(state.market?.contracts, lot.productId),
          ),
          // A graded post-harvest lot carries an engine-owned register price
          // that includes the packhouse premium: its book value is a cost
          // basis, and the outlet must not cap it at the raw market quote or
          // the premium could only ever be banked by holding to terminal NAV.
          marketPriceCentsPerUnit:
            graded && gradedRegisterPrice !== undefined
              ? Math.max(channelPrice, gradedRegisterPrice)
              : channelPrice,
          // A graded lot's register price and a channel's declared premium
          // are both engine-derived: the book is a cost basis there, not a
          // ceiling on the advertised premium.
          ...(graded || (channel.price_premium_pct ?? 0) > 0
            ? { bookValueIsCostBasisOnly: true }
            : {}),
          // `channelPrice` already embeds the channel premium scaled by this
          // same standing score; passing it again would compound the two
          // standing curves. Delivery-window misses are separate and still
          // apply once here.
          deliveryMissPenaltyCents: buyerStanding.deliveryMissPenaltyCents,
        });
        if (settledPricing.refusal !== undefined) {
          return {
            state: preAuditState,
            code: settledPricing.refusal.code,
            data: {
              channel: channelId,
              crop,
              lotId: lot.id,
              reason: settledPricing.refusal.reason,
              payableCents: 0,
              settlementCents: 0,
              ...(settledPricing.refusal.enablingTool === undefined
                ? {}
                : { enablingTool: settledPricing.refusal.enablingTool }),
              ...(settledPricing.disposal === undefined
                ? {}
                : { disposal: settledPricing.disposal }),
              ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
            },
          };
        }
        const settledPrice = settledPricing.priceCentsPerUnit;
        const price = Math.round(
          settledPrice * (1 + certificationOutcome.premiumPct / 100),
        );
        const labourMinutes = channel.labour_minutes_per_unit ?? 0;
        // The published labour rate is per standard handling unit (a bushel
        // equivalent). A pounds/cwt channel unit must be normalised or a
        // 500 lb pumpkin sale would bill 500 units of packing effort.
        const lbPerStandardUnit = oilseedLbPerBushel(crop) ?? 56;
        const labourQuantity =
          saleUnit === 'lb'
            ? channelQuantity / lbPerStandardUnit
            : saleUnit === 'cwt'
              ? (channelQuantity * 100) / lbPerStandardUnit
              : saleUnit === 'kg'
                ? (channelQuantity * 2.2046226218487757) / lbPerStandardUnit
                : channelQuantity;
        const labourCents = directLabourCostCents(
          labourMinutes,
          labourQuantity,
        );
        const directPriceScale = settledPrice > 0 ? price / settledPrice : 1;
        const totalProceedsOverrideCents = Math.max(
          1,
          Math.round(
            settledLotPaymentCents(settledPricing, quantity, lot.quantity) *
              directPriceScale,
          ),
        );
        if (labourCents > working.finance.cashCents) {
          return {
            state: preAuditState,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: labourCents,
              labourCents,
            },
          };
        }
        try {
          const sale = sellSpotLot(
            working,
            lot.id,
            crop,
            quantity,
            price,
            working.clock,
            0,
            quantity,
            `Direct sale ${channel.name}: ${crop}`,
            'cash',
            true,
            // The price is engine-derived from the canonical lot reader plus
            // the channel premium and certification stages, never a caller
            // mark, so the anti-mint clamp must not re-derive a second base.
            true,
            // A finished good has no exchange quote; the engine-owned
            // settlement price above is its authoritative reference.
            finishedPrice === undefined ? undefined : price,
            totalProceedsOverrideCents,
          );
          working = sale.state;
          if (labourCents > 0) {
            const ledger = postLedgerEntry(
              working.ledger,
              working.clock,
              `Direct-market labour: ${channel.name}`,
              [
                {
                  accountId: 'labor',
                  direction: 'debit',
                  amountCents: labourCents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: labourCents,
                },
              ],
            );
            working = {
              ...working,
              ledger,
              finance: {
                ...working.finance,
                cashCents: accountBalanceCents(ledger, 'cash'),
              },
            };
          }
          const nextStanding = clampStanding(
            standing +
              directStandingDelta(
                deliveryOutcome.fulfilled,
                deliveryOutcome.deliveredOnTime,
              ),
          );
          working = {
            ...working,
            extendedSystems: {
              ...working.extendedSystems,
              marketSalePaths: {
                contracts:
                  working.extendedSystems?.marketSalePaths?.contracts ?? 0,
                ...working.extendedSystems?.marketSalePaths,
                directSales: {
                  ...directSales,
                  [key]: soldToday + quantity,
                },
                directSalesDay: working.clock.day,
                directSalesYearIndex: working.clock.yearIndex,
                counterpartyStanding: {
                  ...(working.extendedSystems?.marketSalePaths
                    ?.counterpartyStanding ?? {}),
                  [channelId]: nextStanding,
                },
              },
            },
          };
          working = recordBuyerSale(working, channelId, sale.revenueCents);
          return {
            state: working,
            code: 'OK',
            data: {
              channel: channelId,
              crop,
              lotId: lot.id,
              quantity,
              channelQuantity,
              channelUnit: saleUnit,
              priceCentsPerUnit: price,
              basePriceCentsPerUnit: basePrice,
              ...(gradedRegisterPrice === undefined
                ? {}
                : { gradedRegisterPriceCentsPerKg: gradedRegisterPrice }),
              standing,
              nextStanding,
              labourCents,
              certificationPremiumPct: certificationOutcome.premiumPct,
              certificationFraudCaught: certificationOutcome.fraudCaught,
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
              revenueCents: sale.revenueCents,
              saleUnit,
              counterKey: key,
              grade: directEffectiveGrade,
              // No drier on the direct channel: the shared wet-lot authority
              // reports a flag/zero result rather than inventing a fee.
              dryingService: wetLotSettlementAdjustment({
                quantity,
                moisturePct: lot.moisturePct,
                hasDryingService: false,
              }).dryingService,
              dryingFeeCents: 0,
              ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
              remainingCapacity:
                capacity === undefined
                  ? null
                  : directCapacityRemaining(
                      capacity,
                      channelSoldToday + quantity,
                    ),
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
  {
    order: 78.5,
    tool: {
      name: 'quote_custom_job',
      domain: 'markets',
      action: 'quote_custom_job',
      phase: 'M/A/E',
      description:
        'Quote neighbour-authored custom-work offers with their published rate, units, deadline and licence terms. Pass offerId for one quote or omit it to list every published offer; quoting never settles a job.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const offerId = stringArgAny(input, 'offerId', 'offer_id', 'id');
        return { state, ...quoteCustomJob(state, offerId) };
      },
    },
  },
  {
    order: 78.6,
    tool: {
      name: 'accept_custom_job',
      domain: 'markets',
      action: 'accept_custom_job',
      phase: 'M/A/E',
      description:
        'Accept one published neighbour custom-work offer and settle it only after the promised field work is recorded as a work order. Owner hours are derived unconditionally, and phase/season caps are cumulative and shared with record_ancillary_income; accepting the same offer twice does not pay twice. Posted offers name the completed workOrderId that backs them.',
      inputSchema: schemaWithExtraArgs('accept_custom_job', 'markets', {
        workOrderId: { type: 'string' },
        work_order_id: { type: 'string' },
        hours: { type: 'number' },
        completed: { type: 'boolean' },
        daysLate: { type: 'number' },
      }),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const offerId = stringArgAny(input, 'offerId', 'offer_id', 'id');
        const workOrderId = stringArgAny(input, 'workOrderId', 'work_order_id');
        return acceptCustomJob(state, offerId, {
          ...(typeof input['hours'] === 'number'
            ? { offFarmHours: input['hours'] }
            : {}),
          ...(typeof input['completed'] === 'boolean'
            ? { completed: input['completed'] }
            : {}),
          ...(typeof input['daysLate'] === 'number'
            ? { daysLate: input['daysLate'] }
            : {}),
          ...(typeof context?.seed === 'string' ? { seed: context.seed } : {}),
          ...(context?.catalog === undefined
            ? {}
            : {
                crops: context.catalog.crops,
                grainHandling: context.catalog.grainHandling,
              }),
          ...(workOrderId.length > 0 ? { workOrderId } : {}),
        });
      },
    },
  },
];
