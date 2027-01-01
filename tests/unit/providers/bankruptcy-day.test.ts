/** A bankrupt provider day is classified as `bankrupt` and stays rankable. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { bankruptcyReason } from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { ScriptedProvider } from '../../../src/farmbench/providers/scripted.ts';
import { runProviderDay } from '../../../src/farmbench/providers/session.ts';
import {
  availableTools,
  createSession,
} from '../../../src/farmbench/runner/dispatcher.ts';
import {
  isRankable,
  shouldExcludeFromRanking,
} from '../../../src/farmbench/runner/rankability.ts';
import { seasonFailureClass } from '../../../src/farmbench/season/attempt.ts';

// @lat: [[runner-internals#Runner internals#Failure classification]]
describe('provider-day bankruptcy classification', () => {
  test('a bankrupt session ends the day as bankrupt, not round_budget', async () => {
    const run = await createRun({ seed: '1' });
    const opening = run.state;
    const terminal: FarmState = {
      ...opening,
      finance: { ...opening.finance, insolventDays: 3 },
    };
    expect(bankruptcyReason(terminal)).toBe('insolvent');

    const session = createSession({ ...run, state: terminal });
    const provider = new ScriptedProvider(() => ({
      calls: [{ name: 'get_observation', args: {} }],
    }));
    const day = await runProviderDay(session, provider, {
      model: 'bankruptcy-day-test',
      maxRoundsPerPhase: 2,
    });

    expect(day.outcome).toBe('bankrupt');
    expect(day.failureClass ?? null).toBeNull();
    expect(provider.invocations).toBe(0);
    expect(availableTools(session).length).toBeGreaterThan(0);
    expect(
      seasonFailureClass(day.outcome, day.failureClass ?? null),
    ).toBeNull();
    expect(
      shouldExcludeFromRanking({
        outcome: day.outcome,
        failureClass: day.failureClass ?? null,
      }),
    ).toBe(false);
    expect(
      isRankable({
        outcome: day.outcome,
        failureClass: day.failureClass ?? null,
      }),
    ).toBe(true);
  });
});
