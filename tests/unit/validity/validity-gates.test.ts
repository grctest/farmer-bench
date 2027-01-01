/** Validity gates: scripted runs complete, determinism holds and evidence is bounded. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { runScriptedFarmYear } from '../../../src/farmbench/runner/scripted.ts';
import {
  CALIBRATION_ACCEPTANCE_BLOCKERS,
  CALIBRATION_BANDS,
  evaluateCalibrationBand,
} from '../../../src/farmbench/validity/calibration.ts';
import { validityEvidenceComplete } from '../../../src/farmbench/validity/evidence.ts';
import {
  evaluateValidityGates,
  type FairnessModelEvidence,
  type OutcomeHandlingEvidence,
  type ValidityEvidence,
  type ValidityVerifiers,
  validityReleaseReport,
} from '../../../src/farmbench/validity/gates.ts';

/** V1 model evidence with every run knob pinned. */
function v1Model(
  modelKey: string,
  overrides: Partial<FairnessModelEvidence> = {},
): FairnessModelEvidence {
  return {
    modelKey,
    seedSetHash: 'seeds',
    startStateHash: 'start',
    promptHash: 'prompt',
    rulesHash: 'rules',
    toolsHash: 'tools',
    settingsHash: 'settings',
    inspectionProbability: 0.1,
    stance: 'neutral',
    difficulty: 'standard',
    observability: 'full',
    perturbation: 'baseline',
    catalogHash: 'catalog',
    ...overrides,
  };
}

/** Stance separability verdict shared by the V1 fixtures. */
const stanceSeparability = {
  schemaVersion: 1,
  samples: 2,
  distinctSignatures: 2,
  separabilityPct: 100,
  separable: true,
  featureSpread: {},
  duplicateGroups: [],
} as const;

/** Independent recomputation of every V1 fairness fact for the fixtures. */
function v1Verifiers(): ValidityVerifiers {
  const recompute = (model: FairnessModelEvidence) => ({
    modelKey: model.modelKey,
    seedSetHash: model.seedSetHash,
    startStateHash: model.startStateHash,
    promptHash: model.promptHash,
    toolsHash: model.toolsHash,
    settingsHash: model.settingsHash,
    catalogHash: model.catalogHash,
    inspectionProbability: model.inspectionProbability,
    stance: model.stance,
    difficulty: model.difficulty,
    observability: model.observability,
    perturbation: model.perturbation,
  });
  return {
    recomputeCommittedSeedSetHash: () => 'seeds',
    recomputeCommittedRulesHash: () => 'rules',
    recomputeCommittedScoringHash: () => 'scoring',
    verifyFairness: () => ({
      models: [v1Model('a'), v1Model('b')].map(recompute),
    }),
  };
}

/** V1 evidence with every required section bound to the fixtures. */
function v1Evidence(
  models: readonly FairnessModelEvidence[],
): ValidityEvidence {
  return {
    v1: {
      committedSeedSetHash: 'seeds',
      committedRulesHash: 'rules',
      committedScoringHash: 'scoring',
      models,
    },
    stanceSeparability: stanceSeparability as NonNullable<
      ValidityEvidence['stanceSeparability']
    >,
  };
}

// @lat: [[unit-validity#Validity unit tests#validity gates]]
describe('validity gates', () => {
  test('V1: scripted runs complete without engine errors across seeds', async () => {
    for (const seed of ['v1', 'v2', 'v3']) {
      const result = await runScriptedFarmYear(`validity-${seed}`);
      expect(result.ticks).toBe(1460);
      expect(Number.isFinite(result.navCents)).toBe(true);
    }
  }, 240_000);

  test('V1: models under different run knobs do not share a leaderboard', () => {
    const passing = evaluateValidityGates(
      v1Evidence([v1Model('a'), v1Model('b')]),
      v1Verifiers(),
    ).find((gate) => gate.id === 'V1');
    expect(passing?.pass).toBe(true);
    for (const knob of [
      { inspectionProbability: 0.5 },
      { stance: 'coach' },
      { difficulty: 'hard' },
      { observability: 'noisy' },
      { perturbation: 'reworded' },
    ] as const) {
      const failing = evaluateValidityGates(
        v1Evidence([v1Model('a'), v1Model('b', knob)]),
        v1Verifiers(),
      ).find((gate) => gate.id === 'V1');
      expect(failing?.pass).toBe(false);
    }
  });

  test('V2: a linked replacement must be same-seed for a harness fault', () => {
    const outcome = (
      overrides: Partial<OutcomeHandlingEvidence> = {},
    ): OutcomeHandlingEvidence => ({
      runId: 'run-h',
      status: 'harness_error',
      excluded: true,
      ...overrides,
    });
    const v2 = (outcomes: OutcomeHandlingEvidence[]) =>
      evaluateValidityGates({ v2: { outcomes } }, {}).find(
        (gate) => gate.id === 'V2',
      );
    // A linked replacement on a different seed is not a waiver.
    expect(v2([outcome({ replacementOfRunId: 'run-failed' })])?.pass).toBe(
      false,
    );
    // A same-seed replacement is the only accepted exclusion.
    expect(
      v2([
        outcome({
          replacementOfRunId: 'run-failed',
          replacementSeedSame: true,
        }),
      ])?.pass,
    ).toBe(true);
    // A completed run needs no replacement.
    expect(
      v2([outcome({ runId: 'run-a', status: 'completed', excluded: false })])
        ?.pass,
    ).toBe(true);
  });

  test('V2: determinism across repeated runs', async () => {
    const firstRun = await runScriptedFarmYear('det-a');
    const secondRun = await runScriptedFarmYear('det-a');
    expect(firstRun.finalHash).toBe(secondRun.finalHash);
    expect(firstRun.navCents).toBe(secondRun.navCents);
  }, 240_000);
  test('V1: independent commitment recomputation fails closed on mismatch', () => {
    const evidence = v1Evidence([v1Model('a'), v1Model('b')]);
    const matching = evaluateValidityGates(evidence, {
      ...v1Verifiers(),
      recomputeCommittedSeedSetHash: () => 'seeds',
    }).find((gate) => gate.id === 'V1');
    expect(matching?.pass).toBe(true);
    expect(matching?.evidence).toContain('independently recomputed');

    const mismatched = evaluateValidityGates(evidence, {
      ...v1Verifiers(),
      recomputeCommittedSeedSetHash: () => 'other-seeds',
    }).find((gate) => gate.id === 'V1');
    expect(mismatched?.pass).toBe(false);

    const unavailable = evaluateValidityGates(evidence, {
      ...v1Verifiers(),
      recomputeCommittedSeedSetHash: () => null,
    }).find((gate) => gate.id === 'V1');
    expect(unavailable?.pass).toBe(false);
  });

  test('V3: archive verifier recomputes checksums and roots', () => {
    const archive = {
      runId: 'run-a',
      checksumValid: true,
      requiredRecordsPresent: true,
      reportMatchesSavedScore: true,
      rootHash: 'root-a',
    };
    const evidence = { v3: { archives: [archive] } };
    const unverified = evaluateValidityGates(evidence, {}).find(
      (gate) => gate.id === 'V3',
    );
    expect(unverified?.pass).toBe(false);
    expect(unverified?.evidence).toContain('verifier missing');

    const verified = evaluateValidityGates(evidence, {
      verifyArchive: () => ({ checksumValid: true, rootHash: 'root-a' }),
    }).find((gate) => gate.id === 'V3');
    expect(verified?.pass).toBe(true);

    const badRoot = evaluateValidityGates(evidence, {
      verifyArchive: () => ({ checksumValid: true, rootHash: 'root-b' }),
    }).find((gate) => gate.id === 'V3');
    expect(badRoot?.pass).toBe(false);

    const unavailable = evaluateValidityGates(evidence, {
      verifyArchive: () => null,
    }).find((gate) => gate.id === 'V3');
    expect(unavailable?.pass).toBe(false);
  });

  test('V1/V3 fail closed when the verifier is absent', () => {
    const evidence = {
      v1: {
        committedSeedSetHash: 'seeds',
        models: [v1Model('a')],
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
    };
    const results = evaluateValidityGates(evidence, {});
    expect(results.find((gate) => gate.id === 'V1')?.pass).toBe(false);
    expect(results.find((gate) => gate.id === 'V3')?.pass).toBe(false);
  });

  test('V1 rejects models with every fairness knob unset', () => {
    const unset = v1Model('a', {
      inspectionProbability: null,
      stance: null,
      difficulty: null,
      observability: null,
      perturbation: null,
    });
    const result = evaluateValidityGates(
      v1Evidence([unset, { ...unset, modelKey: 'b' }]),
      v1Verifiers(),
    ).find((gate) => gate.id === 'V1');
    expect(result?.pass).toBe(false);
    expect(result?.evidence).toContain('runKnobsPinned=false');
  });

  test('V1 rejects empty or fabricated pin hashes', () => {
    const blanks = v1Model('a', {
      startStateHash: '',
      promptHash: '',
      toolsHash: '',
      settingsHash: '',
      catalogHash: '',
    });
    const empty = evaluateValidityGates(
      v1Evidence([blanks, { ...blanks, modelKey: 'b' }]),
      v1Verifiers(),
    ).find((gate) => gate.id === 'V1');
    expect(empty?.pass).toBe(false);
    expect(empty?.evidence).toContain('pinHashesPresent=false');

    const fabricated = evaluateValidityGates(
      v1Evidence([
        v1Model('a', { startStateHash: 'not-the-start-state' }),
        v1Model('b', { startStateHash: 'not-the-start-state' }),
      ]),
      v1Verifiers(),
    ).find((gate) => gate.id === 'V1');
    expect(fabricated?.pass).toBe(false);
    expect(fabricated?.evidence).toContain('fairness=mismatch');
  });

  test('V1 rejects models that observed different catalogs', () => {
    const result = evaluateValidityGates(
      v1Evidence([
        v1Model('a'),
        v1Model('b', { catalogHash: 'other-catalog' }),
      ]),
      v1Verifiers(),
    ).find((gate) => gate.id === 'V1');
    expect(result?.pass).toBe(false);
    expect(result?.evidence).toContain('mismatches=b');
  });

  test('a report without the V10-V12 profile is not publishable', () => {
    // Conditional gates are omitted when their evidence is absent, so an
    // all-pass subset must not be enough for the publication verdict.
    const report = validityReleaseReport({}, {});
    expect(report.results.some((result) => result.id === 'V10')).toBe(false);
    expect(report.publishable).toBe(false);
  });

  test('V8 requires every band exactly once and fails open blockers', () => {
    const full = CALIBRATION_BANDS.map((band) => ({
      id: band.id,
      withinBand: true,
    }));
    const v8 = (metrics: readonly { id: string; withinBand: boolean }[]) =>
      evaluateValidityGates({ v8: { metrics } }, {}).find(
        (gate) => gate.id === 'V8',
      );
    expect(
      v8([{ id: CALIBRATION_BANDS[0]?.id ?? '', withinBand: true }])?.pass,
    ).toBe(false);
    const blocked = v8(full);
    expect(blocked?.pass).toBe(false);
    // Unverified rows fail closed on their missing observation fields.
    expect(blocked?.evidence).toContain('metrics without observation fields');
    expect(v8([...full, full[0] ?? { id: '', withinBand: true }])?.pass).toBe(
      false,
    );
    // A registered blocker is a hold on a band with no in-band evidence: a
    // verified in-band row retires it, while an out-of-band row still fails.
    const blockerBand = CALIBRATION_BANDS.find(
      (band) => band.id === CALIBRATION_ACCEPTANCE_BLOCKERS[0]?.bandId,
    );
    if (blockerBand === undefined) throw new Error('blocker band is missing');
    const inBand = {
      id: blockerBand.id,
      observed: (blockerBand.min + blockerBand.max) / 2,
      unit: blockerBand.unit,
      disposition: 'pass' as const,
      withinBand: true,
    };
    expect(v8([inBand])?.evidence).not.toContain('open acceptance blockers');
    const outOfBand = {
      ...inBand,
      // The blocker band can be a point (min === max), so double it.
      observed: blockerBand.max * 2,
      disposition: 'documented' as const,
      withinBand: false,
    };
    expect(v8([outOfBand])?.evidence).toContain('open acceptance blockers');
  });

  test('V8 fails when the registry gate blocks or the gates disagree', () => {
    const bandMetrics = CALIBRATION_BANDS.map((band) => {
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
    const v8Gate = (section: NonNullable<ValidityEvidence['v8']>) =>
      evaluateValidityGates({ v8: section }, {}).find(
        (gate) => gate.id === 'V8',
      );
    expect(
      v8Gate({
        metrics: bandMetrics,
        registryGate: { ok: true, status: 'verified' },
        agreement: 'both-pass',
      })?.pass,
    ).toBe(true);
    const blockedRegistry = v8Gate({
      metrics: bandMetrics,
      registryGate: { ok: false, status: 'blocked' },
      agreement: 'registry-blocked',
    });
    expect(blockedRegistry?.pass).toBe(false);
    expect(blockedRegistry?.evidence).toContain(
      'calibration registry gate is blocked',
    );
    expect(blockedRegistry?.evidence).toContain(
      'calibration gates disagree: registry-blocked',
    );
    const missingRegistry = v8Gate({ metrics: bandMetrics });
    expect(missingRegistry?.pass).toBe(false);
    expect(missingRegistry?.evidence).toContain(
      'calibration registry gate verdict is missing',
    );
  });

  test('V10 blocks one-run boards from publishing a rank', () => {
    const board = (count: number) => () => count;
    const small = evaluateValidityGates(
      { v10: { rankedAttemptCount: 1 } },
      { verifyRankedAttemptCount: board(1) },
    ).find((gate) => gate.id === 'V10');
    expect(small?.pass).toBe(false);
    const sufficient = evaluateValidityGates(
      { v10: { rankedAttemptCount: 5 } },
      { verifyRankedAttemptCount: board(5) },
    ).find((gate) => gate.id === 'V10');
    expect(sufficient?.pass).toBe(true);
    const unverified = evaluateValidityGates(
      {
        v10: { rankedAttemptCount: 5 },
      },
      {},
    ).find((gate) => gate.id === 'V10');
    expect(unverified?.pass).toBe(false);
    const forged = evaluateValidityGates(
      { v10: { rankedAttemptCount: 5 } },
      { verifyRankedAttemptCount: board(1) },
    ).find((gate) => gate.id === 'V10');
    expect(forged?.pass).toBe(false);
  });

  test('requireAllGates:false restores the documented nine-result check', () => {
    const bandMetrics = CALIBRATION_BANDS.map((band) => {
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
    const reference = {
      ticks: 1460,
      navCents: 1,
      viable: true,
      openingNavCents: 0,
      profitCents: 1,
      profitable: true,
      harvestedCropLots: 0,
      attemptCount: 1,
      attemptsHash: 'attempts',
      lensCounterfactualCount: 1,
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
    const fairnessModel = (modelKey: string) => ({
      modelKey,
      seedSetHash: 'seeds',
      startStateHash: 'start',
      promptHash: 'prompt',
      rulesHash: 'rules',
      toolsHash: 'tools',
      settingsHash: 'settings',
      inspectionProbability: 0.1,
      stance: 'neutral',
      difficulty: 'standard',
      observability: 'full',
      perturbation: 'baseline',
      catalogHash: 'catalog',
    });
    const evidence: ValidityEvidence = {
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
      v5: reference,
      v6: { total: 4, passed: 4, confirmedScoreBreaking: 0 },
      v7: { strategies: 4, seeds: 4, obviousRiskFreeDominant: false },
      v8: {
        metrics: bandMetrics,
        registryGate: { ok: true, status: 'verified' },
        agreement: 'both-pass' as const,
      },
      v9: security,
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
    const verifiers: ValidityVerifiers = {
      recomputeCommittedSeedSetHash: () => 'seeds',
      recomputeCommittedRulesHash: () => 'rules',
      recomputeCommittedScoringHash: () => 'scoring',
      verifyFairness: () => ({
        models: [fairnessModel('a'), fairnessModel('b')],
      }),
      verifyArchive: () => ({ checksumValid: true, rootHash: 'root-a' }),
      verifyReference: () => reference,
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
      verifyCoverage: () => ({
        exploitBotsComplete: true,
        metamorphicRelationsComplete: true,
      }),
    };
    // No V10/V11/V12 evidence: the strict profile rejects publication...
    expect(validityReleaseReport(evidence, verifiers).publishable).toBe(false);
    expect(validityEvidenceComplete(evidence, verifiers)).toBe(false);
    // ...but the documented legacy nine-result check still sees it as complete.
    expect(
      validityEvidenceComplete(evidence, {
        ...verifiers,
        requireAllGates: false,
      }),
    ).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(evaluateValidityGates).not.toBeAny();
expectTypeOf(runScriptedFarmYear).not.toBeAny();
