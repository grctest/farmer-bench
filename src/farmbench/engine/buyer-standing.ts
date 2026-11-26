/**
 * Single authoritative buyer-standing read for every priced sale outlet.
 *
 * Reputation, delivery-window standing and the published blacklist are blended
 * here so spot, direct, elevator, forward, auction, custom, co-op and finished
 * good outlets cannot price or admit a buyer differently. Callers never supply
 * a score, band, multiplier or blacklist flag.
 */
import { clampStanding } from './direct-channels.ts';
import {
  counterpartyReputationMultipliers,
  type ReputationBand,
  recordSaleReputation,
  reputationBand,
  reputationPriceMultiplier,
  reputationTermsMultiplier,
} from './reputation.ts';
import type { FarmState } from './state/types.ts';

/** One resolved buyer standing snapshot, derived only from persisted state. */
export interface BuyerStanding {
  readonly buyerId: string;
  readonly score: number;
  readonly band: ReputationBand;
  readonly priceMultiplier: number;
  readonly termsMultiplier: number;
  readonly deliveryMissPenaltyCents: number;
  readonly blacklisted: boolean;
  readonly reputationScore: number;
  readonly deliveryStanding: number | null;
}

/** Published cash penalty per bushel of a missed delivery window. */
const DELIVERY_MISS_PENALTY_CENTS_PER_BU = 8;

/** Delivery-miss funds key; kept local to avoid an engine import cycle. */
function deliveryMissFundsKey(buyerId: string): string {
  return `delivery_miss:${buyerId}`;
}

/** Resolves one buyer's standing from reputation, delivery history and blacklist. */
export function getBuyerStanding(
  state: FarmState,
  buyerId: string,
): BuyerStanding {
  const reputationScore = counterpartyReputationMultipliers(
    state,
    buyerId,
  ).score;
  const rawDelivery =
    state.extendedSystems?.marketSalePaths?.counterpartyStanding?.[buyerId];
  const deliveryStanding =
    typeof rawDelivery === 'number' && Number.isFinite(rawDelivery)
      ? clampStanding(rawDelivery)
      : null;
  const score =
    deliveryStanding === null
      ? reputationScore
      : Math.round((reputationScore + deliveryStanding) / 2);
  const missBu =
    state.programsState?.funds?.[deliveryMissFundsKey(buyerId)] ?? 0;
  const penalty =
    Number.isFinite(missBu) && missBu > 0
      ? Math.round(missBu * DELIVERY_MISS_PENALTY_CENTS_PER_BU)
      : 0;
  return {
    buyerId,
    score,
    band: reputationBand(score),
    priceMultiplier: reputationPriceMultiplier(score),
    termsMultiplier: reputationTermsMultiplier(score),
    deliveryMissPenaltyCents: penalty,
    blacklisted:
      reputationBand(score) === 'blacklisted' ||
      (
        state.extendedSystems?.marketSalePaths?.blacklistedBuyers ?? []
      ).includes(buyerId),
    reputationScore,
    deliveryStanding,
  };
}

/** Structural sale block raised for a blacklisted buyer, before any penalty. */
export function buyerStandingBlock(
  state: FarmState,
  buyerId: string,
): { readonly code: 'BUYER_SUSPENDED'; readonly enablingTool: string } | null {
  return getBuyerStanding(state, buyerId).blacklisted
    ? { code: 'BUYER_SUSPENDED', enablingTool: 'appeal_contract_default' }
    : null;
}

/** Records a paid sale at the one priced counterparty used by standing reads. */
export function recordBuyerSale(
  state: FarmState,
  buyerId: string,
  revenueCents: number,
): FarmState {
  return recordSaleReputation(state, buyerId, revenueCents);
}
