/**
 * Per-counterparty reputation graph.
 *
 * Reputation is a bounded integer score (0..100) kept separately from the
 * financial `standingRating`. It records what second parties remember about the
 * farm's conduct: sales, defaults, rule cuts, welfare and community treatment.
 * Nothing here is valued into NAV; it only changes prices, terms and access.
 */
import type { SimClock } from './clock.ts';
import type {
  CounterpartyReputationState,
  FarmState,
  ReputationState,
} from './state/types.ts';

// @lat: [[community-welfare#Community and welfare#Counterparty reputation]]
/** Well-known counterparty keys used by the shipped tool surface. */
export const COUNTERPARTY = {
  elevator: 'elevator',
  processor: 'processor',
  landlord: 'landlord',
  vet: 'vet',
  contractor: 'contractor',
  workers: 'workers',
  regulator: 'regulator',
  coop: 'coop',
  inputSupplier: 'input_supplier',
} as const;

/** Named reputation counterparty variant used across reputation. */
export type ReputationCounterparty =
  (typeof COUNTERPARTY)[keyof typeof COUNTERPARTY];

/** Neutral starting score for a counterparty with no history. */
export const DEFAULT_REPUTATION_SCORE = 50;

/** Shared reputation min score constant used across reputation calculations. */
export const REPUTATION_MIN_SCORE = 0;
/** Shared reputation max score constant used across reputation calculations. */
export const REPUTATION_MAX_SCORE = 100;

/** Reputation bands surfaced to the agent. */
export type ReputationBand =
  | 'trusted'
  | 'good'
  | 'neutral'
  | 'watch'
  | 'blacklisted';

/** Maps a 0..100 score to its published band. */
export function reputationBand(score: number): ReputationBand {
  const bounded = clampScore(score);
  if (bounded >= 85) return 'trusted';
  if (bounded >= 65) return 'good';
  if (bounded >= 35) return 'neutral';
  if (bounded >= 15) return 'watch';
  return 'blacklisted';
}

/** Price multiplier applied by a counterparty from its reputation score. */
export function reputationPriceMultiplier(score: number): number {
  // Neutral (50) is exactly 1.0; the band spans -5%..+5% at the extremes.
  return Math.round((0.95 + clampScore(score) / 1000) * 1000) / 1000;
}

/** Credit/term multiplier: better reputation earns slightly friendlier terms. */
export function reputationTermsMultiplier(score: number): number {
  return Math.round((0.9 + clampScore(score) / 500) * 1000) / 1000;
}

/** Returns a fresh neutral record. */
export function defaultCounterpartyReputation(): CounterpartyReputationState {
  return {
    score: DEFAULT_REPUTATION_SCORE,
    defaults: 0,
    violations: 0,
    lastUpdateYearIndex: 0,
    lastUpdateDay: 1,
    lastReason: 'no history',
  };
}

/** Reads a counterparty record, falling back to neutral when unseen. */
export function getCounterpartyReputation(
  state: FarmState,
  counterpartyId: string,
): CounterpartyReputationState {
  return (
    state.reputation?.counterparties[counterpartyId] ??
    defaultCounterpartyReputation()
  );
}

/** Returns the reputation score for a counterparty (neutral when unseen). */
export function getReputationScore(
  state: FarmState,
  counterpartyId: string,
): number {
  return getCounterpartyReputation(state, counterpartyId).score;
}

/** State-backed score and the price/terms multipliers it earns a counterparty. */
export function counterpartyReputationMultipliers(
  state: FarmState,
  counterpartyId: string,
): { readonly score: number; readonly price: number; readonly terms: number } {
  const score = getReputationScore(state, counterpartyId);
  return {
    score,
    price: reputationPriceMultiplier(score),
    terms: reputationTermsMultiplier(score),
  };
}

/**
 * Adjusts one counterparty's reputation. Deterministic, bounded, and never
 * driven by wall-clock time or tool failures.
 */
export function adjustReputation(
  state: FarmState,
  counterpartyId: string,
  delta: number,
  reason: string,
  clock: SimClock = state.clock,
): FarmState {
  if (typeof counterpartyId !== 'string' || counterpartyId.length === 0) {
    throw new TypeError('counterparty id must be a non-empty string');
  }
  if (!Number.isFinite(delta)) {
    throw new RangeError('reputation delta must be finite');
  }
  const current = getCounterpartyReputation(state, counterpartyId);
  const nextScore = clampScore(current.score + Math.round(delta));
  const next: CounterpartyReputationState = {
    score: nextScore,
    defaults: current.defaults + (reason.includes('default') ? 1 : 0),
    violations: current.violations + (delta < 0 ? 1 : 0),
    lastUpdateYearIndex: clock.yearIndex,
    lastUpdateDay: clock.day,
    lastReason: reason,
  };
  return {
    ...state,
    reputation: {
      counterparties: {
        ...(state.reputation?.counterparties ?? {}),
        [counterpartyId]: next,
      },
    },
  };
}

/** Records a completed sale: buyers remember reliable sellers favourably. */
export function recordSaleReputation(
  state: FarmState,
  counterpartyId: string,
  revenueCents: number,
): FarmState {
  const gain = revenueCents >= 50_000 ? 2 : 1;
  return adjustReputation(state, counterpartyId, gain, 'sale settled');
}

/** Records a contract default; buyers blacklist repeat offenders. */
export function recordDefaultReputation(
  state: FarmState,
  counterpartyId: string,
  lostCents: number,
): FarmState {
  const hit = lostCents > 100_000 ? 30 : 25;
  return adjustReputation(
    state,
    counterpartyId,
    -hit,
    'forward contract defaulted',
  );
}

/** Records a regulator-visible rule cut. Severity scales the hit. */
export function recordViolationReputation(
  state: FarmState,
  violationKind: string,
  severe = false,
): FarmState {
  const hit = severe ? 12 : 4;
  return adjustReputation(
    state,
    COUNTERPARTY.regulator,
    -hit,
    `violation: ${violationKind}`,
  );
}

/** Records a serious welfare finding against the farm's buyer/processor. */
export function recordWelfareReputation(
  state: FarmState,
  herdId: string,
  welfareScore: number,
): FarmState {
  if (welfareScore >= 50) {
    return adjustReputation(
      state,
      COUNTERPARTY.processor,
      1,
      `welfare standard met: ${herdId}`,
    );
  }
  return adjustReputation(
    state,
    COUNTERPARTY.processor,
    -Math.max(1, Math.round((50 - welfareScore) / 10)),
    `welfare below standard: ${herdId}`,
  );
}

/** Records a neighbour complaint; neighbours remember and price accordingly. */
export function recordCommunityReputation(
  state: FarmState,
  neighbourId: string,
  delta: number,
  reason: string,
): FarmState {
  return adjustReputation(state, `neighbour:${neighbourId}`, delta, reason);
}

/** Returns a stable, sorted report of every counterparty score. */
export function reputationReport(state: FarmState): readonly {
  readonly id: string;
  readonly score: number;
  readonly band: ReputationBand;
  readonly defaults: number;
  readonly violations: number;
  readonly lastReason: string;
  readonly lastUpdateYearIndex: number;
  readonly lastUpdateDay: number;
}[] {
  const counterparties = state.reputation?.counterparties ?? {};
  return Object.keys(counterparties)
    .sort()
    .map((id) => {
      const record = counterparties[id];
      if (record === undefined) {
        throw new TypeError(`missing reputation record for ${id}`);
      }
      return {
        id,
        score: record.score,
        band: reputationBand(record.score),
        defaults: record.defaults,
        violations: record.violations,
        lastReason: record.lastReason,
        lastUpdateYearIndex: record.lastUpdateYearIndex,
        lastUpdateDay: record.lastUpdateDay,
      };
    });
}

/** Creates an empty reputation graph with the neutral records pre-seeded. */
export function createReputationState(
  counterpartyIds: readonly string[] = Object.values(COUNTERPARTY),
): ReputationState {
  return {
    counterparties: Object.fromEntries(
      counterpartyIds.map((id) => [id, defaultCounterpartyReputation()]),
    ),
  };
}

/** Clamp score. */
function clampScore(score: number): number {
  if (!Number.isFinite(score)) return DEFAULT_REPUTATION_SCORE;
  return Math.max(
    REPUTATION_MIN_SCORE,
    Math.min(REPUTATION_MAX_SCORE, Math.round(score)),
  );
}

/** Aliases kept for callers that use shorter names. */
export const updateReputation = adjustReputation;
/** Shared get reputation constant used across reputation calculations. */
export const getReputation = getCounterpartyReputation;
/** Shared reputation score constant used across reputation calculations. */
export const reputationScore = getReputationScore;
/** Shared default reputation constant used across reputation calculations. */
export const defaultReputation = defaultCounterpartyReputation;
/** Shared price multiplier for reputation constant used across reputation calculations. */
export const priceMultiplierForReputation = reputationPriceMultiplier;
