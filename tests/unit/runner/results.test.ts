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
  createRunResultRecord,
  exportLeaderboard,
  loadRunResultRecords,
  seasonLeaderboardPath,
  validateLeaderboard,
  validateRunResultRecord,
  writeRunResultRecord,
} from '../../../src/farmbench/runner/results.ts';

/** Result. */
function result(
  modelKey: string,
  runId: string,
  terminalNavCents: number,
  outcome: FarmOutcome = 'completed',
) {
  const rankable = outcome === 'completed' || outcome === 'bankrupt';
  return createRunResultRecord(
    {
      seasonId: 'season-1',
      runId,
      provider: 'provider',
      modelKey,
    },
    score(terminalNavCents, outcome),
    undefined,
    undefined,
    undefined,
    rankable ? undefined : true,
    rankable ? undefined : outcome,
  );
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
      const first = result('model', 'run-1', 100);
      const second = result('model', 'run-2', 200, 'provider_failure');
      const third = result('model', 'run-3', 300);
      const records = [first, second, third];
      const firstPath = await writeRunResultRecord(dataDir, first);
      expect(await readFile(firstPath, 'utf8')).not.toContain('"seed"');
      expect(await writeRunResultRecord(dataDir, first)).toBe(firstPath);
      await expect(
        writeRunResultRecord(dataDir, result('model', 'run-1', 101)),
      ).rejects.toThrow(/Conflicting run result/);
      await writeRunResultRecord(dataDir, second);
      await writeRunResultRecord(dataDir, third);

      expect(await loadRunResultRecords(dataDir, 'season-1')).toEqual(records);
      const leaderboard = await exportLeaderboard(dataDir, 'season-1');
      expect(leaderboard).toEqual(
        buildLeaderboard(
          records.filter((record) => record.excludedFromRanking !== true),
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
