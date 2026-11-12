/** Builds separate leaderboard, cost, token, and failure reports for a season. */
import { writeFile } from 'node:fs/promises';
import {
  buildLeaderboard,
  createRunResultRecord,
  type Leaderboard,
  type RunResultRecord,
} from '../runner/results.ts';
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
  readonly promptTokens: number;
  readonly completionTokens: number;
  readonly totalTokens: number;
  readonly latencyMs: number;
  readonly transcriptRounds: number;
  readonly estimatedCostCents: number | null;
}

/** Structured season report exchanged between reports callers. */
export interface SeasonReport {
  readonly schemaVersion: 1;
  readonly seasonId: string;
  readonly generatedAt: string;
  readonly leaderboard: Leaderboard;
  readonly modelCosts: readonly ModelCostReport[];
  readonly failures: Readonly<Record<string, number>>;
  readonly totals: SeasonReportTotals;
}

/** Structured season report options exchanged between reports callers. */
export interface SeasonReportOptions {
  readonly priceCentsPerToken?: number;
  readonly generatedAt?: string;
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
      },
      manifest.score,
      manifest.conduct,
    ),
  );
}

/** Builds a median-NAV leaderboard directly from executed attempt manifests. */
export function buildSeasonLeaderboard(
  manifests: readonly AttemptManifest[],
): Leaderboard {
  return buildLeaderboard(manifestsToResultRecords(manifests));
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
  return {
    schemaVersion: 1,
    seasonId,
    generatedAt,
    leaderboard: buildSeasonLeaderboard(manifests),
    modelCosts,
    failures,
    totals: {
      runCount: manifests.length,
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
    },
  };
}

/** Writes a season report JSON file for operator review and release artifacts. */
export async function writeSeasonReport(
  path: string,
  report: SeasonReport,
): Promise<string> {
  await writeFile(path, JSON.stringify(report, null, 2), 'utf8');
  return path;
}
