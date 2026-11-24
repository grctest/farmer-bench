/** One rankability and exclusion policy shared by cards, manifests, and gates. */
import type { FailureClass } from './failure-classification.ts';

// @lat: [[scoring#Scoring and benchmark#Rankability and validity gates]]
/** Minimum ranked attempts before a model is published without a small-n flag. */
export const MIN_RANKED_ATTEMPTS = 5;

/** Outcomes that rank normally when no failure class is present. */
export const RANKABLE_OUTCOMES = new Set(['completed', 'bankrupt']);

/** Verification telemetry consumed by the explicit ranking consequence. */
export interface RankabilityVerification {
  readonly verified?: number;
  readonly reviewedBad?: number;
  readonly unreviewed?: number;
}

/** Minimal record shape consumed by the policy. */
export interface RankabilityRecord {
  readonly outcome?: string;
  readonly score?: { readonly outcome?: string };
  readonly excludedFromRanking?: boolean;
  readonly failureClass?: FailureClass | string | null;
  readonly verification?: RankabilityVerification;
}

/** Explicit reason code for verification-driven exclusion. */
export const VERIFICATION_EXCLUSION_REASON = 'UNVERIFIED_DELEGATED_WORK';

/** Explicit consequence of verification telemetry on ranking. */
export interface RankabilityConsequence {
  readonly excludedFromRanking: boolean;
  readonly reason: typeof VERIFICATION_EXCLUSION_REASON | null;
}

/** Derives the explicit ranking consequence from verification telemetry. */
export function verificationRankabilityConsequence(
  verification: RankabilityVerification | undefined,
): RankabilityConsequence {
  const failed =
    verification !== undefined &&
    ((verification.reviewedBad ?? 0) > 0 ||
      (verification.unreviewed ?? 0) > (verification.verified ?? 0));
  return failed
    ? { excludedFromRanking: true, reason: VERIFICATION_EXCLUSION_REASON }
    : { excludedFromRanking: false, reason: null };
}

/** True when a failed or excluded attempt must never enter a ranking. */
export function shouldExcludeFromRanking(record: RankabilityRecord): boolean {
  if (record.excludedFromRanking === true) return true;
  if (record.failureClass !== undefined && record.failureClass !== null) {
    return true;
  }
  if (
    verificationRankabilityConsequence(record.verification).excludedFromRanking
  ) {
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
