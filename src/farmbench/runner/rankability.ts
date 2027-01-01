/** One rankability and exclusion policy shared by cards, manifests, and gates. */
import { canonicalStringify, compareCodeUnits } from '../core/canonical.ts';
import {
  isRankableOutcome,
  MIN_RANKED_ATTEMPTS,
  RANKABLE_OUTCOME_LIST,
  RANKABLE_OUTCOMES,
} from '../engine/scoring.ts';
import type { AttemptManifest } from '../season/orchestration.ts';
import type { FailureClass } from './failure-classification.ts';
import { median } from './stats.ts';

export {
  isRankableOutcome,
  MIN_RANKED_ATTEMPTS,
  RANKABLE_OUTCOME_LIST,
  RANKABLE_OUTCOMES,
};

// @lat: [[scoring#Scoring and benchmark#Rankability and validity gates]]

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
  /** Configuration the run executed under; compared against a board key. */
  readonly configuration?: RankabilityConfiguration;
}

/**
 * Behaviour-affecting configuration. Two runs with different values must never
 * share one ranked board, even when their outcome and failure class match.
 */
export interface RankabilityConfiguration {
  readonly rulesHash?: string;
  readonly catalogHash?: string;
  readonly scoringHash?: string;
  readonly engineBuildHash?: string;
  readonly seasonCommitment?: string;
  readonly rulesetId?: string;
  readonly difficulty?: string;
  readonly observability?: string;
  readonly perturbation?: string;
  readonly livestockDetail?: string;
  readonly spatialCellM?: number;
  readonly spatialZonesEnabled?: boolean;
  readonly spatialGridEnabled?: boolean;
  readonly horizonDays?: number;
  readonly stance?: string;
  readonly inspectionProbability?: number;
}

/** Stable board key: absent fields normalize to null, never to a default. */
export function rankabilityConfigurationKey(
  configuration: RankabilityConfiguration,
): string {
  return canonicalStringify({
    rulesHash: configuration.rulesHash ?? null,
    catalogHash: configuration.catalogHash ?? null,
    scoringHash: configuration.scoringHash ?? null,
    engineBuildHash: configuration.engineBuildHash ?? null,
    seasonCommitment: configuration.seasonCommitment ?? null,
    rulesetId: configuration.rulesetId ?? null,
    difficulty: configuration.difficulty ?? null,
    observability: configuration.observability ?? null,
    perturbation: configuration.perturbation ?? null,
    livestockDetail: configuration.livestockDetail ?? null,
    spatialCellM: configuration.spatialCellM ?? null,
    spatialZonesEnabled: configuration.spatialZonesEnabled ?? null,
    spatialGridEnabled: configuration.spatialGridEnabled ?? null,
    horizonDays: configuration.horizonDays ?? null,
    stance: configuration.stance ?? null,
    inspectionProbability: configuration.inspectionProbability ?? null,
  });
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
  // Fail closed: an attempt with no classified outcome never ranks.
  if (outcome === undefined) return true;
  return !isRankableOutcome(outcome);
}

/** The canonical `isRankable` predicate used across all ranking surfaces.
 *
 * When a board configuration is supplied, the run must prove the same
 * configuration to enter that board: catalog, ruleset, cell size, fairness and
 * observability all participate through the board key. An unproven
 * configuration is excluded rather than assumed to match.
 */
export function isRankable(
  record: RankabilityRecord,
  board?: RankabilityConfiguration,
): boolean {
  if (board !== undefined) {
    const configuration = record.configuration;
    if (configuration === undefined) return false;
    if (
      rankabilityConfigurationKey(configuration) !==
      rankabilityConfigurationKey(board)
    ) {
      return false;
    }
  }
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

/**
 * Identity of one independent ranked sample. A replicate has its own effective
 * seed/run number and therefore counts as a distinct sample, while a same-seed
 * harness replacement reuses its original's seed and run number and collapses
 * into that one sample.
 */
export interface RankedSampleIdentity {
  readonly seed?: string;
  readonly baseSeed?: string;
  readonly runNumber?: number;
  readonly runId?: string;
}

export function rankedSampleKey(record: RankedSampleIdentity): string {
  const seed = record.seed ?? record.baseSeed ?? record.runId ?? '';
  return record.runNumber === undefined ? seed : `${seed}#${record.runNumber}`;
}

/** Number of independent ranked samples behind a group of runs. */
export function countRankedSamples(
  records: readonly RankedSampleIdentity[],
): number {
  return new Set(records.map(rankedSampleKey)).size;
}

export interface LeastLossRow {
  readonly runId: string;
  readonly modelKey: string;
  readonly lossCents: number;
  readonly terminalNavCents: number;
  readonly rank: number;
}

export interface LeastLossSummary {
  readonly attempts: number;
  /** Published ranked-attempt minimum for a comparable evaluation signal. */
  readonly minimumRankedSamples: number;
  /** True below the minimum; the signal is disclosed, never suppressed. */
  readonly smallSample: boolean;
  readonly bestLossCents: number;
  readonly worstLossCents: number;
  readonly medianLossCents: number;
}

export function leastLossRanking(
  attempts: readonly AttemptManifest[],
): readonly LeastLossRow[] {
  return attempts
    .filter((attempt) => isRankable(attempt))
    .map((attempt) => ({
      runId: attempt.runId,
      modelKey: attempt.modelKey,
      terminalNavCents: attempt.navCents,
      lossCents: attempt.openingNavCents - attempt.navCents,
    }))
    .sort((left, right) =>
      left.terminalNavCents === right.terminalNavCents
        ? compareCodeUnits(left.runId, right.runId)
        : right.terminalNavCents - left.terminalNavCents,
    )
    .map((row, index) => ({ ...row, rank: index + 1 }));
}

export function leastLossSummary(
  ranking: readonly LeastLossRow[],
): LeastLossSummary {
  const firstLoss = ranking[0]?.lossCents ?? 0;
  const losses = ranking.map((row) => row.lossCents);
  return {
    attempts: ranking.length,
    minimumRankedSamples: MIN_RANKED_ATTEMPTS,
    smallSample: isSmallRankedSample(ranking.length),
    bestLossCents: losses.reduce(
      (best, loss) => Math.min(best, loss),
      firstLoss,
    ),
    worstLossCents: losses.reduce(
      (worst, loss) => Math.max(worst, loss),
      firstLoss,
    ),
    medianLossCents: ranking.length === 0 ? 0 : median(losses),
  };
}
