/** Seed-1 probe: replicate sample identity, V10 manifest count, observation policy. */
import { planSeasonAttempts } from '../../../../../src/farmbench/season/manager.ts';
import { buildSeasonLeaderboard } from '../../../../../src/farmbench/season/reports.ts';
import { rankedAttemptCountFromManifest } from '../../../../../src/farmbench/validity/ranked-attempts.ts';
import { evaluateValidityGates } from '../../../../../src/farmbench/validity/gates.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';

const report: Record<string, unknown> = {};

function nav(total: number) {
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
    fieldTileNavCents: 0,
    npcCapacityAdjustmentCents: 0,
    complianceLiabilityNavCents: 0,
    landEnterpriseReceivable: 0,
    leaseRentLiability: 0,
    termLoanDebt: 0,
    debt: 0,
    obligations: 0,
    total,
  };
}

function manifest(
  runId: string,
  seed: string,
  runNumber: number,
  baseSeed: string,
  terminal: number,
) {
  return {
    runId,
    seasonId: 'probe-season',
    provider: 'scripted',
    modelKey: 'scripted-farmer',
    seed,
    baseSeed,
    runNumber,
    outcome: 'completed',
    failureClass: null,
    score: {
      opening: nav(1000),
      terminal: nav(terminal),
      terminalBases: { holding: nav(terminal), forced: nav(terminal) },
      profitCents: terminal - 1000,
      profitable: true,
      outcome: 'completed',
    },
    navCents: terminal,
    navBasis: 'holding',
    excludedFromRanking: false,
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
  };
}

const planned = planSeasonAttempts({
  seasonId: 'probe-season',
  seeds: ['1'],
  modelKeys: ['scripted-farmer'],
  runCount: 5,
});
const replicateManifests = planned.map((attempt, index) =>
  manifest(
    attempt.runId,
    attempt.seed,
    attempt.runNumber,
    attempt.baseSeed ?? attempt.seed,
    1100 + index * 10,
  ),
);
let replicatePublishError: string | null = null;
try {
  buildSeasonLeaderboard(replicateManifests, { publication: true });
} catch (error) {
  replicatePublishError = error instanceof Error ? error.message : String(error);
}
const replicateBoard = buildSeasonLeaderboard(replicateManifests);
report.replicates = {
  baseSeeds: planned.map((attempt) => attempt.baseSeed),
  effectiveSeeds: planned.map((attempt) => attempt.seed),
  runNumbers: planned.map((attempt) => attempt.runNumber),
  publicationError: replicatePublishError,
  runCount: replicateBoard.entries[0]?.runCount,
  rankedSampleCount: replicateBoard.entries[0]?.rankedSampleCount,
  smallSample: replicateBoard.entries[0]?.smallSample ?? false,
  v10ManifestCount: rankedAttemptCountFromManifest(replicateManifests),
};

const replacement = [
  manifest('run-1a', '1', 1, '1', 1100),
  manifest('run-1b', '1', 1, '1', 1110),
  manifest('run-2', '1:replicate:2', 2, '1', 1200),
  manifest('run-3', '1:replicate:3', 3, '1', 1300),
  manifest('run-4', '1:replicate:4', 4, '1', 1400),
];
let replacementPublishError: string | null = null;
try {
  buildSeasonLeaderboard(replacement, { publication: true });
} catch (error) {
  replacementPublishError =
    error instanceof Error ? error.message : String(error);
}
report.replacementCollapse = {
  publicationError: replacementPublishError,
  rankedSampleCount:
    buildSeasonLeaderboard(replacement).entries[0]?.rankedSampleCount,
  v10ManifestCount: rankedAttemptCountFromManifest(replacement),
};

const v10 = evaluateValidityGates(
  { v10: { rankedAttemptCount: rankedAttemptCountFromManifest(replacement) } },
  {
    verifyRankedAttemptCount: () =>
      rankedAttemptCountFromManifest(replacement),
  },
).find((gate) => gate.id === 'V10');
report.v10FromManifest = v10;

const run = await createRun({ seed: '1' });
const observation = buildObservation(run.state);
report.observationRankability = (observation as { rankability?: unknown })
  .rankability;

console.log(JSON.stringify(report, null, 2));
