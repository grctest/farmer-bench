/**
 * Single authoritative buyer-standing read for every priced sale outlet: reputation,
 * delivery standing and the blacklist are blended once, and callers never supply a
 * score, band, multiplier or blacklist flag.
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

// @lat: [[scoring#Scoring and benchmark#Settlement trust boundaries]]
/**
 * Stateless standing authority for a buyer id: the named elevator-staff contact and
 * `COUNTERPARTY.elevator` are one buyer, so negotiation reads and elevator sales
 * writes share an authority.
 */
export function buyerStandingKey(buyerId: string): string {
  return buyerId === COUNTERPARTY.elevatorStaff
    ? COUNTERPARTY.elevator
    : buyerId;
}

/**
 * Ranked receiving channel for the shared local elevator.
 * Purpose: naming the one channel the standing authority folds avoids a
 * literal duplicated across ranking, booking and settlement.
 * Owner: buyer-standing. Sync: `spot_elevator` in the market catalog.
 */
export const SPOT_ELEVATOR_CHANNEL_ID = 'spot_elevator';

/**
 * Buyer ids whose standing is stored under one canonical key. A persisted
 * record written under any alias still reads back through the canonical key.
 * Owner: buyer-standing. Sync: mirrors `buyerStandingKey`.
 */
const BUYER_STANDING_ALIASES: Readonly<Record<string, readonly string[]>> = {
  [COUNTERPARTY.elevator]: [
    COUNTERPARTY.elevatorStaff,
    SPOT_ELEVATOR_CHANNEL_ID,
  ],
};

/** Every key an existing record for this buyer may have been written under. */
function buyerStandingAliases(standingKey: string): readonly string[] {
  return [standingKey, ...(BUYER_STANDING_ALIASES[standingKey] ?? [])];
}

/**
 * One standing key per buyer for miss, ranking, quote, block, record and negotiation:
 * the ranked channel, staff contact and plain elevator id resolve to the same buyer.
 */
export function standingKeyForBuyer(
  state: FarmState,
  buyerId: string,
): string {
  const key = buyerStandingKey(buyerId);
  if (key === SPOT_ELEVATOR_CHANNEL_ID) return COUNTERPARTY.elevator;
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

/** Compatibility alias for the single state-aware standing resolver. */
export function resolveBuyerStandingKey(
  state: FarmState,
  buyerId: string,
): string {
  return standingKeyForBuyer(state, buyerId);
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

/**
 * First finite value recorded under any alias of one standing key.
 * Purpose: a delivery standing or miss marker written before the aliases were
 * folded must still be read by the canonical key, or a sale prices against
 * standing it never moved. Owner: buyer-standing. Sync: alias order is
 * canonical first, then `BUYER_STANDING_ALIASES`.
 */
function standingValueAcrossAliases<T>(
  standingKey: string,
  read: (key: string) => T,
): T | undefined {
  for (const alias of buyerStandingAliases(standingKey)) {
    const value = read(alias);
    if (value !== undefined) return value;
  }
  return undefined;
}

/** Resolves one buyer's standing from reputation, delivery history and blacklist. */
export function getBuyerStanding(
  state: FarmState,
  buyerId: string,
): BuyerStanding {
  const standingKey = standingKeyForBuyer(state, buyerId);
  const reputationScore = counterpartyReputationMultipliers(
    state,
    standingKey,
  ).score;
  const rawDelivery = standingValueAcrossAliases(
    standingKey,
    (key) => {
      const value =
        state.extendedSystems?.marketSalePaths?.counterpartyStanding?.[key];
      return typeof value === 'number' && Number.isFinite(value)
        ? value
        : undefined;
    },
  );
  const deliveryStanding =
    rawDelivery === undefined ? null : clampStanding(rawDelivery);
  const score =
    deliveryStanding === null
      ? reputationScore
      : Math.round((reputationScore + deliveryStanding) / 2);
  const complianceFactor = regulatorComplianceFactor(state);
  const missBu =
    standingValueAcrossAliases(standingKey, (key) => {
      const value = state.programsState?.funds?.[deliveryMissFundsKey(key)];
      return typeof value === 'number' && Number.isFinite(value) && value > 0
        ? value
        : undefined;
    }) ?? 0;
  const penalty = Math.round(missBu * DELIVERY_MISS_PENALTY_CENTS_PER_BU);
  const band = reputationBand(score);
  const blacklistedBuyers =
    state.extendedSystems?.marketSalePaths?.blacklistedBuyers ?? [];
  const listed = buyerStandingAliases(standingKey).some((key) =>
    blacklistedBuyers.includes(key),
  );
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

/**
 * Records a paid sale at the one priced counterparty used by standing reads.
 * Purpose: the write must land on the same key `getBuyerStanding` reads, so a
 * sale through `spot_elevator`, the staff contact or `elevator` is one buyer.
 * Owner: buyer-standing. Sync: always the `standingKeyForBuyer` result.
 */
export function recordBuyerSale(
  state: FarmState,
  buyerId: string,
  revenueCents: number,
): FarmState {
  return recordSaleReputation(
    state,
    standingKeyForBuyer(state, buyerId),
    revenueCents,
  );
}
