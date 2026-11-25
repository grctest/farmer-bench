/**
 * Fixed-seed helper/manager semantics probe for the errata-rerun-and-retention audit.
 * Run from the mirrored tree: bun probes/probe-semantics.ts
 */
import {
  ERRATA_VERSION_POLICY,
  requiresRerunForRuleChange,
} from '../src/farmbench/validity/errata.ts';
import { assertReplacementOnlyForHarnessError } from '../src/farmbench/validity/retention.ts';
import { detectAdapterDrift } from '../src/farmbench/validity/bundles.ts';
import { buildResultProvenance } from '../src/farmbench/runner/results.ts';
import {
  assertSeasonCloseable,
  failSeasonAttempt,
  planSeasonAttempts,
  replaceHarnessFailedAttempt,
  startSeasonAttempt,
} from '../src/farmbench/season/manager.ts';
import {
  evaluateValidityGates,
  validityReleaseReport,
  type ValidityEvidence,
} from '../src/farmbench/validity/gates.ts';

const out: Record<string, unknown> = {};
const attempt = (name: string, fn: () => unknown): unknown => {
  try {
    return { ok: true, value: fn() };
  } catch (error) {
    return {
      ok: false,
      threw: error instanceof Error ? error.message : String(error),
    };
  }
};

// ---- Stage 2/3: drift + rerun helpers ----
out.rerunEmpty = attempt('rerunEmpty', () =>
  requiresRerunForRuleChange([]),
);
out.rerunRulesChanged = attempt('rerunRulesChanged', () =>
  requiresRerunForRuleChange(['rulesHash']),
);
out.versionPolicy = attempt('versionPolicy', () => ERRATA_VERSION_POLICY);

const baseProv = buildResultProvenance({
  rulesHash: 'rules-v1',
  catalogHash: 'catalog-v1',
  scoringHash: 'score-v1',
  engineBuildHash: 'engine-v1',
  cliRunnerIdentity: 'cli-v1',
  provider: 'scripted',
  modelKey: 'scripted-1',
  modelSettings: { toolMode: 'session' },
  horizonDays: 365,
  seasonCommitment: 'commit-1',
  bundleHash: 'bundle-1',
});
out.provenanceRules = attempt('driftRules', () =>
  detectAdapterDrift(baseProv, { ...baseProv, rulesHash: 'rules-v2' }),
);
out.provenanceScoring = attempt('driftScoring', () =>
  detectAdapterDrift(baseProv, { ...baseProv, scoringHash: 'score-v2' }),
);

// ---- Stage 4: retention helper rejects provider_failure ----
const failedRecord = {
  runId: 'seed1:scripted-1:1:1',
  seasonId: 'seed1',
  modelKey: 'scripted-1',
  failed: true,
  failureClass: 'provider_failure',
  archivePath: '/archive/provider-failed.json',
};
const replacementRecord = {
  runId: 'seed1:scripted-1:1:1:replacement',
  seasonId: 'seed1',
  modelKey: 'scripted-1',
  replacementOfRunId: failedRecord.runId,
  archivePath: '/archive/replacement.json',
};
out.retentionProviderFailure = attempt('retentionProviderFailure', () =>
  assertReplacementOnlyForHarnessError({
    failed: failedRecord,
    replacement: replacementRecord,
    sameSeed: true,
  }),
);
out.retentionHarness = attempt('retentionHarness', () =>
  assertReplacementOnlyForHarnessError({
    failed: { ...failedRecord, failureClass: 'harness_error' },
    replacement: replacementRecord,
    sameSeed: true,
  }),
);

// ---- Stage 5: manager replacement semantics ----
const declared = planSeasonAttempts({
  seasonId: 'seed1',
  seeds: ['1'],
  modelKeys: ['scripted-1'],
  runCount: 1,
});
const failedId = declared[0]!.runId;
const started = startSeasonAttempt(declared, failedId);
const providerFailed = failSeasonAttempt(
  started,
  failedId,
  'provider_failure',
  '/archive/provider-failed.json',
);
out.managerReplaceProviderFailure = attempt('managerReplaceProviderFailure', () =>
  replaceHarnessFailedAttempt(providerFailed, failedId, 'replacement-1'),
);
const harnessFailed = failSeasonAttempt(
  started,
  failedId,
  'harness_error',
  '/archive/harness.json',
);
const replaced = replaceHarnessFailedAttempt(
  harnessFailed,
  failedId,
  'replacement-1',
);
out.managerReplaceHarness = {
  original: harnessFailed[0],
  replacement: replaced.find((a) => a.runId === 'replacement-1'),
  originalRetained: replaced.some(
    (a) => a.runId === failedId && a.archivePath === '/archive/harness.json',
  ),
};
const replacementStarted = startSeasonAttempt(replaced, 'replacement-1');
const replacementDone = completeAttempt(
  replacementStarted,
  'replacement-1',
  '/archive/replacement.json',
);
function completeAttempt(
  attempts: typeof replaced,
  runId: string,
  archivePath: string,
) {
  // local import avoided; use the public manager function via dynamic await
  return attempts.map((a) =>
    a.runId === runId ? { ...a, status: 'completed' as const, archivePath } : a,
  );
}
out.closeWithBadReplacement = attempt('closeWithBadReplacement', () =>
  assertSeasonCloseable([
    ...providerFailed,
    {
      ...providerFailed[0]!,
      replacedByRunId: 'replacement-1',
      replacementOfRunId: undefined,
    },
  ]),
);

// ---- Stage 6/7: gates ignore drift + attest bad replacement ----
const model = {
  modelKey: 'scripted-1',
  seedSetHash: 'seed-set-hash',
  startStateHash: 'start-hash',
  promptHash: 'prompt-hash',
  rulesHash: 'rules-v1',
  toolsHash: 'tools-hash',
  settingsHash: 'settings-hash',
  inspectionProbability: null,
  stance: null,
  difficulty: null,
  observability: null,
  perturbation: null,
};
const passingEvidence: ValidityEvidence = {
  v1: { committedSeedSetHash: 'seed-set-hash', models: [model] },
  v2: {
    outcomes: [
      { runId: 'run-1', status: 'completed', excluded: false },
      {
        runId: 'run-h',
        status: 'harness_error',
        excluded: true,
        replacementSeedSame: true,
      },
    ],
  },
  v3: {
    archives: [
      {
        runId: 'run-1',
        checksumValid: true,
        requiredRecordsPresent: true,
        reportMatchesSavedScore: true,
      },
    ],
  },
  v4: {
    openingNav: true,
    terminalNav: true,
    assets: true,
    liabilities: true,
    cropsCrossingDay365: true,
    bankruptcy: true,
  },
  v5: { ticks: 1460, navCents: 21175513, viable: true },
  v6: { total: 8, passed: 8, confirmedScoreBreaking: 0 },
  v7: { strategies: 4, seeds: 4, obviousRiskFreeDominant: false },
  v8: { metrics: [{ id: 'band-1', withinBand: true }] },
  v9: {
    declaredToolsOnly: true,
    forbiddenCapabilities: [],
    exposedSecrets: [],
  },
};
out.reportPassing = validityReleaseReport(passingEvidence, {});
out.reportAfterRuleChange = attempt('ruleChangePublish', () => {
  const changed = {
    ...passingEvidence,
    rulesHash: 'rules-v2',
    scoringHash: 'score-v2',
    errata: [{ id: 'ERR-0001', requiresRerun: true }],
    v1: {
      ...passingEvidence.v1!,
      models: [model].map((m) => ({ ...m, rulesHash: 'rules-v2' })),
    },
  } as unknown as ValidityEvidence;
  return validityReleaseReport(changed, {});
});
out.badReplacementOutcome = evaluateValidityGates({
  ...passingEvidence,
  v2: {
    outcomes: [
      {
        runId: 'run-p',
        status: 'provider_failure',
        excluded: true,
        replacementSeedSame: true,
      },
    ],
  },
}).filter((r) => r.id === 'V2');

console.log(JSON.stringify(out, null, 2));
