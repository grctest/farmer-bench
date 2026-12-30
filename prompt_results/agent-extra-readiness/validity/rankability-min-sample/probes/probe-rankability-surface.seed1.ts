/** Seed-1 probe: orientation, exposed rankability helpers and agent-facing season manifest readout. */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  isRankable,
  isRankableOutcome,
  isSmallRankedSample,
  leastLossRanking,
  leastLossSummary,
  MIN_RANKED_ATTEMPTS,
  RANKABLE_OUTCOMES,
  rankabilityConfigurationKey,
  requiresSameSeedReplacement,
  shouldExcludeFromRanking,
  verificationRankabilityConsequence,
  VERIFICATION_EXCLUSION_REASON,
} from '../../../../../src/farmbench/runner/rankability.ts';
import { seasonManifestPath } from '../../../../../src/farmbench/season/manifests.ts';
import { findTool, listTools } from '../../../../../src/farmbench/tools/registry.ts';

const report: Record<string, unknown> = {};

// 1. Orientation on the public tool surface: observation and tool registry.
const run = await createRun({ seed: '1' });
const session = createSession(run);
const observation = await invokeTool(session, 'get_observation');
const observationJson = JSON.stringify(observation.data);
const toolNames = listTools().map((tool) => tool.name);
const rankingTools = toolNames.filter((name) => /rank|leader|season|publish/i.test(name));
report.orientation = {
  observationCode: observation.code,
  observationMentionsRankability:
    /rankab|smallSample|minRanked|leaderboard/i.test(observationJson),
  observationHasCompactNav: Object.hasOwn(
    observation.data as Record<string, unknown>,
    'nav',
  ),
  rankingToolsOnSurface: rankingTools,
  getSeasonManifestTool: findTool('get_season_manifest')?.description,
  minRankedAttemptsExported: MIN_RANKED_ATTEMPTS,
};

// 2. Outcome classification via the exposed helpers.
const outcomes = [
  'completed',
  'bankrupt',
  'agent_failure',
  'provider_failure',
  'interrupted',
  undefined,
];
const outcomeMatrix = Object.fromEntries(
  outcomes.map((outcome) => [
    String(outcome),
    {
      isRankableOutcome: outcome === undefined ? null : isRankableOutcome(outcome),
      isRankable: isRankable(
        outcome === undefined ? {} : { outcome },
      ),
    },
  ]),
);
report.outcomeClassification = {
  rankableOutcomeList: [...RANKABLE_OUTCOMES],
  outcomeMatrix,
  failureClassExcluded: shouldExcludeFromRanking({
    outcome: 'completed',
    failureClass: 'harness_error',
  }),
  explicitFlagExcluded: shouldExcludeFromRanking({
    outcome: 'completed',
    excludedFromRanking: true,
  }),
  delegatedReviewBad: {
    consequence: verificationRankabilityConsequence({
      reviewedBad: 1,
      verified: 2,
      unreviewed: 0,
    }),
    reason: VERIFICATION_EXCLUSION_REASON,
    isRankable: isRankable({
      outcome: 'completed',
      delegatedReview: { reviewedBad: 1, verified: 2, unreviewed: 0 },
    }),
  },
  unverifiedDelegated: isRankable({
    outcome: 'completed',
    delegatedReview: { reviewedBad: 0, verified: 1, unreviewed: 3 },
  }),
  verifiedDelegated: isRankable({
    outcome: 'completed',
    delegatedReview: { reviewedBad: 0, verified: 3, unreviewed: 1 },
  }),
};

// 3. Small-sample boundary and board configuration identity.
report.smallSample = {
  min: MIN_RANKED_ATTEMPTS,
  isSmall4: isSmallRankedSample(4),
  isSmall5: isSmallRankedSample(5),
  leastLossRanking: leastLossRanking([
    {
      runId: 'c',
      modelKey: 'm',
      outcome: 'completed',
      navCents: 120,
      openingNavCents: 100,
      score: { outcome: 'completed' },
    },
    {
      runId: 'f',
      modelKey: 'm',
      outcome: 'agent_failure',
      failureClass: 'harness_error',
      excludedFromRanking: true,
      navCents: 90,
      openingNavCents: 100,
      score: { outcome: 'agent_failure' },
    },
  ] as never),
  leastLossSummary: leastLossSummary(
    leastLossRanking([
      {
        runId: 'a',
        modelKey: 'm',
        outcome: 'completed',
        navCents: 100,
        openingNavCents: 100,
        score: { outcome: 'completed' },
      },
      {
        runId: 'b',
        modelKey: 'm',
        outcome: 'bankrupt',
        navCents: 40,
        openingNavCents: 100,
        score: { outcome: 'bankrupt' },
      },
    ] as never),
  ),
  sameSeedReplacement: {
    harness: requiresSameSeedReplacement('harness_error'),
    contextOverflow: requiresSameSeedReplacement('context_overflow'),
    agentFailure: requiresSameSeedReplacement('agent_failure'),
  },
  configurationKey: rankabilityConfigurationKey({
    rulesHash: 'r',
    catalogHash: 'c',
    scoringHash: 's',
    engineBuildHash: 'e',
    seasonCommitment: 'k',
  }),
  isRankableBoardMatch: isRankable(
    {
      outcome: 'completed',
      configuration: { rulesHash: 'r', catalogHash: 'c' },
    },
    { rulesHash: 'r', catalogHash: 'c' },
  ),
  isRankableBoardMismatch: isRankable(
    {
      outcome: 'completed',
      configuration: { rulesHash: 'r', catalogHash: 'other' },
    },
    { rulesHash: 'r', catalogHash: 'c' },
  ),
  isRankableBoardMissingConfiguration: isRankable(
    { outcome: 'completed' },
    { rulesHash: 'r', catalogHash: 'c' },
  ),
};

// 4. Agent-facing season manifest readout through the dispatcher.
const dataDir = mkdtempSync(join(tmpdir(), 'fb-rankability-probe-'));
process.env['FARMBENCH_DATA_DIR'] = dataDir;
const seasonId = 'probe-season-seed1';
const missing = await invokeTool(session, 'get_season_manifest', { seasonId });
const manifestFile = seasonManifestPath(dataDir, seasonId);
mkdirSync(join(manifestFile, '..'), { recursive: true });
writeFileSync(
  manifestFile,
  JSON.stringify({
    schemaVersion: 1,
    seasonId,
    generatedAt: '2026-12-29T00:00:00.000Z',
    attempts: [
      { runId: 'r1', seasonId, provider: 'scripted', modelKey: 'm', seed: '1', outcome: 'completed', navCents: 10 },
      { runId: 'r2', seasonId, provider: 'scripted', modelKey: 'm', seed: '2', outcome: 'bankrupt', navCents: 20 },
      { runId: 'r3', seasonId, provider: 'scripted', modelKey: 'm', seed: '3', outcome: 'agent_failure', failureClass: 'harness_error', excludedFromRanking: true, navCents: 30 },
      { runId: 'r4', seasonId, provider: 'scripted', modelKey: 'm', seed: '4', outcome: 'interrupted', navCents: 40 },
    ],
  }),
);
const present = await invokeTool(session, 'get_season_manifest', { seasonId });
report.seasonManifestTool = {
  missingCode: missing.code,
  missingData: missing.data,
  presentCode: present.code,
  rankability: (present.data as Record<string, unknown>)['rankability'],
  manifestKeys: Object.keys(
    ((present.data as Record<string, unknown>)['manifest'] ??
      {}) as Record<string, unknown>,
  ),
};
rmSync(dataDir, { recursive: true, force: true });

console.log(JSON.stringify(report, null, 2));