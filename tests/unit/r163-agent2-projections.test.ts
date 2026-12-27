/** Round-163 agent-2 sweep: V10 ranked-attempt floor on leaderboard views. */
import { describe, expect, test } from 'bun:test';
import { leaderboardView } from '../../src/_elysia/app/src/redact.ts';
import { MIN_RANKED_ATTEMPTS } from '../../src/farmbench/runner/rankability.ts';

describe('leaderboard attempt floor', () => {
  test('publishes the V10 floor on the season leaderboard view', () => {
    const view = leaderboardView('season-1', {
      basis: 'terminal NAV',
      entries: [],
    } as never);
    expect(view.minimumRankedSamples).toBe(MIN_RANKED_ATTEMPTS);
  });
});
