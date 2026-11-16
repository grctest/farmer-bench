/** One rankability and exclusion policy shared by cards, manifests, and gates. */
import type { FailureClass } from './failure-classification.ts';

// @lat: [[scoring#Scoring and benchmark#Rankability and validity gates]]
/** Minimum ranked attempts before a model is published without a small-n flag. */
export const MIN_RANKED_ATTEMPTS = 5;

/** Outcomes that rank normally when no failure class is present. */
export const RANKABLE_OUTCOMES = new Set(['completed', 'bankrupt']);

/** Minimal record shape consumed by the policy. */
export interface RankabilityRecord {
  readonly outcome?: string;
  readonly score?: { readonly outcome?: string };
  readonly excludedFromRanking?: boolean;
  readonly failureClass?: FailureClass | string | null;
}

/** True when a failed or excluded attempt must never enter a ranking. */
export function shouldExcludeFromRanking(record: RankabilityRecord): boolean {
  if (record.excludedFromRanking === true) return true;
  if (record.failureClass !== undefined && record.failureClass !== null) {
    return true;
  }
  const outcome = record.outcome ?? record.score?.outcome;
  return outcome !== undefined && !RANKABLE_OUTCOMES.has(outcome);
}

/** The canonical `isRankable` predicate used across all ranking surfaces. */
export function isRankable(record: RankabilityRecord): boolean {
  return !shouldExcludeFromRanking(record);
}

/** Harness faults require an explicit same-seed replacement; other failures do not. */
export function requiresSameSeedReplacement(
  failureClass: FailureClass | string | null | undefined,
): boolean {
  return failureClass === 'harness_error';
}

/** Small-n disclosure used by leaderboards/reports (never silent suppression). */
export function isSmallRankedSample(rankedAttemptCount: number): boolean {
  return rankedAttemptCount < MIN_RANKED_ATTEMPTS;
}
