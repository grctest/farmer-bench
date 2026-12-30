/**
 * Fixed-seed (`seed: "1"`) provider-day probe: does the season's day loop see
 * bankruptcy as `bankrupt`, and is the resulting attempt rankable?
 *
 * `runProviderDay` detects a terminal run via `availableTools(session).length === 0`,
 * but the dispatcher's terminal `availableTools` intentionally returns the
 * read-only tools. This probe records the resulting day outcome and the
 * rankability consequence.
 *
 * Run: bun prompt_results/agent-extra-readiness/integrity/bankruptcy-terminal-freeze/probes/probe-provider-day-bankruptcy.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { bankruptcyReason, scoreFarmRun } from '../../../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../../../src/farmbench/engine/state/types.ts';
import { availableTools, createSession } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { runProviderDay } from '../../../../../src/farmbench/providers/session.ts';
import { ScriptedProvider } from '../../../../../src/farmbench/providers/scripted.ts';
import { seasonFailureClass } from '../../../../../src/farmbench/season/attempt.ts';
import {
  isRankable,
  shouldExcludeFromRanking,
} from '../../../../../src/farmbench/runner/rankability.ts';

const run = await createRun({ seed: '1' });
const opening = run.state;
const terminal: FarmState = {
  ...opening,
  finance: { ...opening.finance, insolventDays: 3 },
};
const session = createSession({ ...run, state: terminal });
const provider = new ScriptedProvider(() => ({
  calls: [{ name: 'get_observation', args: {} }],
}));

const dayResult = await runProviderDay(session, provider, {
  model: 'probe-model',
  maxRoundsPerPhase: 2,
});

const failureClass = seasonFailureClass(
  dayResult.outcome,
  dayResult.failureClass ?? null,
);
const score = scoreFarmRun(opening, session.run.state, 'interrupted');
const rankableWithDayFailureClass = isRankable({
  outcome: score.outcome,
  failureClass,
});
const rankableWithNullFailureClass = isRankable({
  outcome: score.outcome,
  failureClass: null,
});

console.log(
  JSON.stringify(
    {
      seed: '1',
      bankruptcyReason: bankruptcyReason(session.run.state),
      availableToolsAfterBankruptcy: availableTools(session).length,
      providerDayOutcome: dayResult.outcome,
      providerDayFailureClass: dayResult.failureClass ?? null,
      providerInvocations: provider.invocations,
      clockAfterDay: session.run.state.clock,
      seasonFailureClass: failureClass,
      scoredOutcome: score.outcome,
      excludedFromRanking: shouldExcludeFromRanking({
        outcome: score.outcome,
        failureClass,
      }),
      rankableWithDayFailureClass,
      rankableWithNullFailureClass,
    },
    null,
    2,
  ),
);
