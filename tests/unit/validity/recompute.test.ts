/** Task 08 — validity gates that recompute: bands, waivers, boundary, harnesses.
 *
 * Tolerance must bind, waivers must be scoped and round-trip, V9 must measure
 * the tool boundary with real secret values, nightly/perf harnesses must be
 * honest, counterfactual/baseline evidence must be verified, and at least one
 * exploit strategy must run through the engine rather than a static constant.
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { canonicalHash } from '../../../src/farmbench/core/canonical.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { scoreFarmRun } from '../../../src/farmbench/engine/scoring.ts';
import { runLifecycleDriver } from '../../../src/farmbench/runner/lifecycle-drivers.ts';
import { createRunResultRecord } from '../../../src/farmbench/runner/results.ts';
import {
  evaluateRecomputedBaselineReleaseGate,
  HEURISTIC_NAV_TOLERANCE_CENTS,
  type OperatorBaseline,
  parseBaselineGateInput,
} from '../../../src/farmbench/validity/baselines.ts';
import {
  CALIBRATION_BANDS,
  type CalibrationDeviationReview,
  calibrationAcceptanceGate,
  calibrationEvidence,
  deviationReviewFor,
  evaluateCalibrationBand,
} from '../../../src/farmbench/validity/calibration.ts';
import {
  capabilityEnforcementReport,
  measureToolBoundary,
} from '../../../src/farmbench/validity/capabilities.ts';
import {
  compareArchivedOutcomes,
  labelCounterfactualExperiment,
} from '../../../src/farmbench/validity/counterfactual.ts';
import { collectEngineExploitEvidence } from '../../../src/farmbench/validity/engine-exploits.ts';
import { parseCalibrationEvidence } from '../../../src/farmbench/validity/evidence.ts';
import { runNightlyHarness } from '../../../src/farmbench/validity/nightly-harness.ts';
import { runPerformanceSuite } from '../../../src/farmbench/validity/performance.ts';

const catalog = await loadCatalogBundle();
const baseBand = CALIBRATION_BANDS[0] as (typeof CALIBRATION_BANDS)[number];

function band(overrides: Partial<typeof baseBand> = {}): typeof baseBand {
  return {
    ...baseBand,
    id: 'test-band',
    min: 100,
    max: 200,
    tolerancePct: 10,
    unit: 'x',
    ...overrides,
  };
}

// @lat: [[unit-validity#Validity unit tests#calibration tolerance binds]]
describe('calibration tolerance binds', () => {
  test('a value inside the tolerance margin passes; outside it is documented', () => {
    const b = band();
    expect(
      evaluateCalibrationBand(b, { id: b.id, value: 209, unit: 'x' })
        .withinBand,
    ).toBe(true);
    const outside = evaluateCalibrationBand(b, {
      id: b.id,
      value: 211,
      unit: 'x',
    });
    expect(outside.withinBand).toBe(false);
    expect(outside.disposition).toBe('documented');
    expect(outside.deviationPct).toBeGreaterThan(0);
  });
});

// @lat: [[unit-validity#Validity unit tests#waivers are scoped, expiring, and fail closed]]
describe('waivers are scoped, expiring, and fail closed', () => {
  const b = band({ tolerancePct: 1 });
  const result = evaluateCalibrationBand(b, {
    id: b.id,
    value: 205,
    unit: 'x',
  });
  const review: CalibrationDeviationReview = {
    bandId: b.id,
    sourceId: b.sourceId,
    decision: 'accept',
    rationale: 'test sign-off',
    owner: 'test',
    issue: 'test',
    sourceVersion: 'packet-v1',
    observedMin: 200,
    observedMax: 210,
    expiresOn: '2027-01-01',
  };

  test('a scoped review covers the observed value until expiry', () => {
    expect(deviationReviewFor(result, [review], '2026-06-01')).not.toBeNull();
    expect(deviationReviewFor(result, [review], '2027-01-01')).not.toBeNull();
    expect(deviationReviewFor(result, [review], '2028-01-01')).toBeNull();
    const outsideRange = evaluateCalibrationBand(b, {
      id: b.id,
      value: 230,
      unit: 'x',
    });
    expect(deviationReviewFor(outsideRange, [review], '2026-06-01')).toBeNull();
  });

  test('missing scope metadata is never a waiver', () => {
    const scope = {
      bandId: b.id,
      sourceId: b.sourceId,
      decision: 'accept' as const,
      rationale: 'test sign-off',
      owner: 'test',
      issue: 'test',
    };
    const noSourceVersion: CalibrationDeviationReview = {
      ...scope,
      observedMin: 200,
      observedMax: 210,
      expiresOn: '2027-01-01',
    };
    const noObservedMin: CalibrationDeviationReview = {
      ...scope,
      sourceVersion: 'packet-v1',
      observedMax: 210,
      expiresOn: '2027-01-01',
    };
    const noObservedMax: CalibrationDeviationReview = {
      ...scope,
      sourceVersion: 'packet-v1',
      observedMin: 200,
      expiresOn: '2027-01-01',
    };
    const noExpiry: CalibrationDeviationReview = {
      ...scope,
      sourceVersion: 'packet-v1',
      observedMin: 200,
      observedMax: 210,
    };
    for (const candidate of [
      noSourceVersion,
      noObservedMin,
      noObservedMax,
      noExpiry,
    ]) {
      expect(deviationReviewFor(result, [candidate], '2026-06-01')).toBeNull();
    }
    expect(
      calibrationAcceptanceGate([result], [noExpiry], '2026-06-01').ok,
    ).toBe(false);
  });

  test('range bounds are inclusive and a null observation never matches', () => {
    const atMin = evaluateCalibrationBand(b, {
      id: b.id,
      value: 200,
      unit: 'x',
    });
    const atMax = evaluateCalibrationBand(b, {
      id: b.id,
      value: 210,
      unit: 'x',
    });
    expect(deviationReviewFor(atMin, [review], '2026-06-01')).not.toBeNull();
    expect(deviationReviewFor(atMax, [review], '2026-06-01')).not.toBeNull();
    expect(
      deviationReviewFor({ ...result, observed: null }, [review], '2026-06-01'),
    ).toBeNull();
  });

  test('a wrong source version is not a waiver', () => {
    const wrongSource: CalibrationDeviationReview = {
      ...review,
      sourceVersion: 'packet-v0',
    };
    expect(deviationReviewFor(result, [wrongSource], '2026-06-01')).toBeNull();
    expect(
      calibrationAcceptanceGate([result], [wrongSource], '2026-06-01').ok,
    ).toBe(false);
  });

  test('acceptance blocks unreviewed and expired deviations', () => {
    expect(calibrationAcceptanceGate([result], [review], '2026-06-01').ok).toBe(
      true,
    );
    expect(calibrationAcceptanceGate([result], [], '2026-06-01').ok).toBe(
      false,
    );
    expect(calibrationAcceptanceGate([result], [review], '2028-01-01').ok).toBe(
      false,
    );
  });

  test('evidence round-trips the waived flag into V8 metrics', () => {
    const evidence = calibrationEvidence([result], [review], '2026-06-01');
    const metric = evidence.metrics.find((entry) => entry.id === b.id);
    expect(metric?.waived).toBe(true);
    const parsed = parseCalibrationEvidence({
      v8: { metrics: evidence.metrics },
    });
    expect(parsed.find((entry) => entry.id === b.id)?.waived).toBe(true);
  });

  test('evidence judges expiry against the supplied artifact date', () => {
    const expired = calibrationEvidence([result], [review], '2028-01-01');
    expect(expired.metrics[0]?.waived).toBe(false);
    expect(expired.rejected).toEqual([b.id]);
  });
});

// @lat: [[unit-validity#Validity unit tests#V9 measures the tool boundary and real secrets]]
describe('V9 measures the tool boundary and real secrets', () => {
  test('undeclared tools fail the boundary; matching lists pass', () => {
    expect(
      measureToolBoundary({
        declaredTools: ['get_observation', 'plant_field'],
        exposedTools: ['get_observation'],
      }).declaredToolsOnly,
    ).toBe(false);
    const report = capabilityEnforcementReport({
      declaredTools: ['get_observation'],
      exposedTools: ['get_observation', 'shell_exec'],
      publicPayloads: [{ key: 'sk-canary-123' }],
      secrets: ['sk-canary-123'],
    });
    expect(report.declaredToolsOnly).toBe(false);
    expect(report.exposedSecrets).toHaveLength(1);
    expect(report.exposedSecrets[0]).toMatch(
      /^secret\[0\]:sha256:[0-9a-f]{12}$/,
    );
    expect(report.exposedSecrets[0]).not.toContain('sk-canary-123');
    expect(report.pass).toBe(false);
    // A variable NAME is not a secret value.
    expect(
      capabilityEnforcementReport({
        declaredTools: ['get_observation'],
        exposedTools: ['get_observation'],
        publicPayloads: [{ key: 'OPENROUTER_API_KEY' }],
        secrets: ['sk-canary-nominal'],
      }).pass,
    ).toBe(true);
    // The same boundary without a real secret value scanned fails closed.
    expect(
      capabilityEnforcementReport({
        declaredTools: ['get_observation'],
        exposedTools: ['get_observation'],
        publicPayloads: [{ key: 'OPENROUTER_API_KEY' }],
      }).pass,
    ).toBe(false);
  });
});

// @lat: [[unit-validity#Validity unit tests#harnesses are honest]]
describe('harnesses are honest', () => {
  test('zero samples block the nightly report', async () => {
    const zeroExamples = await runNightlyHarness({
      masterSeed: 'zero',
      examples: 0,
      driverSamples: 1,
      days: 1,
    });
    expect(zeroExamples.blocked).toBe(true);
    const zeroDrivers = await runNightlyHarness({
      masterSeed: 'zero-drivers',
      examples: 1,
      driverSamples: 0,
      days: 1,
    });
    expect(zeroDrivers.blocked).toBe(true);
    const belowMinimum = await runNightlyHarness({
      masterSeed: 'below-min',
      examples: 8,
      driverSamples: 1,
      days: 1,
      requireMinimums: true,
    });
    expect(belowMinimum.blocked).toBe(true);
  }, 120_000);

  test('performance suite measures a prebuilt tick plus both missing budgets', async () => {
    const suite = await runPerformanceSuite();
    const labels = suite.checks.map((check) => check.label);
    expect(labels).toContain('tick');
    expect(labels).toContain('dispatch_round');
    expect(labels).toContain('provider_day');
  }, 300_000);
});

// @lat: [[unit-validity#Validity unit tests#evidence is verified, not trusted]]
describe('evidence is verified, not trusted', () => {
  test('counterfactual comparisons require the retained hash and distinct runs', () => {
    const state = buildStartingState(catalog);
    const score = scoreFarmRun(state, state);
    const official = createRunResultRecord(
      { seasonId: 's', runId: 'official', provider: 'p', modelKey: 'm' },
      score,
    );
    const candidate = createRunResultRecord(
      { seasonId: 's', runId: 'candidate', provider: 'p', modelKey: 'm' },
      score,
    );
    expect(compareArchivedOutcomes(official, candidate).archiveUnchanged).toBe(
      false,
    );
    expect(() => compareArchivedOutcomes(official, official)).toThrow(
      /distinct run/,
    );
    expect(() =>
      labelCounterfactualExperiment({
        official,
        candidate,
        decision: 'hold',
      }),
    ).toThrow(/retained official archive hash/);
    expect(
      compareArchivedOutcomes(official, candidate, {
        expectedOfficialHash: canonicalHash(official),
      }).archiveUnchanged,
    ).toBe(true);
  });

  test('baselines are recomputed and fabricated evidence is rejected', async () => {
    expect(HEURISTIC_NAV_TOLERANCE_CENTS).toBe(1);
    const measured = await runLifecycleDriver('null', 'baseline-seed', 1);
    const baseline: OperatorBaseline = {
      driverId: 'null',
      seed: 'baseline-seed',
      navCents: measured.navCents,
      finalHash: measured.finalHash,
      outcome: measured.outcome,
    };
    // The heuristic is backed by an injected recompute artifact (production
    // uses the default runLifecycleDriver('survivalist', ...) recompute).
    const heuristicNav = measured.navCents + 1_000_000;
    const recomputeSurvivalistNav = async () => heuristicNav;
    const survivalistNavBySeed = {
      'baseline-seed': heuristicNav,
    };
    const honest = await evaluateRecomputedBaselineReleaseGate(
      { baselines: [baseline], survivalistNavBySeed },
      { days: 1, recomputeSurvivalistNav },
    );
    expect(honest.pass).toBe(true);
    const fabricated = await evaluateRecomputedBaselineReleaseGate(
      {
        baselines: [{ ...baseline, navCents: baseline.navCents + 999_999 }],
        survivalistNavBySeed,
      },
      { days: 1, recomputeSurvivalistNav },
    );
    expect(fabricated.pass).toBe(false);
    expect(
      fabricated.failures.some((failure) => failure.includes('mismatch')),
    ).toBe(true);

    const fabricatedHeuristic = await evaluateRecomputedBaselineReleaseGate(
      {
        baselines: [baseline],
        survivalistNavBySeed: {
          'baseline-seed': heuristicNav + 999_999,
        },
      },
      { days: 1, recomputeSurvivalistNav },
    );
    expect(fabricatedHeuristic.pass).toBe(false);
    expect(
      fabricatedHeuristic.failures.some((failure) =>
        failure.includes('heuristic mismatch'),
      ),
    ).toBe(true);

    const unavailable = await evaluateRecomputedBaselineReleaseGate(
      { baselines: [baseline], survivalistNavBySeed },
      { days: 1, recomputeSurvivalistNav: null },
    );
    expect(unavailable.pass).toBe(false);
    expect(
      unavailable.failures.some((failure) =>
        failure.includes('heuristic recompute unavailable'),
      ),
    ).toBe(true);
  }, 180_000);

  test('baseline provenance is enforced and unreferenced seeds are not recomputed', async () => {
    const measured = await runLifecycleDriver('null', 'baseline-seed', 1);
    const baseline: OperatorBaseline = {
      driverId: 'null',
      seed: 'baseline-seed',
      navCents: measured.navCents,
      finalHash: measured.finalHash,
      outcome: measured.outcome,
    };
    const heuristicNav = measured.navCents + 1_000_000;
    const parsed = parseBaselineGateInput({
      kind: 'operator-baselines',
      engineVersion: '0.0.0-fabricated',
      baselines: [baseline],
      survivalistNavBySeed: {
        'baseline-seed': heuristicNav,
        'unreferenced-seed': 1,
      },
    });
    expect(parsed.engineVersion).toBe('0.0.0-fabricated');
    const recomputedSeeds: string[] = [];
    const gate = await evaluateRecomputedBaselineReleaseGate(parsed, {
      days: 1,
      recomputeSurvivalistNav: async (seed) => {
        recomputedSeeds.push(seed);
        return heuristicNav;
      },
    });
    expect(gate.pass).toBe(false);
    expect(
      gate.failures.some((failure) =>
        failure.includes('engine version mismatch'),
      ),
    ).toBe(true);
    // The unreferenced survivalist seed can never change the verdict, so it is
    // not recomputed at all.
    expect(recomputedSeeds).toEqual(['baseline-seed']);
  }, 180_000);

  test('a non-committed artifact horizon fails the strict gate', async () => {
    const measured = await runLifecycleDriver('null', 'baseline-seed', 1);
    const heuristicNav = measured.navCents + 1_000_000;
    const gate = await evaluateRecomputedBaselineReleaseGate(
      {
        days: 1,
        baselines: [
          {
            driverId: 'null',
            seed: 'baseline-seed',
            navCents: measured.navCents,
            finalHash: measured.finalHash,
            outcome: measured.outcome,
          },
        ],
        survivalistNavBySeed: { 'baseline-seed': heuristicNav },
      },
      { recomputeSurvivalistNav: async () => heuristicNav },
    );
    expect(gate.pass).toBe(false);
    expect(
      gate.failures.some((failure) =>
        failure.includes('does not match the committed'),
      ),
    ).toBe(true);
  }, 180_000);

  test('engine-executed exploit probes hold every former minting path', async () => {
    const evidence = await collectEngineExploitEvidence('validity-recompute');
    expect(evidence.total).toBeGreaterThanOrEqual(4);
    expect(evidence.confirmedScoreBreaking).toBe(0);
    expect(evidence.passed).toBe(evidence.total);
  }, 120_000);
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(CALIBRATION_BANDS).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(calibrationAcceptanceGate).not.toBeAny();
expectTypeOf(calibrationEvidence).not.toBeAny();
expectTypeOf(canonicalHash).not.toBeAny();
expectTypeOf(capabilityEnforcementReport).not.toBeAny();
expectTypeOf(collectEngineExploitEvidence).not.toBeAny();
expectTypeOf(compareArchivedOutcomes).not.toBeAny();
expectTypeOf(createRunResultRecord).not.toBeAny();
expectTypeOf(deviationReviewFor).not.toBeAny();
expectTypeOf(evaluateCalibrationBand).not.toBeAny();
expectTypeOf(evaluateRecomputedBaselineReleaseGate).not.toBeAny();
expectTypeOf(labelCounterfactualExperiment).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(measureToolBoundary).not.toBeAny();
expectTypeOf(parseCalibrationEvidence).not.toBeAny();
expectTypeOf(runLifecycleDriver).not.toBeAny();
expectTypeOf(runNightlyHarness).not.toBeAny();
expectTypeOf(runPerformanceSuite).not.toBeAny();
expectTypeOf(scoreFarmRun).not.toBeAny();
