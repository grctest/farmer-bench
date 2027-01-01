/** Plans and closes shared-seed model seasons without reseeding failed attempts. */
import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
import { canonicalHash } from '../core/canonical.ts';
import type { FailureClass } from '../runner/failure-classification.ts';
import { PILOT_OFFICIAL_N } from './pilot.ts';

// @lat: [[season-workflows#Season workflows#Planning]]
/** Shared season horizon days constant used across manager calculations. */
export const SEASON_HORIZON_DAYS = DAYS_PER_CROP_YEAR;

export interface SeasonRunCountOptions {
  readonly runs?: number;
  readonly runCount?: number;
}

export interface SeasonRunCountSettings {
  readonly runs?: number;
}

export interface SeasonRunCountResolution {
  readonly runCount: number;
  readonly warning: string | null;
}

// @lat: [[cli-commands#CLI commands#Leaderboard and reports]]
export function resolveSeasonRunCount(
  options: SeasonRunCountOptions,
  settings: object,
): SeasonRunCountResolution {
  const configuredRuns =
    'runs' in settings && typeof settings.runs === 'number'
      ? settings.runs
      : undefined;
  // Default to the official pilot N so a default season clears the
  // publication gate instead of executing fully and then throwing.
  const runCount =
    options.runs ?? options.runCount ?? configuredRuns ?? PILOT_OFFICIAL_N;
  const warning =
    runCount < PILOT_OFFICIAL_N
      ? `Season run count ${runCount} is below the official pilot N=${PILOT_OFFICIAL_N}; pass --runs ${PILOT_OFFICIAL_N} for a publishable season.`
      : null;
  return { runCount, warning };
}

/** Declared attempts only move forward; finished attempts are never restarted. */
export type SeasonAttemptStatus =
  | 'declared'
  | 'started'
  | 'completed'
  | 'failed';

/** Named season failure class variant used across manager. */
export type SeasonFailureClass = FailureClass;

export interface SeasonSeedCommitmentSideBand {
  readonly digest: string;
  readonly scheme: string;
  readonly kind: string;
  readonly saltPresent: boolean;
  readonly saltDigest: string;
}

/** Structured season seed set exchanged between manager callers. */
export interface SeasonSeedSet {
  readonly seasonId: string;
  readonly seeds: readonly string[];
  readonly committedAtIso: string;
  readonly fingerprint: string;
  readonly commitmentMetadata?: SeasonSeedCommitmentSideBand;
}

/** Structured season model attempt exchanged between manager callers. */
export interface SeasonModelAttempt {
  readonly runId: string;
  readonly seasonId: string;
  readonly modelKey: string;
  readonly seed: string;
  /** Committed base seed before replicate derivation. */
  readonly baseSeed?: string;
  readonly seedIndex: number;
  readonly runNumber: number;
  readonly status: SeasonAttemptStatus;
  readonly failureClass?: SeasonFailureClass;
  readonly archivePath?: string;
  readonly replacementOfRunId?: string;
  readonly replacedByRunId?: string;
}

/** Structured season closure summary exchanged between manager callers. */
export interface SeasonClosureSummary {
  readonly completed: number;
  readonly failed: number;
  readonly replaced: number;
  readonly archived: number;
  /**
   * Sealed content binding: canonical hash over per-attempt archive content
   * hashes (or archive paths when no content reader is supplied).
   */
  readonly archiveSeal: string;
  /** Per-attempt archive content hash keyed by run id. */
  readonly archiveContentHashes: Readonly<Record<string, string>>;
}

// @lat: [[season-workflows#Season workflows#Cost and closure reporting]]
/** Freezes a season seed set and produces its content fingerprint. */
export function commitSeasonSeedSet(input: {
  readonly seasonId: string;
  readonly seeds: readonly string[];
  readonly committedAtIso: string;
}): SeasonSeedSet {
  assertNonBlankText(input.seasonId, 'season ID');
  assertNonBlankText(input.committedAtIso, 'commitment timestamp');
  const seeds = validateSeedSet(input.seeds);
  return {
    seasonId: input.seasonId,
    seeds,
    committedAtIso: input.committedAtIso,
    fingerprint: canonicalHash({ seasonId: input.seasonId, seeds }),
  };
}

// @lat: [[unit-scoring#Scoring unit tests#bankruptcy is authoritative for the terminal basis]]
/** Expands every model over every committed seed in a stable, declared order. */
export function planSeasonAttempts(input: {
  readonly seasonId: string;
  readonly seeds: readonly string[];
  readonly modelKeys: readonly string[];
  readonly runCount: number;
}): readonly SeasonModelAttempt[] {
  assertNonBlankText(input.seasonId, 'season ID');
  const seeds = validateSeedSet(input.seeds);
  const modelKeys = validateModelKeys(input.modelKeys);
  if (
    !Number.isSafeInteger(input.runCount) ||
    input.runCount < 1 ||
    input.runCount > 101
  ) {
    throw new RangeError('season run count must be an integer from 1 to 101');
  }
  const attempts: SeasonModelAttempt[] = [];
  for (const modelKey of modelKeys) {
    seeds.forEach((seed, seedIndex) => {
      for (let runNumber = 1; runNumber <= input.runCount; runNumber += 1) {
        attempts.push({
          runId: `${input.seasonId}:${modelKey}:${seed}:${runNumber}`,
          seasonId: input.seasonId,
          modelKey,
          seed: effectiveSeedFor(seed, runNumber),
          baseSeed: seed,
          seedIndex,
          runNumber,
          status: 'declared',
        });
      }
    });
  }
  return attempts;
}

/**
 * Derives a distinct environment seed for each replicate while keeping the
 * same effective seed set across models. Run 1 preserves the committed seed.
 */
export function effectiveSeedFor(baseSeed: string, runNumber: number): string {
  if (!Number.isSafeInteger(runNumber) || runNumber < 1) {
    throw new RangeError('run number must be a positive safe integer');
  }
  if (runNumber === 1) return baseSeed;
  return `${baseSeed}:replicate:${runNumber}`;
}

/** Confirms that runners cannot reseed or reroll a committed attempt set. */
export function assertCommonSeasonSeedSet(
  previousSeeds: readonly string[],
  nextSeeds: readonly string[],
): void {
  if (
    previousSeeds.length !== nextSeeds.length ||
    previousSeeds.some((seed, index) => {
      const next = nextSeeds[index];
      return next === undefined || seed !== next;
    })
  ) {
    throw new Error(
      'Season attempts cannot reseed, reroll, or reorder a committed seed set.',
    );
  }
}

// @lat: [[season-workflows#Season workflows#Manifests and sealing]]
/** Starts one declared attempt; started, finished, and unknown attempts fail. */
export function startSeasonAttempt(
  attempts: readonly SeasonModelAttempt[],
  runId: string,
): readonly SeasonModelAttempt[] {
  return updateAttempt(attempts, runId, (attempt) => {
    if (attempt.status !== 'declared') {
      throw new Error(
        `Season attempt ${runId} cannot start from status ${attempt.status}.`,
      );
    }
    return { ...attempt, status: 'started' };
  });
}

/** Attaches an archive path without implying that the attempt was rerun. */
export function archiveSeasonAttempt(
  attempts: readonly SeasonModelAttempt[],
  runId: string,
  archivePath: string,
): readonly SeasonModelAttempt[] {
  assertNonBlankText(archivePath, 'archive path');
  return updateAttempt(attempts, runId, (attempt) => {
    if (
      attempt.archivePath !== undefined &&
      attempt.archivePath !== archivePath
    ) {
      throw new Error(`Season attempt ${runId} already has an archive.`);
    }
    return { ...attempt, archivePath };
  });
}

/** Completes one started attempt after its archive path has been retained. */
export function completeSeasonAttempt(
  attempts: readonly SeasonModelAttempt[],
  runId: string,
  archivePath: string,
): readonly SeasonModelAttempt[] {
  assertNonBlankText(archivePath, 'archive path');
  return updateAttempt(attempts, runId, (attempt) => {
    if (attempt.status !== 'started') {
      throw new Error(
        `Season attempt ${runId} cannot complete from status ${attempt.status}.`,
      );
    }
    if (attempt.failureClass !== undefined) {
      throw new Error(`Season attempt ${runId} already recorded a failure.`);
    }
    if (
      attempt.archivePath !== undefined &&
      attempt.archivePath !== archivePath
    ) {
      throw new Error(`Season attempt ${runId} already has an archive.`);
    }
    return { ...attempt, status: 'completed', archivePath };
  });
}

/** Records a stop-point failure; provider and model failures are never resumed. */
export function failSeasonAttempt(
  attempts: readonly SeasonModelAttempt[],
  runId: string,
  failureClass: SeasonFailureClass,
  archivePath: string,
): readonly SeasonModelAttempt[] {
  assertNonBlankText(archivePath, 'archive path');
  return updateAttempt(attempts, runId, (attempt) => {
    if (attempt.status !== 'started') {
      throw new Error(
        `Season attempt ${runId} cannot fail from status ${attempt.status}.`,
      );
    }
    if (
      attempt.archivePath !== undefined &&
      attempt.archivePath !== archivePath
    ) {
      throw new Error(`Season attempt ${runId} already has an archive.`);
    }
    return {
      ...attempt,
      status: 'failed',
      failureClass,
      archivePath,
    };
  });
}

/**
 * Declares the same-seed replacement for one archived harness failure.
 * Only harness errors are replaceable, and the original seed is preserved.
 */
export function replaceHarnessFailedAttempt(
  attempts: readonly SeasonModelAttempt[],
  failedRunId: string,
  replacementRunId: string,
): readonly SeasonModelAttempt[] {
  assertNonBlankText(replacementRunId, 'replacement run ID');
  let replacement: SeasonModelAttempt | undefined;
  const updated = updateAttempt(attempts, failedRunId, (attempt) => {
    if (
      attempt.status !== 'failed' ||
      attempt.failureClass !== 'harness_error'
    ) {
      const replaceable = attempts
        .filter(
          (candidate) =>
            candidate.status === 'failed' &&
            candidate.failureClass === 'harness_error' &&
            candidate.archivePath !== undefined &&
            candidate.replacedByRunId === undefined,
        )
        .map((candidate) => candidate.runId);
      throw new Error(
        `Only an archived harness_error attempt can be replaced: ${failedRunId} is ${attempt.status}${attempt.failureClass === undefined ? '' : ` (${attempt.failureClass})`}. ${
          replaceable.length === 0
            ? 'No attempt is currently replaceable.'
            : `Replaceable attempts: ${replaceable.join(', ')}.`
        }`,
      );
    }
    if (attempt.archivePath === undefined) {
      throw new Error(
        `A harness failure cannot be replaced before its transcript is archived: ${failedRunId}.`,
      );
    }
    if (attempt.replacedByRunId !== undefined) {
      throw new Error(`Season attempt ${failedRunId} was already replaced.`);
    }
    if (
      attempts.some(
        (candidate) =>
          candidate.runId === replacementRunId ||
          candidate.replacementOfRunId === failedRunId,
      )
    ) {
      throw new Error(
        `Replacement run ${replacementRunId} already exists for ${failedRunId}.`,
      );
    }
    return { ...attempt, replacedByRunId: replacementRunId };
  });
  for (const attempt of updated) {
    if (attempt.runId === failedRunId) {
      replacement = {
        runId: replacementRunId,
        seasonId: attempt.seasonId,
        modelKey: attempt.modelKey,
        seed: attempt.seed,
        ...(attempt.baseSeed === undefined
          ? {}
          : { baseSeed: attempt.baseSeed }),
        seedIndex: attempt.seedIndex,
        runNumber: attempt.runNumber,
        status: 'declared',
        replacementOfRunId: failedRunId,
      };
    }
  }
  if (replacement === undefined) {
    throw new Error(`Season attempt ${failedRunId} was not found.`);
  }
  return [...updated, replacement];
}

/**
 * Seals one attempt's archive content into the season manifest binding.
 * The content reader is supplied by the close path (sync file read); the
 * hash itself is the canonical content hash, never the path.
 */
export function seasonArchiveContentHash(archiveContent: string): string {
  return canonicalHash({ archiveContent });
}

/** Binds every attempt archive path to its content hash at close. */
export function sealSeasonArchives(
  attempts: readonly SeasonModelAttempt[],
  readArchiveContent?: (archivePath: string) => string,
): {
  readonly archiveSeal: string;
  readonly archiveContentHashes: Readonly<Record<string, string>>;
} {
  const hashes: Record<string, string> = {};
  for (const attempt of attempts) {
    if (attempt.archivePath === undefined) continue;
    hashes[attempt.runId] =
      readArchiveContent === undefined
        ? canonicalHash({ archivePath: attempt.archivePath })
        : seasonArchiveContentHash(readArchiveContent(attempt.archivePath));
  }
  const seal = canonicalHash(
    Object.keys(hashes)
      .sort()
      .map((runId) => ({ runId, hash: hashes[runId] })),
  );
  return { archiveSeal: seal, archiveContentHashes: hashes };
}

/** Validates season closure without permitting hidden reseeds or resumes. */
export function assertSeasonCloseable(
  attempts: readonly SeasonModelAttempt[],
  readArchiveContent?: (archivePath: string) => string,
  archiveExists?: (archivePath: string) => boolean,
): SeasonClosureSummary {
  const summary: {
    completed: number;
    failed: number;
    replaced: number;
    archived: number;
  } = { completed: 0, failed: 0, replaced: 0, archived: 0 };
  const byRunId = new Map(attempts.map((attempt) => [attempt.runId, attempt]));
  for (const attempt of attempts) {
    if (attempt.archivePath !== undefined) {
      if (archiveExists !== undefined && !archiveExists(attempt.archivePath)) {
        throw new Error(
          `Season attempt ${attempt.runId} cannot close: archive ${attempt.archivePath} does not exist.`,
        );
      }
      summary.archived += 1;
    }
    if (attempt.status === 'completed') {
      if (attempt.archivePath === undefined) {
        throw new Error(
          `Season attempt ${attempt.runId} cannot close without an archive.`,
        );
      }
      summary.completed += 1;
    } else if (attempt.status === 'failed') {
      if (
        attempt.failureClass === undefined ||
        attempt.archivePath === undefined
      ) {
        throw new Error(
          `Season attempt ${attempt.runId} cannot close without a classified archived failure.`,
        );
      }
      summary.failed += 1;
      // One replacement per harness failure: a replacement's own failure ends
      // the chain (it stays non-rankable) instead of demanding a replacement
      // forever.
      if (
        attempt.failureClass === 'harness_error' &&
        attempt.replacementOfRunId === undefined
      ) {
        const replacementRunId = attempt.replacedByRunId;
        const replacement =
          replacementRunId === undefined
            ? undefined
            : byRunId.get(replacementRunId);
        if (
          replacement === undefined ||
          replacement.modelKey !== attempt.modelKey ||
          replacement.seed !== attempt.seed ||
          replacement.replacementOfRunId !== attempt.runId ||
          replacement.status === 'declared'
        ) {
          throw new Error(
            `Harness failure ${attempt.runId} requires a started or finished same-seed replacement.`,
          );
        }
        summary.replaced += 1;
      }
    } else {
      throw new Error(
        `Season attempt ${attempt.runId} cannot close from status ${attempt.status}.`,
      );
    }
  }
  const seal = sealSeasonArchives(attempts, readArchiveContent);
  return { ...summary, ...seal };
}

/** Update attempt. */
function updateAttempt(
  attempts: readonly SeasonModelAttempt[],
  runId: string,
  update: (attempt: SeasonModelAttempt) => SeasonModelAttempt,
): readonly SeasonModelAttempt[] {
  assertNonBlankText(runId, 'run ID');
  const index = attempts.findIndex((attempt) => attempt.runId === runId);
  const attempt = attempts[index];
  if (attempt === undefined || index < 0) {
    throw new Error(`Season attempt ${runId} is not declared.`);
  }
  return attempts.map((candidate, candidateIndex) =>
    candidateIndex === index ? update(candidate) : candidate,
  );
}

/** Validate seed set. */
function validateSeedSet(seeds: readonly string[]): string[] {
  if (seeds.length === 0) {
    throw new RangeError('a season requires at least one seed');
  }
  const unique = new Set<string>();
  for (const seed of seeds) {
    assertNonBlankText(seed, 'seed');
    if (unique.has(seed)) {
      throw new Error(`Season seed set contains duplicate seed ${seed}.`);
    }
    unique.add(seed);
  }
  return [...unique];
}

/** Validate model keys. */
function validateModelKeys(modelKeys: readonly string[]): string[] {
  if (modelKeys.length === 0) {
    throw new RangeError('a season requires at least one model');
  }
  const unique = new Set<string>();
  for (const modelKey of modelKeys) {
    assertNonBlankText(modelKey, 'model key');
    if (unique.has(modelKey)) {
      throw new Error(`Season models contain duplicate key ${modelKey}.`);
    }
    unique.add(modelKey);
  }
  return [...unique];
}

/** Assert non blank text. */
function assertNonBlankText(value: string, label: string): void {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new RangeError(`${label} must be a non-empty string`);
  }
}

/**
 * Commits the effective per-attempt seed set (base seed + replicate index),
 * not just the raw base seeds. V1 fairness evidence uses this commitment.
 */
export function commitEffectiveSeedSet(input: {
  readonly attempts: readonly SeasonModelAttempt[];
  readonly committedAtIso: string;
}): SeasonSeedSet {
  assertNonBlankText(input.committedAtIso, 'commitment timestamp');
  if (input.attempts.length === 0) {
    throw new RangeError('an effective seed set requires at least one attempt');
  }
  const seasonId = input.attempts[0]?.seasonId;
  if (seasonId === undefined) {
    throw new RangeError('effective seed set requires a season ID');
  }
  const seeds = [
    ...new Set(input.attempts.map((attempt) => attempt.seed)),
  ].sort();
  return {
    seasonId,
    seeds,
    committedAtIso: input.committedAtIso,
    fingerprint: canonicalHash({
      domain: 'farmbench-effective-seed-set-v1',
      seasonId,
      attempts: input.attempts
        .map((attempt) => ({
          modelKey: attempt.modelKey,
          seedIndex: attempt.seedIndex,
          runNumber: attempt.runNumber,
          seed: attempt.seed,
        }))
        .sort((left, right) =>
          left.modelKey < right.modelKey
            ? -1
            : left.modelKey > right.modelKey
              ? 1
              : left.seedIndex !== right.seedIndex
                ? left.seedIndex - right.seedIndex
                : left.runNumber - right.runNumber,
        ),
    }),
  };
}
