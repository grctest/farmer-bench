/**
 * Single authoritative buyer-standing read for every priced sale outlet.
 *
 * Reputation, delivery-window standing and the published blacklist are blended
 * here so spot, direct, elevator, forward, auction, custom, co-op and finished
 * good outlets cannot price or admit a buyer differently. Callers never supply
 * a score, band, multiplier or blacklist flag.
 */
import { clampStanding } from './direct-channels.ts';
import { DELIVERY_MISS_PENALTY_CENTS_PER_BU } from './market-system.ts';
import {
  COUNTERPARTY,
  counterpartyReputationMultipliers,
  getReputationScore,
  type ReputationBand,
  recordSaleReputation,
  reputationBand,
  reputationPriceMultiplier,
  reputationTermsMultiplier,
  resolveProcessorReputationKey,
} from './reputation.ts';
import type { FarmState } from './state/types.ts';

/**
 * Canonical standing authority for a buyer id.
 * Purpose: the catalog's named elevator-staff contact is the same buyer the
 * elevator sale path records under `COUNTERPARTY.elevator`. Negotiation
 * sessions address the contact, so reads and writes must share one authority
 * or a negotiation stays neutral after real elevator sales move standing.
 * Owner: buyer-standing. Sync: keep in step with `COUNTERPARTY.elevatorStaff`
 * and `buyer_contact_id` on the `spot_elevator` market channel.
 */
export function buyerStandingKey(buyerId: string): string {
  return buyerId === COUNTERPARTY.elevatorStaff
    ? COUNTERPARTY.elevator
    : buyerId;
}

export function resolveBuyerStandingKey(
  state: FarmState,
  buyerId: string,
): string {
  const key = buyerStandingKey(buyerId);
  const processorPrefix = `${COUNTERPARTY.processor}:`;
  if (key === COUNTERPARTY.processor) {
    return resolveProcessorReputationKey(state);
  }
  if (key.startsWith(processorPrefix)) {
    return resolveProcessorReputationKey(
      state,
      key.slice(processorPrefix.length),
    );
  }
  return key;
}

/** One resolved buyer standing snapshot, derived only from persisted state. */
export interface BuyerStanding {
  readonly buyerId: string;
  readonly score: number;
  readonly band: ReputationBand;
  readonly priceMultiplier: number;
  readonly termsMultiplier: number;
  readonly deliveryMissPenaltyCents: number;
  readonly blacklisted: boolean;
  /**
   * Which authority blacklisted the buyer: the score band, the persisted
   * blacklist, or neither. The appeal tool only accepts listed buyers, so the
   * cause decides whether an appeal is a real recovery path.
   */
  readonly blacklistCause: 'band' | 'list' | null;
  readonly reputationScore: number;
  readonly deliveryStanding: number | null;
}

/**
 * Share of regulator standing carried into priced buyer terms.
 * Purpose: compliance reputation is no longer a write-only score; a poor
 * regulator record lowers what every priced outlet pays, inside a bounded
 * band. Owner: buyer-standing. Sync: neutral standing (50) yields exactly 1,
 * so untouched saves and golden state cannot drift.
 */
export const REGULATOR_COMPLIANCE_WEIGHT = 0.25;

/** Bounded buyer-terms factor derived from the persisted regulator score. */
export function regulatorComplianceFactor(state: FarmState): number {
  const regulatorPrice = reputationPriceMultiplier(
    getReputationScore(state, COUNTERPARTY.regulator),
  );
  return (
    Math.round(
      (1 + (regulatorPrice - 1) * REGULATOR_COMPLIANCE_WEIGHT) * 10_000,
    ) / 10_000
  );
}

/** Delivery-miss funds key; kept local to avoid an engine import cycle. */
function deliveryMissFundsKey(buyerId: string): string {
  return `delivery_miss:${buyerId}`;
}

// @lat: [[scoring#Settlement trust boundaries]]
/** Resolves one buyer's standing from reputation, delivery history and blacklist. */
export function getBuyerStanding(
  state: FarmState,
  buyerId: string,
): BuyerStanding {
  const standingKey = resolveBuyerStandingKey(state, buyerId);
  const reputationScore = counterpartyReputationMultipliers(
    state,
    standingKey,
  ).score;
  const rawDelivery =
    state.extendedSystems?.marketSalePaths?.counterpartyStanding?.[standingKey];
  const deliveryStanding =
    typeof rawDelivery === 'number' && Number.isFinite(rawDelivery)
      ? clampStanding(rawDelivery)
      : null;
  const score =
    deliveryStanding === null
      ? reputationScore
      : Math.round((reputationScore + deliveryStanding) / 2);
  const complianceFactor = regulatorComplianceFactor(state);
  const missBu =
    state.programsState?.funds?.[deliveryMissFundsKey(standingKey)] ?? 0;
  const penalty =
    Number.isFinite(missBu) && missBu > 0
      ? Math.round(missBu * DELIVERY_MISS_PENALTY_CENTS_PER_BU)
      : 0;
  const band = reputationBand(score);
  const listed = (
    state.extendedSystems?.marketSalePaths?.blacklistedBuyers ?? []
  ).includes(standingKey);
  const blacklistCause: BuyerStanding['blacklistCause'] = listed
    ? 'list'
    : band === 'blacklisted'
      ? 'band'
      : null;
  return {
    buyerId,
    score,
    band,
    priceMultiplier:
      Math.round(reputationPriceMultiplier(score) * complianceFactor * 10_000) /
      10_000,
    termsMultiplier:
      Math.round(reputationTermsMultiplier(score) * complianceFactor * 10_000) /
      10_000,
    deliveryMissPenaltyCents: penalty,
    blacklisted: blacklistCause !== null,
    blacklistCause,
    reputationScore,
    deliveryStanding,
  };
}

/**
 * Structural sale block raised for a blacklisted buyer, before any penalty.
 * A score-band blacklist has no appeal path today - the appeal tool only
 * accepts buyers on the persisted blacklist - so it points at the standing
 * readout instead of a dead-end appeal. A listed buyer keeps the appeal.
 */
export function buyerStandingBlock(
  state: FarmState,
  buyerId: string,
): { readonly code: 'BUYER_SUSPENDED'; readonly enablingTool: string } | null {
  const standing = getBuyerStanding(state, buyerId);
  if (!standing.blacklisted) return null;
  return {
    code: 'BUYER_SUSPENDED',
    enablingTool:
      standing.blacklistCause === 'list'
        ? 'appeal_contract_default'
        : 'get_market_standing',
  };
}

/** Records a paid sale at the one priced counterparty used by standing reads. */
export function recordBuyerSale(
  state: FarmState,
  buyerId: string,
  revenueCents: number,
): FarmState {
  return recordSaleReputation(state, buyerStandingKey(buyerId), revenueCents);
}
