/** Least-loss evaluation signal discloses its sample size. */
import { describe, expect, test } from 'bun:test';
import {
  countRankedSamples,
  isRankableOutcome,
  leastLossRanking,
  leastLossSummary,
  MIN_RANKED_ATTEMPTS,
  RANKABLE_OUTCOMES,
  rankedSampleKey,
} from '../../../src/farmbench/runner/rankability.ts';
import type { AttemptManifest } from '../../../src/farmbench/season/orchestration.ts';

function attempt(runId: string, navCents: number): AttemptManifest {
  return {
    runId,
    modelKey: 'model',
    navCents,
    openingNavCents: 1_000,
    outcome: 'completed',
  } as unknown as AttemptManifest;
}

// @lat: [[unit-runner#Runner unit tests#least-loss sample disclosure]]
describe('least-loss sample disclosure', () => {
  test('a short ranking carries the minimum and the marker', () => {
    const summary = leastLossSummary(
      leastLossRanking([attempt('run-1', 900)]),
    );
    expect(summary).toMatchObject({
      attempts: 1,
      minimumRankedSamples: MIN_RANKED_ATTEMPTS,
      smallSample: true,
    });
  });

  test('a full ranking is not marked small', () => {
    const rows = Array.from({ length: MIN_RANKED_ATTEMPTS }, (_, index) =>
      attempt(`run-${index}`, 900 + index),
    );
    const summary = leastLossSummary(leastLossRanking(rows));
    expect(summary.attempts).toBe(MIN_RANKED_ATTEMPTS);
    expect(summary.smallSample).toBe(false);
  });

  test('the published outcome view is the live policy object', () => {
    for (const outcome of ['completed', 'bankrupt', 'agent_failure']) {
      expect(RANKABLE_OUTCOMES.has(outcome)).toBe(isRankableOutcome(outcome));
    }
    expect([...RANKABLE_OUTCOMES].sort()).toEqual(['bankrupt', 'completed']);
  });
});

// @lat: [[unit-runner#Runner unit tests#least-loss sample disclosure]]
describe('ranked sample identity', () => {
  test('replicates of one committed seed are distinct samples', () => {
    const replicates = Array.from({ length: MIN_RANKED_ATTEMPTS }, (_, index) => ({
      baseSeed: '1',
      runNumber: index + 1,
    }));
    expect(countRankedSamples(replicates)).toBe(MIN_RANKED_ATTEMPTS);
  });

  test('a same-seed replacement collapses into its original sample', () => {
    expect(
      rankedSampleKey({ seed: '1', runNumber: 1 }),
    ).toBe(rankedSampleKey({ seed: '1', runNumber: 1 }));
    expect(
      countRankedSamples([
        { baseSeed: '1', runNumber: 1 },
        { baseSeed: '1', runNumber: 1 },
        { baseSeed: '2', runNumber: 1 },
      ]),
    ).toBe(2);
  });
});
