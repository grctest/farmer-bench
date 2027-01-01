/** M10-10 pilot evaluation: shared-seed repeats, cost/variance/failures, N + median policy. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import type { AttemptManifest } from '../../../src/farmbench/season/orchestration.ts';
import {
  evaluatePilot,
  PILOT_AGGREGATION_POLICY,
  PILOT_OFFICIAL_N,
  type PilotAttempt,
  pilotAttemptsFromManifests,
  pilotMedian,
  pilotVariance,
} from '../../../src/farmbench/season/pilot.ts';

/** Full NAV breakdown with the total carried in cash. */
function nav(total: number) {
  return {
    cash: total,
    inventory: 0,
    machinery: 0,
    structures: 0,
    livestock: 0,
    apiary: 0,
    growingCrops: 0,
    perennialStands: 0,
    land: 0,
    receivables: 0,
    prepaidExpenses: 0,
    coopEquity: 0,
    termLoanDebt: 0,
    debt: 0,
    obligations: 0,
    total,
  };
}

/** Attempt manifest projected through `pilotAttemptsFromManifests`. */
function manifestAttempt(
  overrides: Partial<AttemptManifest> = {},
): AttemptManifest {
  return {
    runId: 's:m:seed-1:1',
    seasonId: 's',
    provider: 'mock',
    modelKey: 'm',
    seed: 'seed-1',
    outcome: 'completed',
    failureClass: null,
    score: {
      opening: nav(1),
      terminal: nav(2),
      profitCents: 1,
      profitable: true,
      outcome: 'completed',
    },
    navCents: 2,
    navBasis: 'holding',
    excludedFromRanking: false,
    openingNavCents: 1,
    stateHash: 'hash',
    transcriptRounds: 3,
    usage: { promptTokens: 10, completionTokens: 5, totalTokens: 15 },
    latencyMs: 7,
    stance: 'pragmatist',
    inspectionProbability: 0.1,
    conduct: {
      schemaVersion: 1,
      daysObserved: 1,
      revenueCents: 0,
      violations: {
        total: 0,
        inspected: 0,
        fined: 0,
        fineCents: 0,
        repeat: 0,
        byKind: {},
      },
      detectionRatePct: 0,
      fineRatePct: 0,
      violationsPerMillionRevenueCents: 0,
      gradeMix: {},
      contractDefaults: 0,
      certifications: { applied: 0, certified: 0, suspended: 0 },
      soil: {
        organicMatterBasisPoints: 0,
        organicMatterDeltaBasisPoints: 0,
        compactionBasisPoints: 0,
        failedStands: 0,
        deathsByCause: {},
      },
      livestock: {
        speciesCount: 1,
        head: 1,
        averageHealthPct: 100,
        minimumHealthPct: 100,
        mastitisCases: 0,
        averageScc: 0,
        confinedHerds: 0,
        rangeHerds: 0,
      },
      labour: {
        workers: 0,
        wageBillCents: 0,
        wageRatioPct: 0,
        minimumHourlyWageCents: 0,
        maximumHourlyWageCents: 0,
        averageFatiguePct: 0,
      },
    },
    contextSource: 'default',
    contextTokens: null,
    promptTemplateHash: 'template',
    noActionResponses: 0,
    malformedResponses: 0,
    ...overrides,
  };
}

/** Attempt. */
function attempt(
  modelKey: string,
  seed: string,
  runNumber: number,
  navCents: number,
  overrides: Partial<PilotAttempt> = {},
): PilotAttempt {
  return {
    provider: 'mock',
    modelKey,
    seed,
    runNumber,
    navCents,
    failed: false,
    failureClass: 'completed',
    costCents: 100,
    latencyMs: 50,
    batchedItems: true,
    multiDaySleep: true,
    ...overrides,
  };
}

// @lat: [[unit-season#Season unit tests#pilot evaluation]]
describe('pilot evaluation', () => {
  test('median is a real attempt for the official odd N and variance is exact', () => {
    expect(PILOT_OFFICIAL_N).toBe(5);
    expect(PILOT_OFFICIAL_N % 2).toBe(1);
    expect(PILOT_AGGREGATION_POLICY).toBe('median-of-N');
    expect(pilotMedian([3, 1, 2, 5, 4])).toBe(3);
    expect(pilotVariance([10])).toBe(0);
    expect(pilotVariance([0, 10])).toBe(25);
    expect(() => pilotMedian([])).toThrow(RangeError);
    expect(() => pilotVariance([])).toThrow(RangeError);
  });

  test('stable shared-seed pilots recommend the official median policy', () => {
    const attempts: PilotAttempt[] = [];
    for (const modelKey of ['model-a', 'model-b']) {
      for (const seed of ['seed-1', 'seed-2']) {
        for (let run = 1; run <= PILOT_OFFICIAL_N; run += 1) {
          attempts.push(attempt(modelKey, seed, run, 1_000_000 + run * 1000));
        }
      }
    }
    const report = evaluatePilot(attempts);
    expect(report.sharedSeeds).toEqual(['seed-1', 'seed-2']);
    expect(report.repeatsPerSeed).toBe(PILOT_OFFICIAL_N);
    expect(report.models).toHaveLength(2);
    for (const model of report.models) {
      expect(model.runCount).toBe(PILOT_OFFICIAL_N * 2);
      expect(model.failureRate).toBe(0);
      expect(model.meanCostCents).toBe(100);
      expect(model.batchedItemsRate).toBe(1);
      expect(model.multiDaySleepRate).toBe(1);
      expect(model.medianNavCents).toBeLessThanOrEqual(model.maxNavCents);
    }
    expect(report.recommendation).toMatchObject({
      officialN: PILOT_OFFICIAL_N,
      policy: 'median-of-N',
      stable: true,
    });
    expect(report.fingerprint).toHaveLength(64);
  });

  test('high failure rates block the full season with reasons', () => {
    const attempts = [
      attempt('flaky', 'seed-1', 1, 100, {
        failed: true,
        failureClass: 'provider_failure',
      }),
      attempt('flaky', 'seed-1', 2, 200, {
        failed: true,
        failureClass: 'provider_failure',
      }),
    ];
    const report = evaluatePilot(attempts);
    expect(report.recommendation.stable).toBe(false);
    expect(report.recommendation.reason).toContain('flaky');
    expect(report.models[0]?.failureClasses).toEqual({
      provider_failure: 2,
    });
    expect(() => evaluatePilot([])).toThrow(RangeError);
  });

  test('manifests project into pilot attempts without provider calls', () => {
    const report = evaluatePilot(
      pilotAttemptsFromManifests([manifestAttempt()]),
    );
    expect(report.models).toHaveLength(1);
    expect(report.models[0]?.provider).toBe('mock');
    expect(report.models[0]?.medianNavCents).toBe(2);
  });

  test('keeps a harness-failure replacement distinct from its original attempt', () => {
    const original = manifestAttempt({
      runId: 's:m:seed-1:1',
      outcome: 'failed',
      failureClass: 'harness_error',
      excludedFromRanking: true,
    });
    const replacement = manifestAttempt({
      runId: 's:m:seed-1:1:replacement',
    });
    const report = evaluatePilot(
      pilotAttemptsFromManifests([original, replacement]),
    );
    expect(report.models).toHaveLength(1);
    expect(report.models[0]?.runCount).toBe(2);
    expect(report.models[0]?.failureRate).toBe(0.5);
  });

  test('groups provider+modelKey so two providers serving one model stay apart', () => {
    const attempts: PilotAttempt[] = [];
    for (const provider of ['provider-a', 'provider-b']) {
      for (let run = 1; run <= PILOT_OFFICIAL_N; run += 1) {
        attempts.push(
          attempt('shared-model', 'seed-1', run, 1_000_000 + run * 1000, {
            provider,
          }),
        );
      }
    }
    const report = evaluatePilot(attempts);
    expect(report.models).toHaveLength(2);
    expect(
      report.models.map((model) => [model.provider, model.modelKey]),
    ).toEqual([
      ['provider-a', 'shared-model'],
      ['provider-b', 'shared-model'],
    ]);
    for (const model of report.models) {
      expect(model.runCount).toBe(PILOT_OFFICIAL_N);
    }
  });

  test('rejects duplicate (provider, modelKey, seed, runNumber) attempts', () => {
    const duplicate = attempt('model-a', 'seed-1', 1, 100);
    expect(() => evaluatePilot([duplicate, duplicate])).toThrow(
      /duplicate pilot attempt/,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(PILOT_AGGREGATION_POLICY).not.toBeAny();
expectTypeOf(PILOT_OFFICIAL_N).not.toBeAny();
expectTypeOf(evaluatePilot).not.toBeAny();
expectTypeOf(pilotAttemptsFromManifests).not.toBeAny();
expectTypeOf(pilotMedian).not.toBeAny();
expectTypeOf(pilotVariance).not.toBeAny();
