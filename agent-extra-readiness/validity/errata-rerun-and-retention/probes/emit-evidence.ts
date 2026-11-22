/** Emits a passing V1-V9 evidence file and a rule/scoring-changed twin. */
import { writeFile } from 'node:fs/promises';

const evidence = {
  rulesHash: 'rules-v1',
  scoringHash: 'score-v1',
  v1: {
    committedSeedSetHash: 'seed-set-hash',
    models: [
      {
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
      },
    ],
  },
  v2: {
    outcomes: [
      {
        runId: 'run-h',
        status: 'harness_error',
        excluded: true,
        replacementSeedSame: true,
        replacementOfRunId: 'run-h-old',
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

await writeFile('probes/evidence-rules-v1.json', JSON.stringify(evidence, null, 2));
const changed = structuredClone(evidence) as Record<string, unknown>;
changed.rulesHash = 'rules-v2-CHANGED';
changed.scoringHash = 'score-v2-CHANGED';
const v1 = changed.v1 as { models: Record<string, unknown>[] };
v1.models[0]!.rulesHash = 'rules-v2-CHANGED';
(changed as Record<string, unknown>).errata = [
  { id: 'ERR-0001', requiresRerun: true, affectedVersions: ['0.1.0'] },
];
await writeFile('probes/evidence-rules-v2.json', JSON.stringify(changed, null, 2));
console.log('wrote probes/evidence-rules-v1.json and probes/evidence-rules-v2.json');
