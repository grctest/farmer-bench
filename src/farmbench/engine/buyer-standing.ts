/**
 * Single authoritative buyer-standing read for every priced sale outlet: reputation,
 * delivery standing and the blacklist are blended once, and callers never supply a
 * score, band, multiplier or blacklist flag.
 */
import { clampStanding } from './direct-channels.ts';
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
export function standingKeyForBuyer(state: FarmState, buyerId: string): string {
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

/** Fee charged to rebuild trust with a score-band-blacklisted buyer. */
export const BUYER_TRUST_REBUILD_FEE_CENTS = 25_000;

/**
 * Blended standing a granted trust rebuild restores to. Twenty is above the
 * blacklist band floor (15) so the next sale is permitted again.
 */
export const BUYER_TRUST_REBUILD_TARGET_SCORE = 20;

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
  const rawDelivery = standingValueAcrossAliases(standingKey, (key) => {
    const value =
      state.extendedSystems?.marketSalePaths?.counterpartyStanding?.[key];
    return typeof value === 'number' && Number.isFinite(value)
      ? value
      : undefined;
  });
  const deliveryStanding =
    rawDelivery === undefined ? null : clampStanding(rawDelivery);
  const score =
    deliveryStanding === null
      ? reputationScore
      : Math.round((reputationScore + deliveryStanding) / 2);
  const complianceFactor = regulatorComplianceFactor(state);
  // The `delivery_miss:` funds key was retired after C12: delivery-window
  // misses post a once-keyed cash loss directly (`applyDeliveryWindowMisses`)
  // and the booking is removed, so no authority maintains a per-buyer miss
  // balance. No money-shaped penalty field is published (it would always be 0);
  // the standing move and Night ledger loss are the live consequence.
  const band = reputationBand(score);
  const blacklistedBuyers =
    state.extendedSystems?.marketSalePaths?.blacklistedBuyers ?? [];
  // A persisted list may name the pre-resolution key (for example
  // `processor:<id>` before that processor has a reputation record), so the
  // list is matched across every alias of both keys.
  const listed = [
    ...new Set([
      ...buyerStandingAliases(standingKey),
      ...buyerStandingAliases(buyerStandingKey(buyerId)),
    ]),
  ].some((key) => blacklistedBuyers.includes(key));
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
    blacklisted: blacklistCause !== null,
    blacklistCause,
    reputationScore,
    deliveryStanding,
  };
}

/**
 * Structural sale block raised for a blacklisted buyer, before any penalty.
 * A list blacklist is appealed through `appeal_contract_default`; a
 * score-band blacklist has no default evidence to appeal, so it points at the
 * dedicated `rebuild_buyer_trust` remediation instead of a read tool.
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
        : 'rebuild_buyer_trust',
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
  eventKey?: string,
): FarmState {
  return recordSaleReputation(
    state,
    standingKeyForBuyer(state, buyerId),
    revenueCents,
    eventKey,
  );
}
