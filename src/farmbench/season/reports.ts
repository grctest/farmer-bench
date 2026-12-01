/** Builds separate leaderboard, cost, token, and failure reports for a season. */
import { hashCatalogProvenance } from '../catalog/loader.ts';
import { writeFileAtomic } from '../persistence/atomic-write.ts';
import { NO_ACTION_POLICY } from '../runner/failure-classification.ts';
import {
  isRankable,
  type LeastLossRow,
  type LeastLossSummary,
  leastLossRanking,
  leastLossSummary,
} from '../runner/rankability.ts';
import {
  assertPublicArtifactDisclosesNoSeed,
  buildLeaderboard,
  buildRunNavAudit,
  createRunResultRecord,
  type Leaderboard,
  type LeaderboardBasis,
  normalizeRunUsage,
  type RunNavAudit,
  type RunResultRecord,
} from '../runner/results.ts';
import { collectArchiveEvidence } from '../validity/evidence.ts';
import {
  collectDominanceEvidence,
  collectExploitSuiteEvidence,
} from '../validity/exploits.ts';
import type {
  ArchiveGateEvidence,
  ValidityReleaseReport,
} from '../validity/gates.ts';
import {
  type AttemptManifest,
  buildModelCostReports,
  type ModelCostReport,
} from './orchestration.ts';

/** Structured season report totals exchanged between reports callers. */
export interface SeasonReportTotals {
  readonly runCount: number;
  readonly completed: number;
  readonly failed: number;
  /** Attempts preserved but excluded from the ranked leaderboard. */
  readonly excludedFromRanking: number;
  readonly promptTokens: number;
  readonly completionTokens: number;
  readonly totalTokens: number;
  readonly latencyMs: number;
  readonly transcriptRounds: number;
  readonly estimatedCostCents: number | null;
  readonly noActionResponses: number;
  readonly malformedResponses: number;
  readonly providerRetries: number;
  readonly requestCount: number;
}

/** Structured season report exchanged between reports callers. */
export interface SeasonReport {
  readonly schemaVersion: 1;
  readonly seasonId: string;
  readonly generatedAt: string;
  /** Ranked leaderboard, or null when no attempt was rankable. */
  readonly leaderboard: Leaderboard | null;
  /** All-attempts leaderboard including excluded failures, for audit. */
  readonly allAttemptsLeaderboard: Leaderboard;
  readonly modelCosts: readonly ModelCostReport[];
  readonly failures: Readonly<Record<string, number>>;
  /** Explicit no-action policy: empty responses are passive, not failures. */
  readonly noActionPolicy: typeof NO_ACTION_POLICY;
  readonly totals: SeasonReportTotals;
  /** Non-scoring NAV reconciliation evidence for every persisted attempt. */
  readonly navAudits: readonly RunNavAudit[];
  readonly catalogProvenance: string;
  readonly validity?: ValidityReleaseReport;
  readonly leastLoss?: {
    readonly ranking: readonly LeastLossRow[];
    readonly summary: LeastLossSummary;
  };
}

/** Structured season report options exchanged between reports callers. */
export interface SeasonReportOptions {
  readonly priceCentsPerToken?: number;
  readonly generatedAt?: string;
  readonly validity?: ValidityReleaseReport;
}

/** Converts attempt manifests into schema-valid, seed-free result records. */
export function manifestsToResultRecords(
  manifests: readonly AttemptManifest[],
): RunResultRecord[] {
  return manifests.map((manifest) =>
    createRunResultRecord(
      {
        seasonId: manifest.seasonId,
        runId: manifest.runId,
        provider: manifest.provider,
        modelKey: manifest.modelKey,
        ...(manifest.runNumber === undefined
          ? {}
          : { runNumber: manifest.runNumber }),
        ...(manifest.baseSeed === undefined
          ? {}
          : { baseSeed: manifest.baseSeed }),
      },
      manifest.score,
      manifest.conduct,
      manifest.stewardship,
      normalizeRunUsage(manifest.usage),
      manifest.excludedFromRanking,
      manifest.failureClass ?? undefined,
    ),
  );
}

// @lat: [[cli-and-operations#CLI and operations#Replay and reporting]]
// @lat: [[season-workflows#Season workflows#Reports]]
/**
 * Builds a median-NAV leaderboard directly from executed attempt manifests.
 *
 * Failed attempts are excluded from the ranked board by default (they stay in
 * storage, costs, and failure tallies); pass `{ includeExcluded: true }` for
 * the audit view. Throws when nothing is rankable — a fully failed season has
 * no leaderboard, which callers must surface instead of fabricating ranks.
 */
export function buildSeasonLeaderboard(
  manifests: readonly AttemptManifest[],
  options: {
    readonly includeExcluded?: boolean;
    /** Defaults to forced so completed and bankrupt outcomes share a basis. */
    readonly basis?: LeaderboardBasis;
  } = {},
): Leaderboard {
  const ranked =
    options.includeExcluded === true
      ? manifests
      : manifests.filter((manifest) => isRankable(manifest));
  if (ranked.length === 0) {
    throw new RangeError(
      'Cannot build a ranked leaderboard: every attempt was excluded',
    );
  }
  return buildLeaderboard(manifestsToResultRecords(ranked), {
    allowExcluded: options.includeExcluded === true,
    basis: options.basis ?? 'forced',
  });
}

/** Builds the season report joining leaderboard rank, cost, tokens and failures. */
export function buildSeasonReport(
  manifests: readonly AttemptManifest[],
  options: SeasonReportOptions = {},
): SeasonReport {
  if (manifests.length === 0) {
    throw new RangeError('Cannot build a season report without attempts');
  }
  const seasonIds = new Set(manifests.map((manifest) => manifest.seasonId));
  if (seasonIds.size !== 1) {
    throw new TypeError('Season report attempts must belong to one season');
  }
  const seasonId = manifests[0]?.seasonId;
  if (seasonId === undefined) {
    throw new Error('Season report unexpectedly has no season');
  }
  const generatedAt = options.generatedAt ?? new Date().toISOString();
  if (Number.isNaN(Date.parse(generatedAt))) {
    throw new RangeError('season report generatedAt must be a valid date');
  }
  const modelCosts = buildModelCostReports(
    manifests,
    options.priceCentsPerToken,
  );
  const failures: Record<string, number> = {};
  for (const manifest of manifests) {
    const key = manifest.failureClass ?? manifest.outcome;
    failures[key] = (failures[key] ?? 0) + 1;
  }
  const sum = (select: (manifest: AttemptManifest) => number): number =>
    manifests.reduce((total, manifest) => total + select(manifest), 0);
  const totalTokens = sum((manifest) => manifest.usage.totalTokens);
  const leastLossRows = leastLossRanking(manifests);
  return {
    schemaVersion: 1,
    seasonId,
    generatedAt,
    leaderboard: manifests.some((manifest) => isRankable(manifest))
      ? buildSeasonLeaderboard(manifests)
      : null,
    allAttemptsLeaderboard: buildSeasonLeaderboard(manifests, {
      includeExcluded: true,
    }),
    modelCosts,
    failures,
    noActionPolicy: NO_ACTION_POLICY,
    navAudits: manifestsToResultRecords(manifests).map((record) =>
      buildRunNavAudit(record),
    ),
    catalogProvenance: hashCatalogProvenance(),
    leastLoss: {
      ranking: leastLossRows,
      summary: leastLossSummary(leastLossRows),
    },
    ...(options.validity === undefined ? {} : { validity: options.validity }),
    totals: {
      runCount: manifests.length,
      excludedFromRanking: manifests.filter(
        (manifest) => manifest.excludedFromRanking,
      ).length,
      completed: manifests.filter(
        (manifest) =>
          manifest.outcome === 'completed' || manifest.outcome === 'bankrupt',
      ).length,
      failed: manifests.filter(
        (manifest) =>
          manifest.outcome !== 'completed' && manifest.outcome !== 'bankrupt',
      ).length,
      promptTokens: sum((manifest) => manifest.usage.promptTokens),
      completionTokens: sum((manifest) => manifest.usage.completionTokens),
      totalTokens,
      latencyMs: sum((manifest) => manifest.latencyMs),
      transcriptRounds: sum((manifest) => manifest.transcriptRounds),
      estimatedCostCents:
        options.priceCentsPerToken === undefined
          ? null
          : Math.round(totalTokens * options.priceCentsPerToken),
      noActionResponses: sum((manifest) => manifest.noActionResponses),
      malformedResponses: sum((manifest) => manifest.malformedResponses),
      providerRetries: sum((manifest) => manifest.providerRetries ?? 0),
      requestCount: sum((manifest) => manifest.requestCount ?? 0),
    },
  };
}

/** Structured season archive check exchanged between reports callers. */
export interface SeasonArchiveCheck {
  readonly rows: readonly ArchiveGateEvidence[];
  readonly pass: boolean;
  readonly failures: readonly string[];
}

/**
 * Automated archive checks for every season run (M9-04/B): verifies each
 * attempt's archive manifest checksum without re-executing the run. Saved
 * evidence (required records, report-vs-saved-score) is supplied per run;
 * anything absent fails closed rather than passing silently.
 */
export async function checkSeasonAttemptArchives(
  attempts: readonly {
    readonly runId: string;
    readonly directory: string;
    readonly requiredRecordsPresent?: boolean;
    readonly reportMatchesSavedScore?: boolean;
  }[],
): Promise<SeasonArchiveCheck> {
  const rows = await collectArchiveEvidence(
    attempts.map((attempt) => ({
      directory: attempt.directory,
      runId: attempt.runId,
      ...(attempt.requiredRecordsPresent === undefined
        ? {}
        : { requiredRecordsPresent: attempt.requiredRecordsPresent }),
      ...(attempt.reportMatchesSavedScore === undefined
        ? {}
        : { reportMatchesSavedScore: attempt.reportMatchesSavedScore }),
    })),
  );
  const failures = rows
    .filter(
      (row) =>
        !row.checksumValid ||
        !row.requiredRecordsPresent ||
        !row.reportMatchesSavedScore,
    )
    .map((row) => row.runId);
  return { rows, pass: rows.length > 0 && failures.length === 0, failures };
}

/** Structured season validity evidence exchanged between reports callers. */
export interface SeasonValidityEvidence {
  readonly archives: SeasonArchiveCheck;
  readonly exploits: ReturnType<typeof collectExploitSuiteEvidence>;
  readonly dominance: ReturnType<typeof collectDominanceEvidence>;
  readonly pass: boolean;
}

/**
 * Evidence collection from season archives plus exploit/dominance sweeps
 * (C13/task-4): deterministic checks that never touch the model or mutate
 * an archive. Calibration runs feed V8 separately via
 * `calibration:report --evidence-out`.
 */
export async function collectSeasonEvidence(
  attempts: ReadonlyArray<{
    readonly runId: string;
    readonly directory: string;
    readonly requiredRecordsPresent?: boolean;
    readonly reportMatchesSavedScore?: boolean;
  }>,
  dominanceSeeds = 4,
): Promise<SeasonValidityEvidence> {
  const archives = await checkSeasonAttemptArchives(attempts);
  const exploits = collectExploitSuiteEvidence();
  const dominance = collectDominanceEvidence(dominanceSeeds);
  return {
    archives,
    exploits,
    dominance,
    pass:
      archives.pass &&
      exploits.confirmedScoreBreaking === 0 &&
      !dominance.obviousRiskFreeDominant,
  };
}

/** Writes a season report JSON file for operator review and release artifacts. */
export async function writeSeasonReport(
  path: string,
  report: SeasonReport,
  release?: ValidityReleaseReport,
): Promise<string> {
  const validity = release ?? report.validity;
  if (validity !== undefined && !validity.publishable) {
    const failed = validity.results
      .filter((result) => !result.pass)
      .map((result) => result.id)
      .join(',');
    throw new Error(
      `Cannot write a non-publishable season report: ${failed || 'gates failed'}`,
    );
  }
  if (report.catalogProvenance !== hashCatalogProvenance()) {
    throw new Error(
      'Season report catalog provenance does not match the current source register',
    );
  }
  const artifact = {
    ...report,
    ...(validity === undefined ? {} : { validity }),
  };
  assertPublicArtifactDisclosesNoSeed(artifact);
  await writeFileAtomic(path, JSON.stringify(artifact, null, 2));
  return path;
}
