/** Leaderboard results. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { mixedRulesetRejection } from '../../../src/farmbench/engine/authorized-probe.ts';
import type {
  FarmOutcome,
  FarmScoreBreakdown,
} from '../../../src/farmbench/engine/scoring.ts';
import {
  buildLeaderboard,
  buildResultProvenance,
  createRunResultRecord,
  createSealedRunResultRecord,
  exportLeaderboard,
  loadRunResultRecords,
  seasonLeaderboardPath,
  validateLeaderboard,
  validateRunResultRecord,
  verifySealedRunResultRecord,
  writeLeaderboard,
  writeRunResultRecord,
} from '../../../src/farmbench/runner/results.ts';
import { writeSeasonManifest } from '../../../src/farmbench/season/manifests.ts';
import type { AttemptManifest } from '../../../src/farmbench/season/orchestration.ts';

/** Result. */
function result(
  modelKey: string,
  runId: string,
  terminalNavCents: number,
  outcome: FarmOutcome = 'completed',
  baseSeed?: string,
) {
  const rankable = outcome === 'completed' || outcome === 'bankrupt';
  return createRunResultRecord(
    {
      seasonId: 'season-1',
      runId,
      provider: 'provider',
      modelKey,
      ...(baseSeed === undefined ? {} : { baseSeed }),
    },
    score(terminalNavCents, outcome),
    undefined,
    undefined,
    undefined,
    rankable ? undefined : true,
    rankable ? undefined : outcome,
  );
}

/** Adds the forced NAV basis a publishable board requires. */
function withForcedBasis<T extends ReturnType<typeof result>>(record: T): T {
  return {
    ...record,
    score: {
      ...record.score,
      terminalBases: {
        holding: record.score.terminal,
        forced: record.score.terminal,
      },
    },
  };
}

/** Score. */
function score(
  terminalNavCents: number,
  outcome: FarmOutcome,
): FarmScoreBreakdown {
  const opening = nav(0);
  const terminal = nav(terminalNavCents);
  return {
    opening,
    terminal,
    profitCents: terminalNavCents,
    profitable: terminalNavCents > 0,
    outcome,
  };
}

/** Nav. */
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

/** Provenance input with the fields every sealed card needs. */
function provenanceInput(
  overrides: Partial<Parameters<typeof buildResultProvenance>[0]> = {},
): Parameters<typeof buildResultProvenance>[0] {
  return {
    rulesHash: 'rules',
    catalogHash: 'catalog',
    scoringHash: 'scoring',
    engineBuildHash: 'engine',
    cliRunnerIdentity: 'runner',
    provider: 'provider',
    modelKey: 'model',
    modelSettings: {},
    horizonDays: 365,
    seasonCommitment: 'commitment',
    bundleHash: 'bundle',
    ...overrides,
  };
}

// @lat: [[unit-runner#Runner unit tests#leaderboard results]]
describe('leaderboard results', () => {
  test('validates score cards and rejects inconsistent score arithmetic', () => {
    const record = result('model', 'run-1', 100);
    expect(validateRunResultRecord(record)).toEqual(record);

    expect(() =>
      validateRunResultRecord({
        ...record,
        score: { ...record.score, profitCents: 101 },
      }),
    ).toThrow(/profit is inconsistent/);
    expect(() =>
      validateRunResultRecord({ ...record, seed: 'must-not-be-published' }),
    ).toThrow(/Invalid run result record/);
  });

  test('ranks model medians, shares exact ties, and audits excluded runs only on request', () => {
    const records = [
      result('z-model', 'z-1', 100),
      result('z-model', 'z-2', 200, 'provider_failure'),
      result('z-model', 'z-3', 300),
      result('a-model', 'a-1', 200),
      result('a-model', 'a-2', 200, 'interrupted'),
      result('a-model', 'a-3', 400),
      result('lower-model', 'l-1', -100, 'bankrupt'),
      result('lower-model', 'l-2', 50, 'agent_failure'),
      result('lower-model', 'l-3', 150),
    ];
    expect(() => buildLeaderboard(records)).toThrow(/Cannot rank/);
    const leaderboard = buildLeaderboard(records, { allowExcluded: true });

    expect(
      leaderboard.entries.map((entry) => [
        entry.rank,
        entry.modelKey,
        entry.medianTerminalNavCents,
      ]),
    ).toEqual([
      [1, 'z-model', 200],
      [1, 'a-model', 200],
      [3, 'lower-model', 50],
    ]);
    expect(leaderboard.entries[0]?.runs).toContainEqual({
      runId: 'z-2',
      openingNavCents: 0,
      terminalNavCents: 200,
      profitCents: 200,
      outcome: 'provider_failure',
    });
    expect(leaderboard.entries[1]?.runs).toContainEqual({
      runId: 'a-2',
      openingNavCents: 0,
      terminalNavCents: 200,
      profitCents: 200,
      outcome: 'interrupted',
    });
    expect(validateLeaderboard(leaderboard)).toEqual(leaderboard);
  });

  test('labels mixed NAV bases and validates single-basis boards', () => {
    const mixed = buildLeaderboard([
      result('model', 'run-complete', 10),
      result('model', 'run-bankrupt', -5, 'bankrupt'),
    ]);
    expect(mixed.entries[0]?.navBasis).toBe('mixed');

    const forced = buildLeaderboard([
      result('model', 'run-bankrupt-a', -5, 'bankrupt'),
      result('model', 'run-bankrupt-b', -10, 'bankrupt'),
    ]);
    expect(forced.entries[0]?.navBasis).toBe('forced');
    expect(validateLeaderboard(forced)).toEqual(forced);
  });

  test('single-ruleset probe boards pass the mixed-ruleset guard as a no-op', () => {
    const entries = [
      { rulesetId: 'realism_v1', digest: 'digest-a' },
      { rulesetId: 'realism_v1', digest: 'digest-b' },
    ];
    expect(mixedRulesetRejection(entries)).toEqual({
      rejected: false,
      reason: 'single ruleset',
    });
    expect(mixedRulesetRejection([])).toEqual({
      rejected: false,
      reason: 'single ruleset',
    });
  });

  test('exports even-N medians as the rounded mean; rejects mixed seasons, duplicates, and uneven samples', () => {
    const even = buildLeaderboard([
      result('model', 'run-1', 10),
      result('model', 'run-2', 21),
    ]);
    expect(even.entries[0]?.medianTerminalNavCents).toBe(16);
    expect(even.entries[0]?.runs).toHaveLength(2);
    expect(validateLeaderboard(even)).toEqual(even);
  });

  test('rejects mixed seasons and duplicate runs but ranks uneven samples', () => {
    expect(() =>
      buildLeaderboard([
        result('model', 'run-1', 10),
        {
          ...result('model', 'run-2', 20),
          seasonId: 'season-2',
        },
      ]),
    ).toThrow(/one season/);
    expect(() =>
      buildLeaderboard([
        result('model', 'run-1', 10),
        result('model', 'run-1', 20),
        result('model', 'run-3', 30),
      ]),
    ).toThrow(/Duplicate run result/);
    // Uneven model samples are allowed: excluded attempts shrink one side,
    // and each entry carries its own runCount for auditability.
    const uneven = buildLeaderboard([
      result('model', 'run-1', 10),
      result('model', 'run-2', 20),
      result('model', 'run-3', 30),
      result('other', 'other-1', 10),
    ]);
    expect(uneven.entries).toHaveLength(2);
    expect(
      uneven.entries.find((entry) => entry.modelKey === 'model')
        ?.medianTerminalNavCents,
    ).toBe(20);
    expect(
      uneven.entries.find((entry) => entry.modelKey === 'model')?.runCount,
    ).toBe(3);
    expect(
      uneven.entries.find((entry) => entry.modelKey === 'other')?.runCount,
    ).toBe(1);
    expect(validateLeaderboard(uneven)).toEqual(uneven);
  });

  test('persists immutable score cards and exports a leaderboard from disk', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-results-'));
    try {
      const first = withForcedBasis(result('model', 'run-1', 100));
      const second = withForcedBasis(
        result('model', 'run-2', 200, 'provider_failure'),
      );
      const third = withForcedBasis(result('model', 'run-3', 300));
      // A publishable board needs the minimum ranked sample per model.
      const extras = [4, 5, 6, 7].map((n) =>
        withForcedBasis(result('model', `run-${n}`, n * 100)),
      );
      const records = [first, second, third, ...extras];
      const firstPath = await writeRunResultRecord(dataDir, first);
      expect(await readFile(firstPath, 'utf8')).not.toContain('"seed"');
      expect(await writeRunResultRecord(dataDir, first)).toBe(firstPath);
      await expect(
        writeRunResultRecord(dataDir, result('model', 'run-1', 101)),
      ).rejects.toThrow(/Conflicting run result/);      await writeRunResultRecord(dataDir, second);
      await writeRunResultRecord(dataDir, third);
      for (const extra of extras) await writeRunResultRecord(dataDir, extra);

      expect(await loadRunResultRecords(dataDir, 'season-1')).toEqual(records);
      const leaderboard = await exportLeaderboard(dataDir, 'season-1');
      expect(leaderboard).toEqual(
        buildLeaderboard(
          records.filter((record) => record.excludedFromRanking !== true),
          { basis: 'forced', publication: true },
        ),
      );
      expect(await exportLeaderboard(dataDir, 'season-1')).toEqual(leaderboard);
      expect(
        validateLeaderboard(
          JSON.parse(
            await readFile(seasonLeaderboardPath(dataDir, 'season-1'), 'utf8'),
          ),
        ),
      ).toEqual(leaderboard);

      await writeFile(
        firstPath,
        JSON.stringify({
          ...first,
          score: { ...first.score, profitCents: 101 },
        }),
      );
      await expect(loadRunResultRecords(dataDir)).rejects.toThrow(
        /profit is inconsistent/,
      );
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test('a sealed fingerprint binds the scored payload and old seals fail closed', () => {
    const provenance = buildResultProvenance(provenanceInput());
    const first = createSealedRunResultRecord(
      result('model', 'sealed-1', 100),
      provenance,
    );
    const second = createSealedRunResultRecord(
      result('model', 'sealed-2', 200),
      provenance,
    );
    expect(first.provenanceFingerprint).not.toBe(second.provenanceFingerprint);
    expect(() =>
      verifySealedRunResultRecord({
        ...second,
        provenance: first.provenance,
        provenanceFingerprint: first.provenanceFingerprint,
      }),
    ).toThrow(/fingerprint/);
    const { sealVersion, ...legacy } = second;
    void sealVersion;
    expect(() => verifySealedRunResultRecord(legacy)).toThrow();
    const board = buildLeaderboard([second]);
    expect(board.entries[0]?.medianRun).toMatchObject({
      runId: 'sealed-2',
      schemaVersion: 2,
    });
    expect(validateLeaderboard(board)).toEqual(board);
  });

  test('provenance threads the resolved run config and falls back to engine defaults', () => {
    const explicit = buildResultProvenance(
      provenanceInput({
        rulesetId: 'standard',
        livestockDetail: 'herd',
        spatialCellM: 5,
      }),
    );
    expect([
      explicit.rulesetId,
      explicit.livestockDetail,
      explicit.spatialCellM,
    ]).toEqual(['standard', 'herd', 5]);
    const defaulted = buildResultProvenance(provenanceInput());
    expect([
      defaulted.rulesetId,
      defaulted.livestockDetail,
      defaulted.spatialCellM,
    ]).toEqual(['realism_v1', 'individual', 1]);
  });

  test('leaderboard publication treats baseSeed as a commitment but rejects a raw seed', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-results-seeds-'));
    try {
      const attempt = {
        runId: 'seed-season:model:public-base:2',
        seasonId: 'seed-season',
        provider: 'provider',
        modelKey: 'model',
        seed: 'public-base:replicate:2',
        baseSeed: 'public-base',
        outcome: 'completed',
        failureClass: null,
        score: score(100, 'completed'),
        navCents: 100,
        navBasis: 'holding',
        excludedFromRanking: false,
        openingNavCents: 0,
        stateHash: 'state',
        transcriptRounds: 1,
        usage: { promptTokens: 1, completionTokens: 1, totalTokens: 2 },
        latencyMs: 1,
        stance: 'none',
        inspectionProbability: 0.1,
        contextSource: 'default',
        contextTokens: null,
        promptTemplateHash: 'template',
        noActionResponses: 0,
        malformedResponses: 0,
      } satisfies AttemptManifest;
      await writeSeasonManifest(dataDir, 'seed-season', [attempt]);
      const board = (baseSeed: string) =>
        buildLeaderboard([
          createRunResultRecord(
            {
              seasonId: 'seed-season',
              runId: 'run-1',
              provider: 'provider',
              modelKey: 'model',
              baseSeed,
            },
            score(100, 'completed'),
          ),
        ]);
      await expect(
        writeLeaderboard(dataDir, board('public-base'), 'seed-season'),
      ).resolves.toContain('leaderboard.json');
      await expect(
        writeLeaderboard(
          dataDir,
          board('public-base:replicate:2'),
          'seed-season',
        ),
      ).rejects.toThrow(/seed/);
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test('publication counts distinct seeds, not rows', () => {
    const oneSeed = [0, 1, 2, 3, 4].map((index) =>
      result(
        'model-a',
        `run-same-${index}`,
        100 + index,
        'completed',
        'base-1',
      ),
    );
    // Five rows but one seed: a harness replacement retries its seed.
    expect(() => buildLeaderboard(oneSeed, { publication: true })).toThrow(
      /fewer than 5 ranked attempts/,
    );
    const distinct = [0, 1, 2, 3, 4].map((index) =>
      result(
        'model-a',
        `run-distinct-${index}`,
        100 + index,
        'completed',
        `base-${index}`,
      ),
    );
    expect(
      buildLeaderboard(distinct, { publication: true }).entries,
    ).toHaveLength(1);
  });

  test('rejects mixed provenance identities and a missing requested NAV basis', () => {
    const withIdentity = (runId: string, rulesHash: string) =>
      createRunResultRecord(
        {
          seasonId: 'season-1',
          runId,
          provider: 'provider',
          modelKey: 'model',
        },
        score(100, 'completed'),
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        buildResultProvenance(provenanceInput({ rulesHash })),
      );
    expect(() =>
      buildLeaderboard([
        withIdentity('run-1', 'rules-a'),
        withIdentity('run-2', 'rules-b'),
      ]),
    ).toThrow(/provenance identity/);
    expect(() =>
      buildLeaderboard([result('model', 'run-1', 100)], {
        basis: 'forced',
      }),
    ).toThrow(/forced basis/);
    expect(() =>
      buildLeaderboard([result('model', 'run-1', 100)], {
        basis: 'holding',
      }),
    ).toThrow(/holding basis/);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildLeaderboard).not.toBeAny();
expectTypeOf(createRunResultRecord).not.toBeAny();
expectTypeOf(exportLeaderboard).not.toBeAny();
expectTypeOf(loadRunResultRecords).not.toBeAny();
expectTypeOf(seasonLeaderboardPath).not.toBeAny();
expectTypeOf(validateLeaderboard).not.toBeAny();
expectTypeOf(validateRunResultRecord).not.toBeAny();
expectTypeOf(writeRunResultRecord).not.toBeAny();
