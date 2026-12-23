/** Least-loss evaluation signal discloses its sample size. */
import { describe, expect, test } from 'bun:test';
import {
  isRankableOutcome,
  leastLossRanking,
  leastLossSummary,
  MIN_RANKED_ATTEMPTS,
  RANKABLE_OUTCOMES,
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

  test('mutating the exported outcome view cannot change the policy', () => {
    const view = RANKABLE_OUTCOMES as Set<string>;
    view.add('agent_failure');
    view.delete('completed');
    expect(isRankableOutcome('agent_failure')).toBe(false);
    expect(isRankableOutcome('completed')).toBe(true);
  });
});
