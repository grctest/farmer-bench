/** Seed-1 probe: exclusion on the leaderboard, small-sample block, same-seed replacement counting, V10 gate. */
import {
  buildLeaderboard,
  createRunResultRecord,
  type RunResultRecord,
} from '../../../../../src/farmbench/runner/results.ts';
import { buildSeasonLeaderboard, buildSeasonReport } from '../../../../../src/farmbench/season/reports.ts';
import { planSeasonAttempts } from '../../../../../src/farmbench/season/manager.ts';
import { evaluateValidityGates } from '../../../../../src/farmbench/validity/gates.ts';

const report: Record<string, unknown> = {};

function nav(total: number): Record<string, number> {
  return {
    cash: total,
    inventory: 0,
    machinery: 0,
    structures: 0,
    livestock: 0,
    apiary: 0,
    weanedHeadPremium: 0,
    growingCrops: 0,
    perennialStands: 0,
    land: 0,
    receivables: 0,
    prepaidExpenses: 0,
    coopEquity: 0,
    automationAssets: 0,
    sensors: 0,
    waterRights: 0,
    margin: 0,
    ecosystemCredits: 0,
    ecosystemCreditsNavCents: 0,
    environmentalQuality: 0,
    certificationNavCents: 0,
    infrastructureAssetNavCents: 0,
    manureFacilityNavCents: 0,
    complianceLiabilityNavCents: 0,
    landEnterpriseReceivable: 0,
    leaseRentLiability: 0,
    termLoanDebt: 0,
    debt: 0,
    obligations: 0,
    total,
  };
}

function scoreFor(outcome: 'completed' | 'bankrupt' | 'agent_failure', terminal: number) {
  return {
    opening: nav(1000),
    terminal: nav(terminal),
    profitCents: terminal - 1000,
    profitable: terminal - 1000 > 0,
    outcome,
    openingBases: { holding: nav(1000), forced: nav(1000) },
    terminalBases: { holding: nav(terminal), forced: nav(terminal) },
  } as never;
}

function resultRecord(
  runId: string,
  outcome: 'completed' | 'bankrupt' | 'agent_failure',
  terminal: number,
  baseSeed: string,
  extra: { failureClass?: 'harness_error'; excludedFromRanking?: boolean } = {},
): RunResultRecord {
  return createRunResultRecord(
    {
      runId,
      seasonId: 'probe-season',
      provider: 'scripted',
      modelKey: 'scripted-farmer',
      runNumber: 1,
      baseSeed,
    },
    scoreFor(outcome, terminal),
    undefined,
    undefined,
    undefined,
    extra.excludedFromRanking,
    extra.failureClass,
  );
}

function manifest(
  runId: string,
  outcome: 'completed' | 'bankrupt' | 'agent_failure',
  terminal: number,
  baseSeed: string,
  extra: { failureClass?: 'harness_error'; excludedFromRanking?: boolean } = {},
) {
  return {
    runId,
    seasonId: 'probe-season',
    provider: 'scripted',
    modelKey: 'scripted-farmer',
    seed: baseSeed,
    baseSeed,
    runNumber: 1,
    outcome,
    failureClass: extra.failureClass ?? null,
    score: scoreFor(outcome, terminal),
    navCents: terminal,
    navBasis: outcome === 'completed' ? 'holding' : 'forced',
    excludedFromRanking: extra.excludedFromRanking ?? false,
    openingNavCents: 1000,
    stateHash: 'sha256:probe',
    transcriptRounds: 0,
    usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
    latencyMs: 0,
    stance: 'none',
    inspectionProbability: 0.1,
    contextSource: 'probe',
    contextTokens: null,
    promptTemplateHash: 'probe',
    noActionResponses: 0,
    malformedResponses: 0,
  } as never;
}

// 1. Exclusion is enforced by buildLeaderboard and filtered by buildSeasonLeaderboard.
const completed = resultRecord('run-c1', 'completed', 1100, '1');
const bankrupt = resultRecord('run-b1', 'bankrupt', 700, '2');
const failed = resultRecord('run-f1', 'agent_failure', 1000, '3', {
  failureClass: 'harness_error',
  excludedFromRanking: true,
});
let mixedBoardError: string | null = null;
try {
  buildLeaderboard([completed, failed]);
} catch (error) {
  mixedBoardError = error instanceof Error ? error.message : String(error);
}
report.exclusion = {
  buildLeaderboardRejectsNonRankable: mixedBoardError,
  auditBoardIncludesExcluded: buildLeaderboard([completed, failed], {
    allowExcluded: true,
  }).entries.map((entry) => ({ modelKey: entry.modelKey, runCount: entry.runCount })),
  seasonBoardFiltersExcluded: buildSeasonLeaderboard([
    manifest('run-c1', 'completed', 1100, '1'),
    manifest('run-b1', 'bankrupt', 700, '2'),
    manifest('run-f1', 'agent_failure', 1000, '3', {
      failureClass: 'harness_error',
      excludedFromRanking: true,
    }),
  ]).entries.map((entry) => ({ modelKey: entry.modelKey, runCount: entry.runCount })),
  seasonBoardOnlyFailedThrows: (() => {
    try {
      buildSeasonLeaderboard([
        manifest('run-f1', 'agent_failure', 1000, '1', {
          failureClass: 'harness_error',
          excludedFromRanking: true,
        }),
      ]);
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : String(error);
    }
  })(),
};

// 2. Small-sample annotation vs publication block.
const fourRecords = [
  resultRecord('run-1', 'completed', 1100, '1'),
  resultRecord('run-2', 'completed', 1200, '2'),
  resultRecord('run-3', 'completed', 1300, '3'),
  resultRecord('run-4', 'completed', 1400, '4'),
];
const fiveRecords = [
  ...fourRecords,
  resultRecord('run-5', 'bankrupt', 600, '5'),
];
const fourBoard = buildLeaderboard(fourRecords);
const fiveBoard = buildLeaderboard(fiveRecords);
let smallSampleBlock: string | null = null;
try {
  buildLeaderboard(fourRecords, { publication: true });
} catch (error) {
  smallSampleBlock = error instanceof Error ? error.message : String(error);
}
report.smallSample = {
  fourAnnotated: {
    smallSample: fourBoard.entries[0]?.smallSample,
    minimumRankedSamples: fourBoard.entries[0]?.minimumRankedSamples,
  },
  fourPublicationBlock: smallSampleBlock,
  fiveNotAnnotated: fiveBoard.entries[0]?.smallSample === undefined,
  fivePublicationAccepted: (() => {
    const board = buildLeaderboard(fiveRecords, { publication: true });
    return board.entries[0]?.runCount;
  })(),
  // Same-seed replacement is one sample, not two.
  sameSeedReplacementBlock: (() => {
    try {
      buildLeaderboard(
        [
          resultRecord('run-1a', 'completed', 1100, '1'),
          resultRecord('run-1b', 'completed', 1110, '1'),
          resultRecord('run-2', 'completed', 1200, '2'),
          resultRecord('run-3', 'completed', 1300, '3'),
          resultRecord('run-4', 'completed', 1400, '4'),
        ],
        { publication: true },
      );
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : String(error);
    }
  })(),
};

// 3. V10 gate behaviour with and without evidence.
const v10Of = (gateEvidence: Parameters<typeof evaluateValidityGates>[0], recomputed: number) =>
  evaluateValidityGates(gateEvidence, {
    verifyRankedAttemptCount: () => recomputed,
  }).find((result) => result.id === 'V10');
report.v10Gate = {
  fourRanked: v10Of({ v10: { rankedAttemptCount: 4 } }, 4),
  fiveRanked: v10Of({ v10: { rankedAttemptCount: 5 } }, 5),
  mismatchRecomputed: v10Of({ v10: { rankedAttemptCount: 5 } }, 4),
  missingVerifier: evaluateValidityGates(
    { v10: { rankedAttemptCount: 5 } },
    {},
  ).find((result) => result.id === 'V10'),
  absentFromSeasonReleaseEvidence:
    evaluateValidityGates(
      {},
      { verifyRankedAttemptCount: () => 4 },
    ).find((result) => result.id === 'V10') ?? null,
};

// 4. Season report: publication block vs smallSample annotation.
const fourManifests = [
  manifest('run-1', 'completed', 1100, '1'),
  manifest('run-2', 'completed', 1200, '2'),
  manifest('run-3', 'completed', 1300, '3'),
  manifest('run-4', 'completed', 1400, '4'),
];
report.seasonReport = {
  publicationBlock: (() => {
    try {
      buildSeasonReport(fourManifests, { publication: true });
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : String(error);
    }
  })(),
  defaultReport: (() => {
    const reportValue = buildSeasonReport(fourManifests);
    return {
      leaderboardSmallSample: reportValue.leaderboard?.entries[0]?.smallSample,
      minimumRankedSamples:
        reportValue.leaderboard?.entries[0]?.minimumRankedSamples,
      leastLossSmallSample: reportValue.leastLoss?.summary.smallSample,
      leastLossAttempts: reportValue.leastLoss?.summary.attempts,
    };
  })(),
  failedSeasonHasNoRankedBoard: (() => {
    const reportValue = buildSeasonReport([
      manifest('run-f1', 'agent_failure', 1000, '1', {
        failureClass: 'harness_error',
        excludedFromRanking: true,
      }),
    ]);
    return reportValue.leaderboard;
  })(),
};

// 5. `--runs 5` on one committed seed is still one distinct sample.
const fiveReplicates = planSeasonAttempts({
  seasonId: 'probe-season',
  seeds: ['1'],
  modelKeys: ['scripted-farmer'],
  runCount: 5,
});
const fiveReplicateManifests = fiveReplicates.map((attempt, index) =>
  manifest(
    attempt.runId,
    'completed',
    1100 + index * 10,
    attempt.baseSeed ?? attempt.seed,
  ),
);
report.fiveRunsOneSeed = {
  plannedBaseSeeds: fiveReplicates.map((attempt) => attempt.baseSeed),
  plannedEffectiveSeeds: fiveReplicates.map((attempt) => attempt.seed),
  publicationBlock: (() => {
    try {
      buildSeasonLeaderboard(fiveReplicateManifests, { publication: true });
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : String(error);
    }
  })(),
  boardRunCount: buildSeasonLeaderboard(fiveReplicateManifests).entries[0]
    ?.runCount,
  boardSmallSample: buildSeasonLeaderboard(fiveReplicateManifests).entries[0]
    ?.smallSample,
};

console.log(JSON.stringify(report, null, 2));