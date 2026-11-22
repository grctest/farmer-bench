/**
 * Report-wiring probe: uses a real --seed 1 season manifest from the CLI,
 * then asks the report/leaderboard/rankability surfaces to rank it under
 * drift and bad-replacement conditions.
 */
import { readFile } from 'node:fs/promises';
import {
  buildSeasonLeaderboard,
  buildSeasonReport,
} from '../src/farmbench/season/reports.ts';
import { isRankable } from '../src/farmbench/runner/rankability.ts';
import type { AttemptManifest } from '../src/farmbench/season/orchestration.ts';

const bundle = JSON.parse(
  await readFile('data/seasons/~seed1/manifest.json', 'utf8'),
) as { attempts: AttemptManifest[] };
const real = bundle.attempts[0]!;

const rankable: AttemptManifest = {
  ...real,
  outcome: 'completed' as AttemptManifest['outcome'],
  failureClass: null,
  excludedFromRanking: false,
  score: { ...real.score, outcome: 'completed' } as AttemptManifest['score'],
};
const drifted: AttemptManifest = {
  ...rankable,
  runId: 'seed1:scripted-1:1:1:rules-v2',
  contentHash: 'rules-v2-content-hash',
  archiveDigest: 'rules-v2-archive-digest',
  modelKey: 'scripted-1',
};
const badReplacement: AttemptManifest = {
  ...rankable,
  runId: 'seed1:scripted-1:1:1:provider-failure-replacement',
  outcome: 'interrupted' as AttemptManifest['outcome'],
  failureClass: 'provider_failure' as AttemptManifest['failureClass'],
  excludedFromRanking: true,
  score: { ...real.score } as AttemptManifest['score'],
};

const out: Record<string, unknown> = {
  realAttempt: {
    runId: real.runId,
    outcome: real.outcome,
    failureClass: real.failureClass,
    excludedFromRanking: real.excludedFromRanking,
    keys: Object.keys(real).sort(),
    carriesProvenanceHash: Object.keys(real).some(
      (k) => k === 'rulesHash' || k === 'scoringHash' || k === 'catalogHash',
    ),
    carriesReplacementLink: Object.keys(real).some(
      (k) => k === 'replacementOfRunId' || k === 'replacedByRunId',
    ),
  },
  isRankableOriginal: isRankable(real),
  isRankableCompletedClone: isRankable(rankable),
  leaderboardRankable: attempt('leaderboardRankable', () =>
    buildSeasonLeaderboard([rankable]).entries.map((e) => ({
      model: e.modelKey,
      rank: e.rank,
      runCount: e.runCount,
    })),
  ),
  leaderboardDriftedTogether: attempt('leaderboardDriftedTogether', () =>
    buildSeasonLeaderboard([rankable, drifted], { includeExcluded: true })
      .entries.map((e) => ({
        model: e.modelKey,
        rank: e.rank,
        runCount: e.runCount,
      })),
  ),
  leaderboardBadReplacement: attempt('leaderboardBadReplacement', () =>
    buildSeasonLeaderboard([rankable, badReplacement], {
      includeExcluded: true,
    }).entries.map((e) => ({
      model: e.modelKey,
      rank: e.rank,
      runCount: e.runCount,
    })),
  ),
  reportBadReplacement: attempt('reportBadReplacement', () => {
    const report = buildSeasonReport([rankable, badReplacement]);
    return {
      leaderboardEntries: report.leaderboard?.entries.length ?? null,
      allAttemptsEntries: report.allAttemptsLeaderboard.entries.length,
      failures: report.failures,
      hasDriftField: Object.keys(report).some((k) =>
        k.toLowerCase().includes('drift'),
      ),
      hasRerunField: Object.keys(report).some((k) =>
        k.toLowerCase().includes('rerun'),
      ),
      hasReplacementField: Object.keys(report).some((k) =>
        k.toLowerCase().includes('replacement'),
      ),
      keys: Object.keys(report).sort(),
    };
  }),
};

function attempt(name: string, fn: () => unknown): unknown {
  try {
    return { name, ok: true, value: fn() };
  } catch (error) {
    return {
      name,
      ok: false,
      threw: error instanceof Error ? error.message : String(error),
    };
  }
}

console.log(JSON.stringify(out, null, 2));
