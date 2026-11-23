/** Per-attempt content hashes sealed into the season manifest. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  attemptContentHash,
  createSeasonManifestBundle,
  type SeasonManifestBundle,
  sealManifestContentHashes,
} from '../../../src/farmbench/season/manifests.ts';
import type { AttemptManifest } from '../../../src/farmbench/season/orchestration.ts';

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

/** Manifest. */
function manifest(runId: string, navCents: number): AttemptManifest {
  return {
    runId,
    seasonId: 'seal-season',
    provider: 'mock',
    modelKey: 'model',
    seed: 'seed',
    outcome: 'completed',
    failureClass: null,
    score: {
      opening: nav(1),
      terminal: nav(navCents),
      profitCents: navCents - 1,
      profitable: true,
      outcome: 'completed',
    },
    navCents,
    navBasis: 'holding',
    excludedFromRanking: false,
    openingNavCents: 1,
    stateHash: `state-${runId}`,
    transcriptRounds: 1,
    usage: { promptTokens: 1, completionTokens: 1, totalTokens: 2 },
    latencyMs: 1,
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
  };
}

// @lat: [[unit-season#Season unit tests#season manifest seal]]
describe('season manifest seal', () => {
  test('content hashes bind the scored core and detect tampering', () => {
    const first = manifest('run-1', 100);
    const hash = attemptContentHash(first);
    expect(hash).toHaveLength(64);
    expect(attemptContentHash({ ...first, contentHash: hash })).toBe(hash);
    expect(attemptContentHash({ ...first, navCents: 101 })).not.toBe(hash);
  });

  test('excludes wall-clock latency and environment evidence from the hash', () => {
    const first = manifest('run-1', 100);
    const hash = attemptContentHash(first);
    expect(attemptContentHash({ ...first, latencyMs: 4321 })).toBe(hash);
    expect(
      attemptContentHash({
        ...first,
        attemptWarnings: ['telemetry: noisy', 'observer: noisy'],
        contextError: 'environment dependent',
      }),
    ).toBe(hash);
    expect(attemptContentHash({ ...first, navCents: 101 })).not.toBe(hash);
    expect(
      attemptContentHash({
        ...first,
        modelSettings: { toolMode: 'explicit' },
      }),
    ).not.toBe(hash);
  });

  test('bundles seal when every attempt carries a hash, else omit', () => {
    const sealed: SeasonManifestBundle = createSeasonManifestBundle(
      'seal-season',
      [
        {
          ...manifest('run-1', 100),
          contentHash: attemptContentHash(manifest('run-1', 100)),
        },
        {
          ...manifest('run-2', 200),
          contentHash: attemptContentHash(manifest('run-2', 200)),
        },
      ],
    );
    expect(sealed.archiveSeal).toHaveLength(64);
    expect(sealed.archiveSeal).toBe(sealManifestContentHashes(sealed.attempts));
    const unsealed = createSeasonManifestBundle('seal-season', [
      manifest('run-1', 100),
    ]);
    expect(unsealed.archiveSeal).toBeUndefined();
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(attemptContentHash).not.toBeAny();
expectTypeOf(createSeasonManifestBundle).not.toBeAny();
expectTypeOf(sealManifestContentHashes).not.toBeAny();
