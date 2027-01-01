/** Evidence-assembly completeness: absent or malformed sections fail closed. */
import { describe, expect, test } from 'bun:test';
import {
  CALIBRATION_BANDS,
  evaluateCalibrationBand,
} from '../../../src/farmbench/validity/calibration.ts';
import {
  buildValidityEvidence,
  missingEvidenceSections,
  normalizeEvidenceInput,
  validityEvidenceComplete,
} from '../../../src/farmbench/validity/evidence.ts';
import {
  evaluateValidityGates,
  type FairnessModelEvidence,
  type ValidityEvidence,
  type ValidityVerifiers,
  validityReleaseReport,
} from '../../../src/farmbench/validity/gates.ts';
import {
  NIGHTLY_DRIVER_SAMPLES,
  NIGHTLY_EXAMPLE_COUNT,
} from '../../../src/farmbench/validity/nightly-harness.ts';

function v1Model(modelKey: string): FairnessModelEvidence {
  return {
    modelKey,
    seedSetHash: 'seeds',
    startStateHash: 'start',
    promptHash: 'prompt',
    rulesHash: 'rules',
    toolsHash: 'tools',
    settingsHash: 'settings',
    catalogHash: 'catalog',
    inspectionProbability: 0.1,
    stance: 'neutral',
    difficulty: 'standard',
    observability: 'full',
    perturbation: 'baseline',
  };
}

const referencePolicy = {
  ticks: 1460,
  navCents: 21_840_453,
  viable: true,
  openingNavCents: 20_000_000,
  profitCents: 1_840_453,
  profitable: true,
  harvestedCropLots: 12,
  attemptCount: 3,
  attemptsHash: 'attempts',
  lensCounterfactualCount: 120,
  lensCounterfactualsHash: 'lenses',
};

const security = {
  declaredToolsOnly: true,
  forbiddenCapabilities: [] as string[],
  exposedSecrets: [] as string[],
  measurement: {
    declared: 2,
    exposed: 2,
    secretsScanned: 1,
    payloadsScanned: 1,
  },
};

const nightly = {
  blocked: false,
  baselinePass: true,
  examples: NIGHTLY_EXAMPLE_COUNT,
  driverSamples: NIGHTLY_DRIVER_SAMPLES,
};

const coverage = {
  exploitBotsComplete: true,
  metamorphicRelationsComplete: true,
};

function bandMetrics() {
  return CALIBRATION_BANDS.map((band) => {
    const observed = (band.min + band.max) / 2;
    const evaluated = evaluateCalibrationBand(band, {
      id: band.id,
      value: observed,
      unit: band.unit,
    });
    return {
      id: band.id,
      observed,
      unit: band.unit,
      disposition: evaluated.disposition,
      withinBand: evaluated.withinBand,
    };
  });
}

/** Every gate except V12 (disclosure) passes. */
function mandatoryEvidence(): ValidityEvidence {
  return {
    v1: {
      committedSeedSetHash: 'seeds',
      models: [v1Model('a'), v1Model('b')],
      committedRulesHash: 'rules',
      committedScoringHash: 'scoring',
    },
    v2: {
      outcomes: [{ runId: 'run-a', status: 'completed', excluded: false }],
    },
    v3: {
      archives: [
        {
          runId: 'run-a',
          checksumValid: true,
          requiredRecordsPresent: true,
          reportMatchesSavedScore: true,
          rootHash: 'root-a',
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
    v5: referencePolicy,
    v6: { total: 4, passed: 4, confirmedScoreBreaking: 0 },
    v7: { strategies: 4, seeds: 4, obviousRiskFreeDominant: false },
    v8: {
      metrics: bandMetrics(),
      registryGate: { ok: true, status: 'verified' },
      agreement: 'both-pass' as const,
    },
    v9: security,
    v10: { rankedAttemptCount: 5 },
    v13: coverage,
    nightly,
    stanceSeparability: {
      schemaVersion: 1,
      samples: 4,
      distinctSignatures: 4,
      separabilityPct: 100,
      separable: true,
      featureSpread: {},
      duplicateGroups: [],
    },
  };
}

const verifiers: ValidityVerifiers = {
  recomputeCommittedSeedSetHash: () => 'seeds',
  recomputeCommittedRulesHash: () => 'rules',
  recomputeCommittedScoringHash: () => 'scoring',
  verifyFairness: () => ({
    models: [v1Model('a'), v1Model('b')],
  }),
  verifyArchive: () => ({ checksumValid: true, rootHash: 'root-a' }),
  verifyReference: () => referencePolicy,
  verifyExploits: () => ({
    total: 4,
    passed: 4,
    confirmedScoreBreaking: 0,
  }),
  verifyDominance: () => ({
    strategies: 4,
    seeds: 4,
    obviousRiskFreeDominant: false,
  }),
  verifySecurity: () => security,
  verifyRankedAttemptCount: () => 5,
  verifyNightly: () => nightly,
  verifyCoverage: () => coverage,
  verifyExecutedCoverage: () => ({
    exploitBotsComplete: true,
    metamorphicRelationsComplete: true,
    engineExploitsComplete: true,
  }),
};

describe('evidence assembly completeness', () => {
  test('a partial V1 input is rejected instead of silently dropped', () => {
    expect(() =>
      buildValidityEvidence({ committedSeedSetHash: 'abc' }),
    ).toThrow(/committedSeedSetHash/);
    expect(() => buildValidityEvidence({ models: [v1Model('a')] })).toThrow(
      /committedSeedSetHash/,
    );
  });

  test('normalizeEvidenceInput accepts v12/nightly and rejects unknown keys', () => {
    const normalized = normalizeEvidenceInput(
      {
        v12: { commitment: 'c', publicArtifacts: [], first: [], second: [] },
        nightly,
      },
      { strictKeys: true },
    );
    expect(normalized.disclosure).toBeDefined();
    expect(normalized.nightly).toBeDefined();
    expect(() =>
      normalizeEvidenceInput({ notAKey: true }, { strictKeys: true }),
    ).toThrow(/unsupported key/);
  });

  test('V4 rejects empty and arbitrary golden-coverage maps', () => {
    const v4 = (coverageMap: unknown) =>
      evaluateValidityGates({ v4: coverageMap as never }, {}).find(
        (gate) => gate.id === 'V4',
      );
    expect(v4({})?.pass).toBe(false);
    expect(v4({ anythingAtAll: true })?.pass).toBe(false);
    expect(
      v4({
        openingNav: true,
        terminalNav: true,
        assets: true,
        liabilities: true,
        cropsCrossingDay365: true,
        bankruptcy: true,
      })?.pass,
    ).toBe(true);
  });

  test('missingEvidenceSections names an absent V12 conditional gate', () => {
    const evidence = mandatoryEvidence();
    expect(validityReleaseReport(evidence, verifiers).publishable).toBe(false);
    expect(missingEvidenceSections(evidence, verifiers)).toEqual(['V12']);
    expect(validityEvidenceComplete(evidence, verifiers)).toBe(false);
    // The `default` profile only requires the mandatory V1-V9/V13 set.
    expect(
      validityEvidenceComplete(evidence, { ...verifiers, profile: 'default' }),
    ).toBe(true);
  });

  test('a forged V7 dominance map fails against the live verifier', () => {
    const forged = evaluateValidityGates(
      { v7: { strategies: 4, seeds: 4, obviousRiskFreeDominant: false } },
      {
        verifyDominance: () => ({
          strategies: 23,
          seeds: 4,
          obviousRiskFreeDominant: false,
        }),
      },
    ).find((gate) => gate.id === 'V7');
    expect(forged?.pass).toBe(false);
    expect(forged?.evidence).toContain('recomputed=mismatch');
  });
});
