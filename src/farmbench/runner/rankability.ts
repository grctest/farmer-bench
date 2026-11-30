/** One rankability and exclusion policy shared by cards, manifests, and gates. */
import type { FailureClass } from './failure-classification.ts';

// @lat: [[scoring#Scoring and benchmark#Rankability and validity gates]]
/** Minimum ranked attempts before a model is published without a small-n flag. */
export const MIN_RANKED_ATTEMPTS = 5;

/** Outcomes that rank normally when no failure class is present. */
export const RANKABLE_OUTCOMES = new Set(['completed', 'bankrupt']);

/** Delegated task-review telemetry consumed by the explicit ranking consequence. */
export interface DelegatedReviewVerification {
  readonly source?: 'delegation' | 'task';
  readonly verified?: number;
  readonly reviewedBad?: number;
  readonly unreviewed?: number;
}

export type RankabilityVerification = DelegatedReviewVerification;

export function rankabilityVerificationTelemetry(
  telemetry:
    | {
        readonly source: 'delegation';
        readonly verified: number;
        readonly reviewedBad: number;
        readonly unreviewed: number;
      }
    | undefined,
): DelegatedReviewVerification | undefined {
  return telemetry === undefined ? undefined : { ...telemetry };
}

/** Minimal record shape consumed by the policy. */
export interface RankabilityRecord {
  readonly outcome?: string;
  readonly score?: { readonly outcome?: string };
  readonly excludedFromRanking?: boolean;
  readonly failureClass?: FailureClass | string | null;
  readonly delegatedReview?: DelegatedReviewVerification;
  readonly verification?: DelegatedReviewVerification;
}

/** Explicit reason code for delegated-review exclusion. */
export const VERIFICATION_EXCLUSION_REASON = 'UNVERIFIED_DELEGATED_WORK';
export const DELEGATED_REVIEW_EXCLUSION_REASON = VERIFICATION_EXCLUSION_REASON;

/** Explicit consequence of verification telemetry on ranking. */
export interface RankabilityConsequence {
  readonly excludedFromRanking: boolean;
  readonly reason: typeof VERIFICATION_EXCLUSION_REASON | null;
}

/** Derives the explicit ranking consequence from delegated-review telemetry. */
export function verificationRankabilityConsequence(
  review: DelegatedReviewVerification | undefined,
): RankabilityConsequence {
  const failed =
    review !== undefined &&
    ((review.reviewedBad ?? 0) > 0 ||
      (review.unreviewed ?? 0) > (review.verified ?? 0));
  return failed
    ? { excludedFromRanking: true, reason: DELEGATED_REVIEW_EXCLUSION_REASON }
    : { excludedFromRanking: false, reason: null };
}

/** True when a failed or excluded attempt must never enter a ranking. */
export function shouldExcludeFromRanking(record: RankabilityRecord): boolean {
  if (record.excludedFromRanking === true) return true;
  if (record.failureClass !== undefined && record.failureClass !== null) {
    return true;
  }
  if (
    verificationRankabilityConsequence(
      record.delegatedReview ?? record.verification,
    ).excludedFromRanking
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
