/** Realism performance-parity gate: profile identity, parities and live grid label. */
import { describe, expect, test } from 'bun:test';
import {
  checksumScalar,
  hashF32,
} from '../../../src/farmbench/engine/spatial/parallel/kernels.ts';
import {
  checkBudget,
  comparePerformanceProfile,
  LIVE_GRID_NIGHT_CLOSE_CELLS,
  liveGridNightCloseCellClose,
  type NightCloseParity,
  PERFORMANCE_BASELINE,
  type PerformanceProfile,
  type PerformanceSample,
  performanceProfileGate,
  REQUIRED_PROFILE_LABELS,
  type RulesetParity,
} from '../../../src/farmbench/validity/performance.ts';

function parityEntry(shardCount: number): NightCloseParity {
  const value = 0.5;
  const digest = hashF32([value]);
  return {
    shardCount,
    syncValue: value,
    shardedValue: value,
    bitIdentical: true,
    checksumIdentical: true,
    syncChecksum: checksumScalar(value),
    shardedChecksum: checksumScalar(value),
    syncDigest: digest,
    shardedDigest: digest,
    workerCounts: { sync: 0, sharded: shardCount },
    pass: true,
  };
}

function rulesetParity(pass = true): RulesetParity {
  return {
    seed: '1',
    ticks: 16,
    realismDomainsActive: true,
    openingNavCents: 100,
    standardOpeningNavCents: 100,
    openingHash: 'opening-hash',
    standardOpeningHash: 'opening-hash',
    openingHashIdentical: true,
    realismFinalNavCents: 100,
    standardFinalNavCents: 100,
    realismHash: pass ? 'realism-hash' : 'leaked-hash',
    standardHash: 'standard-hash',
    controlHash: 'standard-hash',
    hashIdentical: pass,
    navIdentical: true,
    pass,
  };
}

function sample(label: string): PerformanceSample {
  return {
    label,
    p50Ms: 1,
    p95Ms: 1,
    maxMs: 1,
    samplesMs: [1],
    cpuUserMs: 0,
    cpuSystemMs: 0,
    heapDeltaBytes: 0,
    category: 'engine',
  };
}

function validProfile(): PerformanceProfile {
  const samples = REQUIRED_PROFILE_LABELS.map((label) =>
    label === 'grid_night_close'
      ? {
          ...sample(label),
          parity: parityEntry(0),
          parities: [1, 2, 4, 8].map((shardCount) => parityEntry(shardCount)),
        }
      : sample(label),
  );
  return {
    schemaVersion: 1,
    generatedAt: '2026-01-01T00:00:00.000Z',
    platform: 'test',
    nodeVersion: 'test',
    warmupSamples: 0,
    timedSamples: 1,
    samples,
    seed: 'performance-profile',
    catalogHash: 'catalog-hash',
    rulesetId: 'realism_v1',
    spatial: { cellM: 1, zonesEnabled: true, gridEnabled: true },
    realismDomainsActive: true,
    rulesetParity: rulesetParity(),
  };
}

describe('performance profile identity and ruleset-parity gate', () => {
  // @lat: [[unit-validity#Validity unit tests#realism-parity-gate]]
  test('a fully identified profile with passing parity passes', () => {
    const verdict = performanceProfileGate(validProfile(), { strict: true });
    expect(verdict.failures).toEqual([]);
    expect(verdict.pass).toBe(true);
    expect(verdict.rulesetParity?.pass).toBe(true);
  });

  test('a profile without ruleset parity fails closed', () => {
    const profile = validProfile();
    const { rulesetParity: _removed, ...rest } = profile;
    const verdict = performanceProfileGate(rest as PerformanceProfile);
    expect(verdict.pass).toBe(false);
    expect(verdict.failures).toContain('rulesetParity: missing from profile');
  });

  test('a failed ruleset parity verdict fails the profile gate', () => {
    const verdict = comparePerformanceProfile({
      ...validProfile(),
      rulesetParity: rulesetParity(false),
    });
    expect(verdict.pass).toBe(false);
    expect(
      verdict.failures.some((line) => line.startsWith('rulesetParity:')),
    ).toBe(true);
  });

  test('a profile missing seed/catalog/ruleset/spatial identity fails closed', () => {
    const profile = validProfile();
    const {
      seed: _seed,
      catalogHash: _catalogHash,
      rulesetId: _rulesetId,
      spatial: _spatial,
      ...rest
    } = profile;
    const verdict = comparePerformanceProfile(rest as PerformanceProfile);
    expect(verdict.pass).toBe(false);
    for (const field of ['seed', 'catalogHash', 'rulesetId', 'spatial']) {
      expect(
        verdict.failures.some((line) =>
          line.includes(`profile identity: ${field}`),
        ),
      ).toBe(true);
    }
  });

  test('the aggregate sentinel cannot replace the per-shard parities array', () => {
    const profile = validProfile();
    const samples = profile.samples.map((entry) =>
      entry.label === 'grid_night_close'
        ? { ...entry, parity: parityEntry(0), parities: undefined }
        : entry,
    );
    const verdict = comparePerformanceProfile({ ...profile, samples });
    expect(verdict.pass).toBe(false);
    expect(verdict.failures).toContain(
      'grid_night_close: parity records are missing',
    );
  });

  test('the live grid Night-close label is required and baselined', () => {
    expect(REQUIRED_PROFILE_LABELS).toContain('grid_live_night_close');
    const expected = PERFORMANCE_BASELINE.expectedP95Ms.grid_live_night_close;
    expect(expected).toBeCloseTo(53.64, 2);
  });
});

describe('realism budget boundaries and live grid fixture', () => {
  test('an enforced budget flips pass across the limit and provisional stays advisory', () => {
    expect(checkBudget('observation', 25).pass).toBe(true);
    expect(checkBudget('observation', 26).pass).toBe(false);
    expect(checkBudget('tick', 5_000).pass).toBe(false);
    expect(checkBudget('tick', 5_000).provisional).toBe(true);
  });

  test('the live grid close runs over the real 161,800-cell field geometry', () => {
    expect(LIVE_GRID_NIGHT_CLOSE_CELLS).toBe(161_800);
    const close = liveGridNightCloseCellClose();
    const value = close();
    expect(Number.isFinite(value)).toBe(true);
    expect(value).toBeGreaterThan(0);
  }, 60_000);
});
