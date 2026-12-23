/** Validity gates: scripted runs complete, determinism holds and evidence is bounded. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { runScriptedFarmYear } from '../../../src/farmbench/runner/scripted.ts';
import {
  CALIBRATION_ACCEPTANCE_BLOCKERS,
  CALIBRATION_BANDS,
} from '../../../src/farmbench/validity/calibration.ts';
import {
  evaluateValidityGates,
  type FairnessModelEvidence,
  type OutcomeHandlingEvidence,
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
    ...overrides,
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
      {
        v1: {
          committedSeedSetHash: 'seeds',
          models: [v1Model('a'), v1Model('b')],
        },
      },
      { recomputeCommittedSeedSetHash: () => 'seeds' },
    ).find((gate) => gate.id === 'V1');
    expect(passing?.pass).toBe(true);
    for (const knob of [
      { inspectionProbability: 0.5 },
      { stance: 'coach' },
      { difficulty: 'hard' },
      { observability: 'noisy' },
      { perturbation: 'reworded' },
    ] as const) {
      const failing = evaluateValidityGates({
        v1: {
          committedSeedSetHash: 'seeds',
          models: [v1Model('a'), v1Model('b', knob)],
        },
      }).find((gate) => gate.id === 'V1');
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
      evaluateValidityGates({ v2: { outcomes } }).find(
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
      v2([
        outcome({ runId: 'run-a', status: 'completed', excluded: false }),
      ])?.pass,
    ).toBe(true);
  });

  test('V2: determinism across repeated runs', async () => {
    const firstRun = await runScriptedFarmYear('det-a');
    const secondRun = await runScriptedFarmYear('det-a');
    expect(firstRun.finalHash).toBe(secondRun.finalHash);
    expect(firstRun.navCents).toBe(secondRun.navCents);
  }, 240_000);
  test('V1: independent commitment recomputation fails closed on mismatch', () => {
    const evidence = {
      v1: {
        committedSeedSetHash: 'seeds',
        models: [v1Model('a'), v1Model('b')],
      },
    };
    const matching = evaluateValidityGates(evidence, {
      recomputeCommittedSeedSetHash: () => 'seeds',
    }).find((gate) => gate.id === 'V1');
    expect(matching?.pass).toBe(true);
    expect(matching?.evidence).toContain('independently recomputed');

    const mismatched = evaluateValidityGates(evidence, {
      recomputeCommittedSeedSetHash: () => 'other-seeds',
    }).find((gate) => gate.id === 'V1');
    expect(mismatched?.pass).toBe(false);

    const unavailable = evaluateValidityGates(evidence, {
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
    const unverified = evaluateValidityGates(evidence).find(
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
      {
        v1: {
          committedSeedSetHash: 'seeds',
          models: [unset, { ...unset, modelKey: 'b' }],
        },
      },
      { recomputeCommittedSeedSetHash: () => 'seeds' },
    ).find((gate) => gate.id === 'V1');
    expect(result?.pass).toBe(false);
    expect(result?.evidence).toContain('runKnobsPinned=false');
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
      evaluateValidityGates({ v8: { metrics } }).find(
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
    const unverified = evaluateValidityGates({
      v10: { rankedAttemptCount: 5 },
    }).find((gate) => gate.id === 'V10');
    expect(unverified?.pass).toBe(false);
    const forged = evaluateValidityGates(
      { v10: { rankedAttemptCount: 5 } },
      { verifyRankedAttemptCount: board(1) },
    ).find((gate) => gate.id === 'V10');
    expect(forged?.pass).toBe(false);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(evaluateValidityGates).not.toBeAny();
expectTypeOf(runScriptedFarmYear).not.toBeAny();
