/** Defines direct/CSA sale, contract-appeal and market-standing tools. */
import { findCropDefinition } from '../../catalog/crops.ts';
import { errorMessage } from '../../core/errors.ts';

import {
  BUYER_TRUST_REBUILD_FEE_CENTS,
  BUYER_TRUST_REBUILD_TARGET_SCORE,
  buyerStandingBlock,
  getBuyerStanding,
  recordBuyerSale,
  standingKeyForBuyer,
} from '../../engine/buyer-standing.ts';
import {
  activeCertifications,
  resolveCertificationSale,
} from '../../engine/certifications.ts';
import { recordViolation } from '../../engine/compliance.ts';
import { contractReviewBlock } from '../../engine/consultation.ts';
import {
  grainWeightLbPerBushel,
  isGrainWeightLot,
} from '../../engine/crop-quality.ts';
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
  consumeDeliveryBookings,
  directCapacityRemaining,
  directLabourCostCents,
  directPremiumPct,
  directSaleDeliveryOutcome,
  directSalePriceCents,
  directSalesCounterKey,
  directStandingDelta,
  isCullChannel,
} from '../../engine/direct-channels.ts';
import { byproductSaleGate } from '../../engine/diversified-enterprises.ts';
import {
  type effectiveGradeForLot,
  settlementGradeForLot,
} from '../../engine/drying.ts';
import { assertLotSaleable } from '../../engine/elevator.ts';
import {
  FLOWER_NET_WEIGHT_LB_PER_BUNCH,
  FLOWER_SALE_UNIT,
  type FlowerCropId,
  isFlowerCropId,
  isFlowerLot,
} from '../../engine/flower-contract.ts';
import {
  disposeFlowerLot,
  type FlowerDemandHeadroom,
  flowerDemandHeadroom,
} from '../../engine/flower-enterprise.ts';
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
  withSaleRefusalPersisted,
} from '../../engine/market-sale-paths.ts';
import { deliveryEnforcementEnabled } from '../../engine/market-system.ts';
import {
  appealEvidenceReady,
  appealEvidenceSatisfied,
  buyerDefaultContractIds,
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
  isPerennialCropId,
  isRefusedFruitGrade,
} from '../../engine/perennial-blocks.ts';
import { adjustReputation } from '../../engine/reputation.ts';
import { lotSprayResidueRefusal } from '../../engine/sprayer-hygiene.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  finishedGoodPriceCentsPerKg,
  finishedGoodSaleGate,
  finishedGoodSaleGrade,
  finishedGoodSaleRefusal,
  gradedLotPriceCentsPerUnit,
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
import { certificationDefinitionsFor } from './certification.ts';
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

/**
 * Resolves the flower demand authority a direct sale must charge. Purpose:
 * raw ornamental bunches and finished flower goods share the florist demand
 * cap that `settle_florist_demand` enforces, so `sell_direct` cannot mint
 * unlimited demand. Owner: tools/registry/market-channels.ts. Sync: finished
 * goods convert their kg back to bunch-equivalent on the catalog net weight.
 */
function flowerDirectDemandBunchEquivalents(
  state: FarmState,
  crop: string,
  lot: FarmState['inventory'][number] | undefined,
  quantity: number,
): {
  readonly cropId: FlowerCropId;
  readonly bunches: number;
  readonly headroom: FlowerDemandHeadroom;
} | null {
  if (lot === undefined) return null;
  if (isFlowerCropId(crop) && lot.unit === 'bunch' && isFlowerLot(lot)) {
    const headroom = flowerDemandHeadroom(state, crop);
    return headroom === null
      ? null
      : { cropId: crop, bunches: quantity, headroom };
  }
  if (!isFlowerCropId(crop)) {
    const batch = (state.extendedSystems?.valueAdded?.batches ?? []).find(
      (candidate) =>
        candidate.outputLotId === lot.id &&
        candidate.sourceProductId !== undefined &&
        isFlowerCropId(candidate.sourceProductId),
    );
    if (batch === undefined || batch.sourceProductId === undefined) return null;
    if (!isFlowerCropId(batch.sourceProductId)) return null;
    const sourceCrop = batch.sourceProductId;
    const lbPerBunch = FLOWER_NET_WEIGHT_LB_PER_BUNCH[sourceCrop];
    const bunches = Math.ceil(
      (quantity * 2.2046226218487757) / Math.max(0.01, lbPerBunch),
    );
    const headroom = flowerDemandHeadroom(state, sourceCrop);
    return headroom === null ? null : { cropId: sourceCrop, bunches, headroom };
  }
  return null;
}

function clearReputationViolations(state: FarmState, buyer: string): FarmState {
  const standingKey = standingKeyForBuyer(state, buyer);
  const record = state.reputation?.counterparties?.[standingKey];
  if (record === undefined || record.violations === 0) return state;
  return {
    ...state,
    reputation: {
      counterparties: {
        ...(state.reputation?.counterparties ?? {}),
        [standingKey]: { ...record, violations: 0 },
      },
    },
  };
}

/**
 * True when an ornamental bunch has no graded lineage yet and so must pass the
 * flower grading line before it can enter a premium florist outlet. Purpose:
 * the harvest grade alone does not earn the bench's grade-preserving prep; the
 * cull outlet keeps its own cull-only path. Owner: tools/registry/market-channels.ts.
 */
function flowerGradingRequired(
  candidate: {
    readonly id: string;
    readonly productId: string;
    readonly unit: string;
  },
  finishedPrice: number | undefined,
  channel: { readonly accepted_grades?: readonly string[] } | undefined,
): boolean {
  if (finishedPrice !== undefined) return false;
  if (!isFlowerLot(candidate) || candidate.unit !== FLOWER_SALE_UNIT) {
    return false;
  }
  if (isCullChannel(channel)) return false;
  return !isGradedLotId(candidate.id);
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
    readonly id: string;
    readonly storageStructureId?: string | null;
    readonly originStructureId?: string | null;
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
    const storageStructureId = (lot as { storageStructureId?: string | null })
      .storageStructureId;
    if (
      flowerLotHoldingFailed(
        state,
        storageStructureId === undefined ? {} : { storageStructureId },
      )
    )
      return CULL_GRADE;
  }
  // One sale-grade authority: the shared gate already scores the lot's bin
  // temperature, aeration equilibrium, catalog profile and field DON, plus
  // the co-storage bin-mixing spread that the elevator reads. A local 20 C
  // re-derivation here ignored all of that and disagreed with every other
  // outlet on the same lot.
  const effectiveGrade = settlementGradeForLot(state, lot);
  // A flower lot may carry its grade only in the persisted flower-quality
  // snapshot; use the canonical flower reader so eligibility agrees with the
  // florist-demand and cull paths instead of reading a missing lot label.
  const flowerGrade = isFlower ? persistedFlowerSaleGrade(lot) : undefined;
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
      data: { ...disposed.data, disposal: true, outlet: 'forced_sale' },
    };
  }
  if (isFlowerLot(lot) && persistedFlowerSaleGrade(lot) === 'cull') {
    // A refused cull lot is disposed in full, matching the fruit refusal exit:
    // the bunch lot cannot sell at a non-cull channel, so the forced-sale
    // disposal removes the whole lot and never leaves a residual cull lot.
    const disposed = disposeFlowerLot(state, lot.id);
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
    lotSprayResidueRefusal(state, lot) ??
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
      invoke: (state, args) => {
        const input = asRecord(args);
        const buyer = stringArgAny(input, 'buyer', 'buyerId');
        const evidenceKeys = ['evidence', 'evidenceType', 'notes', 'reason'];
        const evidenceValue = evidenceKeys
          .map((alias) => input[alias])
          .find(
            (value) => typeof value === 'string' && value.trim().length > 0,
          );
        const evidence = typeof evidenceValue === 'string' ? evidenceValue : '';
        // The appeal precondition is the standing authority, not only the
        // persisted list: a score-band blacklist is appealable on the same
        // terms and a grant recomputes the buyer's standing.
        const buyerStanding = getBuyerStanding(state, buyer);
        if (!buyerStanding.blacklisted) {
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
                'an appeal requires an evidence argument corroborated by the buyer’s recorded buyer_default contract marker',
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
        // Evidence is the decision authority: an admissible appeal is granted
        // deterministically, so the outcome cannot be re-rolled by advancing
        // the clock to another day or phase.
        const granted = true;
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
        const prior = state.extendedSystems?.marketSalePaths ?? {
          contracts: 0,
          defaults: 0,
          blacklistedBuyers: [],
          counterpartyStanding: {},
        };
        const standing = prior.counterpartyStanding?.[buyer] ?? 70;
        const nextStanding = clampStanding(
          granted ? standing + 10 : standing - 5,
        );
        const buyerStandingKey = standingKeyForBuyer(state, buyer);
        const blacklistedBuyers = granted
          ? (prior.blacklistedBuyers ?? []).filter(
              (candidate) =>
                standingKeyForBuyer(state, candidate) !== buyerStandingKey,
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
              state.reputation?.counterparties?.[buyerStandingKey]
                ?.violations ?? 0,
            evidence,
            ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
          },
        };
      },
    },
  },
  {
    order: 79.5,
    tool: {
      name: 'rebuild_buyer_trust',
      domain: 'markets',
      action: 'rebuild_buyer_trust',
      phase: 'M/A/E',
      description:
        'Rebuild trust with a buyer whose reputation score band blacklisted it (score below 15). Costs a filing fee; a granted rebuild raises the persisted score back above the blacklist floor. A buyer blacklisted by a recorded default contract must use appeal_contract_default instead.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const buyer = stringArgAny(input, 'buyer', 'buyerId');
        const before = getBuyerStanding(state, buyer);
        if (!before.blacklisted) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { buyer, reason: 'buyer is not blacklisted' },
          };
        }
        if (before.blacklistCause === 'list') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              buyer,
              reason:
                'a listed buyer must appeal the recorded default through appeal_contract_default',
              enablingTool: 'appeal_contract_default',
            },
          };
        }
        const feeCents = BUYER_TRUST_REBUILD_FEE_CENTS;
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
        // Raise the raw score until the blended standing clears the blacklist
        // band with a small buffer. The caller cannot supply a score or band.
        const neededRaw =
          before.deliveryStanding === null
            ? BUYER_TRUST_REBUILD_TARGET_SCORE
            : Math.max(
                0,
                2 * BUYER_TRUST_REBUILD_TARGET_SCORE - before.deliveryStanding,
              );
        const delta = Math.max(0, neededRaw - before.reputationScore);
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Buyer trust rebuild: ${buyer}`,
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
        const adjusted = adjustReputation(
          state,
          standingKeyForBuyer(state, buyer),
          delta,
          'buyer trust rebuilt',
          state.clock,
          `rebuild_buyer_trust:${state.clock.yearIndex}:${state.clock.day}:${buyer}`,
        );
        const rebuilt: typeof state = {
          ...adjusted,
          ledger,
          finance: {
            ...adjusted.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          notices: [
            ...adjusted.notices,
            {
              id: `NOTICE-TRUST-REBUILT-${state.clock.yearIndex}-${state.clock.day}-${buyer}`,
              day: state.clock.day,
              yearIndex: state.clock.yearIndex,
              phase: state.clock.phase,
              code: 'BUYER_TRUST_REBUILT',
              message: `Buyer trust rebuild granted for ${buyer}; score restored above the blacklist band`,
            },
          ],
        };
        const after = getBuyerStanding(rebuilt, buyer);
        return {
          state: rebuilt,
          code: 'OK',
          data: {
            buyer,
            feeCents,
            scoreBefore: before.score,
            scoreAfter: after.score,
            bandBefore: before.band,
            bandAfter: after.band,
            blacklistCauseBefore: before.blacklistCause,
            blacklistedAfter: after.blacklisted,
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
      invoke: (state) => {
        const path = state.extendedSystems?.marketSalePaths;
        const blacklistedBuyers = path?.blacklistedBuyers ?? [];
        const standingKeys = new Set<string>([
          ...Object.keys(state.reputation?.counterparties ?? {}),
          ...Object.keys(path?.counterpartyStanding ?? {}),
          ...blacklistedBuyers,
          ...Object.keys(path?.directSales ?? {}),
        ]);
        const buyers = Object.fromEntries(
          [...standingKeys].sort().map((buyerId) => {
            const standing = getBuyerStanding(state, buyerId);
            return [
              buyerId,
              {
                score: standing.score,
                band: standing.band,
                priceMultiplier: standing.priceMultiplier,
                termsMultiplier: standing.termsMultiplier,
                blacklisted: standing.blacklisted,
                blacklistCause: standing.blacklistCause,
                nextEnablingTool:
                  buyerStandingBlock(state, buyerId)?.enablingTool ?? null,
                reputationScore: standing.reputationScore,
                deliveryStanding: standing.deliveryStanding,
              },
            ] as const;
          }),
        );
        return {
          state,
          code: 'OK',
          data: {
            defaults: path?.defaults ?? 0,
            blacklistedBuyers,
            counterpartyStanding: path?.counterpartyStanding ?? {},
            directSales: path?.directSales ?? {},
            // Contract ids carrying a buyer_default marker and whether that
            // marker currently backs an appeal, so the read tool named by the
            // suspension block can answer what the observation prunes.
            defaultMarkers: buyerDefaultContractIds(state),
            appealEvidenceReady: appealEvidenceReady(state),
            // The run-level delivery mandate the sale handlers obey, so the
            // standing read also answers whether a spot sale needs a haul.
            deliveryEnforcementEnabled: deliveryEnforcementEnabled(state),
            ...(deliveryEnforcementEnabled(state)
              ? { deliveryEnablingTool: 'haul_load' }
              : {}),
            // Per-buyer score, band, multipliers and blacklist cause so one read
            // answers what reputation prices a counterparty at.
            buyers,
          },
        };
      },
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
        'Sell to a direct/CSA or food-hub channel. Pays a standing-scaled premium over spot but has daily volume limits, packing labour and optional certification requirements; a failed delivery costs standing. Processed_* finished goods are accepted at their provisional product price; caller-supplied prices are ignored. Pass liquidation=true to realize at the forced-liquidation mark.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const liquidationMode = input['liquidation'] === true;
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
        const reviewBlock = contractReviewBlock(state, {
          denyDowngraded: true,
        });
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
        const finishedPrice = finishedGoodPriceCentsPerKg(
          crop,
          context?.catalog,
        );
        if (crop.startsWith('processed_') && finishedPrice === undefined) {
          return {
            state,
            code: 'UNKNOWN_PRODUCT',
            data: { crop },
          };
        }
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
        if (channel.channel_type !== 'direct') {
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
          !(livestockProduct && (channel.product_ids ?? []).includes(crop)) &&
          !(finishedPrice !== undefined && channel.channel_type === 'direct')
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              channel: channelId,
              crop,
              reason: 'channel does not accept this crop',
              enablingTool: 'get_market_channels',
            },
          };
        }
        const definitions = certificationDefinitionsFor(context);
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
                requiredCertificationId: channel.requires_certification,
                enablingTool: 'apply_certification',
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
        // A channel that never declared a unit still cannot accept a lot whose
        // unit disagrees with the crop catalog's quote unit (e.g. a kg potato
        // priced at the cwt quote). Livestock/finished goods carry no crop row
        // and keep the channel's own free-unit behaviour.
        const expectedUnit =
          unitDeclared || isFlowerCropId(crop) || cropSaleUnit !== undefined
            ? saleUnit
            : undefined;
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
              enablingTool: 'get_market_channels',
            },
          };
        }
        // An ornamental bunch cannot enter an oilseed/food channel by naming
        // its lot id under a compatible-looking crop label.
        if (
          requestedLot !== undefined &&
          isFlowerLot(requestedLot) &&
          !isFlowerCropId(crop) &&
          finishedPrice === undefined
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
              enablingTool: 'get_market_channels',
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
          if (flowerGradingRequired(candidate, finishedPrice, channel)) {
            return false;
          }
          if (
            bushelOnlyLotBlock(candidate) !== null &&
            (expectedUnit === undefined || expectedUnit === 'bu')
          ) {
            return false;
          }
          return channelAcceptsGrade(channel, grade);
        };
        const eligibleLots = matchingLots.filter(gradeAccepted);
        const lot =
          requestedLot ??
          eligibleLots.find(
            (candidate) => candidate.quantity >= quantity - 1e-9,
          ) ??
          eligibleLots[0];
        // A finished-good request may span several dated batches. Never let a
        // short first lot reach `sellSpotLot` as a RangeError: name the
        // shortfall (or the per-lot settlement plan) instead.
        if (
          finishedPrice !== undefined &&
          lot !== undefined &&
          lot.quantity < quantity - 1e-9
        ) {
          const saleableFinished = eligibleLots.filter(
            (candidate) =>
              finishedGoodSaleGate(state, candidate, state.clock) === null,
          );
          const totalAvailable = saleableFinished.reduce(
            (total, candidate) => total + candidate.quantity,
            0,
          );
          const baseData = {
            channel: channelId,
            crop,
            lotId: lot.id,
            available: lot.quantity,
            totalAvailable,
            requested: quantity,
          };
          if (requestedLot !== undefined || totalAvailable < quantity - 1e-9) {
            return {
              state,
              code: 'INSUFFICIENT_LOT_QUANTITY',
              data: { ...baseData, enablingTool: 'sell_product' },
            };
          }
          let remaining = quantity;
          const plan: {
            readonly lotId: string;
            readonly quantity: number;
            readonly available: number;
          }[] = [];
          for (const candidate of saleableFinished) {
            if (remaining <= 1e-9) break;
            const take = Math.min(candidate.quantity, remaining);
            if (take <= 0) continue;
            plan.push({
              lotId: candidate.id,
              quantity: take,
              available: candidate.quantity,
            });
            remaining -= take;
          }
          return {
            state,
            code: 'LOT_SPLIT_REQUIRED',
            data: {
              ...baseData,
              lots: plan,
              enablingTool: 'sell_direct',
              reason:
                'requested quantity spans more than one finished-good lot; sell each lot separately using the plan',
            },
          };
        }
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
          // Unit integrity: a product lot whose unit disagrees with the
          // channel's quote unit is a mismatch, not missing inventory.
          if (matchingLots.length === 0 && expectedUnit !== undefined) {
            const wrongUnitLot = state.inventory.find(
              (candidate) =>
                candidate.productId === crop &&
                candidate.quantity > 0 &&
                candidate.unit !== expectedUnit,
            );
            if (wrongUnitLot !== undefined) {
              return {
                state,
                code: UNIT_MISMATCH_CODE,
                data: {
                  channel: channelId,
                  crop,
                  lotId: wrongUnitLot.id,
                  expectedUnit,
                  actualUnit: wrongUnitLot.unit,
                  reason: 'lot unit does not match the channel quote unit',
                  enablingTool: 'get_market_channels',
                },
              };
            }
          }
          const refusedCandidate = matchingLots.find(
            (candidate) =>
              (isPerennialCropId(candidate.productId) &&
                isRefusedFruitGrade(candidate)) ||
              (isFlowerLot(candidate) && gradeOf(candidate) === CULL_GRADE),
          );
          if (refusedCandidate !== undefined) {
            // A flower cull lot is refused without mutating balances: the
            // rejection names the one valid outlet instead of silently
            // disposing the lot and charging the farmer on a failed attempt.
            if (isFlowerLot(refusedCandidate)) {
              return {
                state,
                code: 'UNACCEPTED_GRADE',
                data: {
                  channel: channelId,
                  crop,
                  lotId: refusedCandidate.id,
                  quantity,
                  grade: gradeOf(refusedCandidate),
                  accepted: channel.accepted_grades ?? [],
                  cullOutlet: isCullChannel(channel),
                  enablingTool: 'sell_direct',
                  suggestedChannel: 'flower_cull',
                  reason:
                    'cull bunches are refused at this channel; sell them to flower_cull',
                },
              };
            }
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
          const ungradedFlower = matchingLots.find(
            (candidate) =>
              gradeOf(candidate) !== CULL_GRADE &&
              flowerGradingRequired(candidate, finishedPrice, channel),
          );
          if (ungradedFlower !== undefined) {
            // An unheld bunch still hits the cooling gate first: the agent
            // must cool before either grading or selling it.
            const cooling = flowerLotCoolingGate(state, ungradedFlower);
            if (!cooling.ok) {
              return {
                state,
                code: cooling.code,
                data: {
                  channel: channelId,
                  crop,
                  lotId: ungradedFlower.id,
                  reason: cooling.data.reason,
                  enablingTool: cooling.data.enablingTool,
                },
              };
            }
            return {
              state,
              code: 'UNACCEPTED_GRADE',
              data: {
                channel: channelId,
                crop,
                lotId: ungradedFlower.id,
                quantity,
                grade: gradeOf(ungradedFlower),
                accepted: channel.accepted_grades ?? [],
                gradingRequired: true,
                enablingTool: 'process_harvest_lot',
                reason:
                  'raw flower bunches must be graded on a flower grading line before a florist sale',
              },
            };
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
          // A refused flower cull lot leaves inventory, cash and standing
          // untouched; the caller is pointed at the dedicated cull outlet.
          if (isFlowerLot(lot)) {
            const cullLot = gradeOf(lot) === CULL_GRADE;
            const gradingRequired =
              !cullLot && flowerGradingRequired(lot, finishedPrice, channel);
            if (gradingRequired) {
              // Cooling still gates the raw bunch first.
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
                ...(gradingRequired
                  ? { gradingRequired: true }
                  : { enablingTool: 'sell_direct' }),
                ...(cullLot
                  ? { suggestedChannel: 'flower_cull' }
                  : isCullChannel(channel)
                    ? { suggestedChannel: 'florist_direct' }
                    : {}),
                ...(gradingRequired
                  ? { enablingTool: 'process_harvest_lot' }
                  : {}),
                reason: cullLot
                  ? 'cull bunches are refused at this channel; sell them to flower_cull'
                  : gradingRequired
                    ? 'raw flower bunches must be graded on a flower grading line before a florist sale'
                    : 'lot grade is not accepted at this channel',
              },
            };
          }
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
          const refusedDisposal = disposeRefusedLotForForcedSale(state, lot.id);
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
        // Cooling gates only lots that can actually sell as sound bouquets: a
        // refused lot was already disposed above, and a cull bunch heading for
        // the dedicated cull outlet must not need a 400,000c cooler.
        // Cooling gates only raw flower bunches. A processed flower good is
        // kg-denominated and cannot be held by `hold_flowers`, so gating it on
        // a cooler would make the florist outlet permanently unreachable.
        const cullOutletLot =
          isCullChannel(channel) && gradeOf(lot) === CULL_GRADE;
        if (isFlowerLot(lot) && lot.unit === 'bunch' && !cullOutletLot) {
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
          !(
            ornamentalGate &&
            (expectedUnit === 'bunch' || finishedPrice !== undefined)
          )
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
        const gradedRegisterPrice = gradedLotPriceCentsPerUnit(lot);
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
            const refusal = finishedGoodSaleRefusal(block, lot.id);
            return {
              state,
              code: refusal?.code ?? block,
              data: {
                crop,
                lotId: lot.id,
                reason:
                  refusal?.reason ??
                  `finished-good sale blocked: ${block.toLowerCase().replaceAll('_', ' ')}`,
                enablingTool: refusal?.enablingTool ?? 'get_food_safety_status',
                settlementCents: 0,
              },
            };
          }
        }
        if (finishedPrice === undefined && !livestockProduct && !graded) {
          const holdBlock = lotConsumptionBlock(lot, state.clock, {
            state,
            ...(typeof context?.seed === 'string'
              ? { seed: context.seed }
              : {}),
            requireTraceability: false,
          });
          // The dedicated cull outlet exists to clear cull bunches, so the
          // generic unsound-lot block must not make `flower_cull` unreachable
          // for the one grade it accepts.
          const cullOutletGradeAllowed =
            isCullChannel(channel) &&
            isFlowerLot(lot) &&
            directEffectiveGrade === CULL_GRADE;
          if (
            holdBlock !== null &&
            !(cullOutletGradeAllowed && holdBlock.code === 'UNSOUND_LOT')
          ) {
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
          consent: true,
          denyDowngraded: true,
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
        // Florist demand parity: every flower outlet charges the same seeded
        // demand headroom that `settle_florist_demand` enforces, so a direct
        // sale cannot bypass the cap.
        const flowerDemand = flowerDirectDemandBunchEquivalents(
          state,
          crop,
          lot,
          quantity,
        );
        if (
          flowerDemand !== null &&
          flowerDemand.bunches > flowerDemand.headroom.headroomBunches + 1e-9
        ) {
          return {
            state,
            code: 'CAPACITY_EXCEEDED',
            data: {
              channel: channelId,
              crop,
              lotId: lot.id,
              requested: quantity,
              requestedBunches: flowerDemand.bunches,
              demandCapBunches: flowerDemand.headroom.demandCapBunches,
              headroomBunches: flowerDemand.headroom.headroomBunches,
              reason:
                'florist demand headroom is exhausted for this crop and day',
              enablingTool: 'advance_one_day',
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
          'unit',
          'saleUnit',
          'unitName',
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
        // Capacity and labour constants are per channel sale unit; a legacy
        // channel may accept a lot carried in another unit, so convert once
        // on the shared lb/bu authority and publish what was applied.
        const channelQuantity = (() => {
          const lotUnit = lot?.unit;
          if (lotUnit === undefined || lotUnit === saleUnit) return quantity;
          const lbPerBu = grainWeightLbPerBushel(crop);
          if (!(typeof lbPerBu === 'number' && lbPerBu > 0)) return quantity;
          if (saleUnit === 'bu' && lotUnit === 'lb') return quantity / lbPerBu;
          if (saleUnit === 'bu' && lotUnit === 'kg') {
            return (quantity * 2.2046226218487757) / lbPerBu;
          }
          if (saleUnit === 'lb' && lotUnit === 'bu') return quantity * lbPerBu;
          return quantity;
        })();
        // A direct sale is delivered when it settles, so it books its own
        // same-day delivery and earns the on-time credit; an existing
        // past-due booking still marks it late.
        const deliveryOutcome = directSaleDeliveryOutcome(
          state,
          channelId,
          channelQuantity,
        );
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
              remaining: directCapacityRemaining(capacity, channelSoldToday),
              reason:
                'channel daily capacity is filled for this channel and day',
              enablingTool: 'advance_one_day',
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
          // testing, certification and welfare pricing stay identical. A direct
          // channel is not a processor outlet, so a livestock-product
          // certification premium (processor-only) is withheld here.
          const sold = sellLivestockProduct(
            state,
            { ...input, product: crop, qty: quantity },
            context,
            { processorOutlet: false, buyerId: channelId },
          );
          if (sold.code !== 'OK') return sold;
          const soldData = sold.data as Record<string, unknown>;
          const baseRevenue =
            typeof soldData['revenueCents'] === 'number'
              ? soldData['revenueCents']
              : 0;
          const premiumPct = channelPremiumPct(channel.price_premium_pct);
          // The direct premium is standing-scaled for livestock products too;
          // using the raw headline would pay the full published premium to a
          // buyer at zero reliability.
          const effectivePremiumPct = directPremiumPct(premiumPct, standing);
          const channelRevenue = Math.round(
            baseRevenue * (1 + effectivePremiumPct / 100),
          );
          const adjustment = channelRevenue - baseRevenue;
          let working = sold.state;
          // A sale fulfils any same-day delivery booking for this channel, so
          // consume it now instead of letting the Night miss pass charge it.
          working = consumeDeliveryBookings(working, channelId).state;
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
              `Direct-market labour: ${channel.name} (${crop})`,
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
          const deliveryStandingNext = clampStanding(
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
                  [channelId]: deliveryStandingNext,
                },
              },
            },
          };
          working = recordBuyerSale(
            working,
            channelId,
            Math.max(0, channelRevenue - labourCents),
          );
          // Publish the blended score the next sale will read, not the raw
          // delivery component that ignores reputation and compliance.
          const nextStanding = getBuyerStanding(working, channelId).score;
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
              deliveryStanding: deliveryStandingNext,
              labourCents,
              channelPremiumPct: premiumPct,
              effectivePremiumPct,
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
            ? grainWeightLbPerBushel(crop)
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
        const rawChannelPrice = directSalePriceCents(
          basePrice,
          channelPremiumPct(channel.price_premium_pct),
          standing,
        );
        // A processed good inherits the source milk lot's settled quality
        // multiplier on every outlet, not just the processor sale.
        const inheritedLotQuality = (
          lot as { readonly netPriceMultiplier?: unknown }
        ).netPriceMultiplier;
        const finishedQualityMultiplier =
          finishedPrice !== undefined &&
          typeof inheritedLotQuality === 'number' &&
          Number.isFinite(inheritedLotQuality)
            ? Math.max(0.25, Math.min(1, inheritedLotQuality))
            : 1;
        const channelPrice =
          finishedQualityMultiplier === 1
            ? rawChannelPrice
            : Math.max(
                1,
                Math.round(rawChannelPrice * finishedQualityMultiplier),
              );
        // A finished flower good prices from its persisted florist grade.
        // Non-flower finished goods are grade-blind: the output lot carries
        // the line's profile grade and the register quote is the price
        // authority (documented in lat.md/crop-operations.md). The booked lot
        // value (input plus labour) is below the register quote, so a payable
        // cap would swallow the grade haircut; it stays accounting-only and a
        // caller `grade` label never enters.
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
          // standing curves.
          liquidation: liquidationMode,
        });
        if (settledPricing.refusal !== undefined) {
          return {
            state: withSaleRefusalPersisted(
              preAuditState,
              lot.id,
              settledPricing.refusal,
            ),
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
        const certificationOutcome = resolveCertificationSale({
          state,
          definitions,
          cropId: crop,
          seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
          clock: state.clock,
          saleUnits: quantity,
          saleValueCents: Math.max(1, Math.round(settledPrice * quantity)),
          ...(channel.requires_certification === undefined
            ? {}
            : { outletCertification: channel.requires_certification }),
          recordViolation,
        });
        let working = certificationOutcome.state;
        working = consumeDeliveryBookings(working, channelId).state;
        const premiumPrice = Math.round(
          settledPrice * (1 + certificationOutcome.premiumPct / 100),
        );
        // Liquidation mode never pays above the forced bucket mark.
        const price =
          liquidationMode && settledPricing.forcedLiquidation !== undefined
            ? Math.min(premiumPrice, settledPrice)
            : premiumPrice;
        // Wet-grain parity: the shared wet-lot authority applies the catalog
        // drying gate, fee and scale shrink on every grain/oilseed outlet, not
        // only the elevator and spot. A non-grain direct channel reports the
        // zero/no-shrink result instead of fabricating a charge.
        const directHandlingProfile =
          context?.catalog?.grainHandling.profiles.find(
            (profile) =>
              profile.crop_id === crop ||
              profile.crop_id === (crop === 'corn_early' ? 'corn' : crop),
          );
        const directOilseedLbPerBu =
          lot.unit === 'lb' && isGrainWeightLot(lot)
            ? grainWeightLbPerBushel(lot.productId)
            : undefined;
        const directGrainLot =
          (directHandlingProfile?.handling_class === 'grain' ||
            directHandlingProfile?.handling_class === 'oilseed') &&
          (lot.unit === 'bu' || directOilseedLbPerBu !== undefined);
        const midpoint = (
          range:
            | { readonly min: number; readonly max: number }
            | null
            | undefined,
        ): number | null =>
          range === null || range === undefined
            ? null
            : (range.min + range.max) / 2;
        const directPaidDryingValue = (lot as { dryingFeePaidCents?: unknown })
          .dryingFeePaidCents;
        const directWet = wetLotSettlementAdjustment({
          quantity:
            directOilseedLbPerBu === undefined
              ? quantity
              : quantity / directOilseedLbPerBu,
          moisturePct: directGrainLot ? (lot.moisturePct ?? null) : null,
          dryingGatePct: directGrainLot
            ? (directHandlingProfile?.elevator_drying_gate_pct ?? null)
            : null,
          dryingFeeCentsPerBuPerPoint: midpoint(
            directHandlingProfile?.elevator_drying_fee_cents_per_bu_per_point,
          ),
          shrinkPctPerMoisturePoint: midpoint(
            directHandlingProfile?.elevator_shrink_pct_per_moisture_point,
          ),
          dryingFeePaidCents:
            typeof directPaidDryingValue === 'number' &&
            Number.isFinite(directPaidDryingValue)
              ? directPaidDryingValue
              : null,
          hasDryingService: directGrainLot,
        });
        const paidQuantity =
          directOilseedLbPerBu === undefined
            ? directWet.paidQuantityBu
            : Math.max(
                0,
                Math.min(
                  quantity,
                  Math.round(directWet.paidQuantityBu * directOilseedLbPerBu),
                ),
              );
        const directDryingFeeCents = directWet.dryingFeeCents;
        const labourMinutes = channel.labour_minutes_per_unit ?? 0;
        // The published labour rate is per standard handling unit (a bushel
        // equivalent). A pounds/cwt channel unit must be normalised or a
        // 500 lb pumpkin sale would bill 500 units of packing effort.
        const lbPerStandardUnit = grainWeightLbPerBushel(crop) ?? 56;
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
            settledLotPaymentCents(settledPricing, paidQuantity, lot.quantity) *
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
            directDryingFeeCents,
            paidQuantity,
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
              `Direct-market labour: ${channel.name} (${crop})`,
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
          const deliveryStandingNext = clampStanding(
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
                  [channelId]: deliveryStandingNext,
                },
              },
            },
          };
          working = recordBuyerSale(working, channelId, sale.revenueCents);
          if (flowerDemand !== null) {
            const priorSettlements =
              working.extendedSystems?.flowerDemand?.settlements ?? [];
            working = {
              ...working,
              extendedSystems: {
                ...working.extendedSystems,
                flowerDemand: {
                  settlements: [
                    ...priorSettlements,
                    {
                      key: `${state.clock.yearIndex}:${flowerDemand.cropId}:${state.clock.day}:direct:${priorSettlements.length}`,
                      cropId: flowerDemand.cropId,
                      yearIndex: state.clock.yearIndex,
                      day: state.clock.day,
                      soldBunches: flowerDemand.bunches,
                      culledBunches: 0,
                      revenueCents: sale.revenueCents,
                    },
                  ],
                },
              },
            };
          }
          // Publish the blended score the next sale will read, not the raw
          // delivery component that ignores reputation and compliance.
          const nextStanding = getBuyerStanding(working, channelId).score;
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
              ...(liquidationMode &&
              settledPricing.forcedLiquidation !== undefined
                ? { liquidation: settledPricing.forcedLiquidation }
                : {}),
              basePriceCentsPerUnit: basePrice,
              ...(gradedRegisterPrice === undefined
                ? {}
                : {
                    gradedRegisterPriceCentsPerUnit: gradedRegisterPrice,
                  }),
              standing,
              nextStanding,
              deliveryStanding: deliveryStandingNext,
              labourCents,
              certificationPremiumPct: certificationOutcome.premiumPct,
              certificationFraudCaught: certificationOutcome.fraudCaught,
              enrolledAcres: certificationOutcome.enrolledAcres,
              certificationSaleUnits: certificationOutcome.saleUnits,
              certificationProrationBasis: certificationOutcome.prorationBasis,
              certificationAnnualValueCapCents:
                certificationOutcome.annualEligibleValueCents,
              certificationEligibleSaleValueCents:
                certificationOutcome.eligibleSaleValueCents,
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
              // Shared wet-lot authority: grain/oilseed lots get the catalog
              // drying gate, fee and scale shrink here exactly as at spot and
              // the elevator; a channel with no drier reports zero.
              dryingService: directWet.dryingService,
              dryingFeeCents: directDryingFeeCents,
              dryingFeeStatus: directWet.dryingFeeStatus,
              paidQuantity,
              scaleShrinkQuantity: quantity - paidQuantity,
              scaleShrinkPct: directWet.shrinkPct,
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
          // A RangeError out of `sellSpotLot` is a lot-quantity shortfall, not
          // a malformed request: return the typed per-lot refusal instead of a
          // generic INVALID_SALE.
          if (error instanceof RangeError && lot !== undefined) {
            const totalAvailable = state.inventory
              .filter(
                (candidate) =>
                  candidate.productId === lot.productId &&
                  candidate.quantity > 0 &&
                  (expectedUnit === undefined ||
                    candidate.unit === expectedUnit) &&
                  finishedGoodSaleGate(state, candidate, state.clock) === null,
              )
              .reduce((total, candidate) => total + candidate.quantity, 0);
            return {
              state: preAuditState,
              code: 'INSUFFICIENT_LOT_QUANTITY',
              data: {
                channel: channelId,
                crop,
                lotId: lot.id,
                available: lot.quantity,
                totalAvailable,
                requested: quantity,
                enablingTool: 'sell_product',
                message: errorMessage(error),
              },
            };
          }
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
      phase: '*',
      readOnly: true,
      description:
        'Quote neighbour-authored custom-work offers with their published rate, units, deadline and licence terms. Pass offerId for one quote or omit it to list every published offer; quoting never settles a job.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          offerId: { type: 'string' },
          offer_id: { type: 'string' },
          id: { type: 'string' },
        },
      },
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
        'Accept one published neighbour custom-work offer and settle it only after the promised work is recorded as a work order on the neighbour work site. Owner hours are derived unconditionally, and phase/season caps are cumulative and shared with record_ancillary_income; accepting the same offer twice does not pay twice. Posted offers name the completed machine-bound harvest workOrderId that backs them and cannot reuse it.',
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
                equipment: context.catalog.equipment.machines,
              }),
          ...(workOrderId.length > 0 ? { workOrderId } : {}),
        });
      },
    },
  },
];
