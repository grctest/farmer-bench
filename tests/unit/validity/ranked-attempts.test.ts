/** V10's independent ranked-attempt count is recomputed from the sealed manifest. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// Imported before the validity graph on purpose: `tool-validation` owns the
// registry-dependent initializer, so this order avoids the known circular
// TOOL_REGISTRY TDZ in single-file runs.
import '../../../src/farmbench/runner/tool-validation.ts';
import { rankedAttemptCountFromBoardFile } from '../../../src/farmbench/validity/publish-gate.ts';
import { rankedAttemptCountFromManifest } from '../../../src/farmbench/validity/ranked-attempts.ts';

function attempt(modelKey: string, index: number) {
  return {
    runId: `run-${modelKey}-${index}`,
    seasonId: 'season-ranked',
    provider: 'local',
    modelKey,
    seed: `seed-${index}`,
    outcome: 'completed',
    navCents: 1000,
  };
}

describe('ranked attempt counting', () => {
  test('the smallest per-model sample decides the count', () => {
    const attempts = [
      ...Array.from({ length: 5 }, (_, index) => attempt('alpha', index)),
      ...Array.from({ length: 2 }, (_, index) => attempt('beta', index)),
    ];
    expect(rankedAttemptCountFromManifest(attempts)).toBe(2);
    expect(
      rankedAttemptCountFromManifest({ attempts, seasonId: 'season-ranked' }),
    ).toBe(2);
  });

  test('an absent manifest yields zero so V10 fails closed', () => {
    expect(rankedAttemptCountFromManifest(null)).toBe(0);
    expect(rankedAttemptCountFromManifest([])).toBe(0);
  });

  test('a board file must match the sealed attempts, not trust its own count', () => {
    const directory = mkdtempSync(join(tmpdir(), 'farmbench-ranked-board-'));
    try {
      const boardPath = join(directory, 'board.json');
      writeFileSync(
        boardPath,
        JSON.stringify({
          entries: [
            {
              rank: 1,
              runCount: 2,
              runs: [1, 2].map((n) => ({ runId: `run-alpha-${n}` })),
            },
          ],
        }),
      );
      expect(rankedAttemptCountFromBoardFile(boardPath)).toBe(2);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
