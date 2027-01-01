/**
 * Post-fix fixed-seed (`seed: "1"`) verification probe for the bankruptcy
 * terminal freeze. Confirms the previously broken pathways now agree.
 *
 * Run: bun prompt_results/agent-extra-readiness/integrity/bankruptcy-terminal-freeze/probes/verify-bankruptcy-freeze.seed1.ts
 */
import { createRun, snapshot } from '../../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import {
  bankruptcyReason,
  scoreFarmRun,
} from '../../../../../src/farmbench/engine/scoring.ts';
import { navFor } from '../../../../../src/farmbench/engine/state/nav.ts';
import type { FarmState } from '../../../../../src/farmbench/engine/state/types.ts';
import {
  availableTools,
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  isRankable,
  shouldExcludeFromRanking,
} from '../../../../../src/farmbench/runner/rankability.ts';
import { runProviderDay } from '../../../../../src/farmbench/providers/session.ts';
import { ScriptedProvider } from '../../../../../src/farmbench/providers/scripted.ts';
import { seasonFailureClass } from '../../../../../src/farmbench/season/attempt.ts';

const run = await createRun({ seed: '1' });
const opening = run.state;
const terminal: FarmState = {
  ...opening,
  finance: { ...opening.finance, insolventDays: 3 },
};
const score = scoreFarmRun(opening, terminal, 'completed');
const snap = snapshot({ ...run, state: terminal });
const observation = buildObservation(terminal, {});

const session = createSession({ ...run, state: terminal });
const breakdown = await invokeTool(session, 'get_nav_breakdown', {});
const forcedSection = (
  (breakdown.data ?? {}) as Record<string, unknown>
)['forced'] as Record<string, unknown>;
const status = await invokeTool(session, 'get_insolvency_status', {});
const credit = await invokeTool(session, 'get_credit_status', {});
const lender = await invokeTool(session, 'get_lender_status', {});
const reflect = await invokeTool(session, 'reflect', {});
const sell = await invokeTool(session, 'sell_spot', {});

const providerSession = createSession({ ...run, state: terminal });
const provider = new ScriptedProvider(() => ({
  calls: [{ name: 'get_observation', args: {} }],
}));
const day = await runProviderDay(providerSession, provider, {
  model: 'verify-model',
  maxRoundsPerPhase: 2,
});

console.log(
  JSON.stringify(
    {
      seed: '1',
      bankruptcyReason: bankruptcyReason(terminal),
      forcedNav: {
        scoreTerminalTotal: score.terminal.total,
        snapshot: snap.navCents,
        observationFinance: observation.finance.navCents,
        observationReason: observation.finance.bankruptcyReason,
        navForForced: navFor(terminal, 'forced').cents,
        navBreakdownForced: forcedSection['totalCents'] ?? null,
        insolvencyPayout: (status.data as Record<string, unknown>)['payoutCents'] ?? null,
        allEqual:
          snap.navCents === score.terminal.total &&
          observation.finance.navCents === score.terminal.total &&
          navFor(terminal, 'forced').cents === score.terminal.total &&
          forcedSection['totalCents'] === score.terminal.total &&
          (status.data as Record<string, unknown>)['payoutCents'] ===
            score.terminal.total,
      },
      credit: {
        approved: (credit.data as Record<string, unknown>)['approved'] ?? null,
        reason: (credit.data as Record<string, unknown>)['reason'] ?? null,
        insolvent: (credit.data as Record<string, unknown>)['insolvent'] ?? null,
        bankruptcyReason:
          (credit.data as Record<string, unknown>)['bankruptcyReason'] ?? null,
        callsBlocked:
          (credit.data as Record<string, unknown>)['callsBlocked'] ?? null,
      },
      lender: {
        insolvent: (lender.data as Record<string, unknown>)['insolvent'] ?? null,
        bankruptcyReason:
          (lender.data as Record<string, unknown>)['bankruptcyReason'] ?? null,
        callsBlocked:
          (lender.data as Record<string, unknown>)['callsBlocked'] ?? null,
      },
      reflect: { code: reflect.code, ok: reflect.ok },
      sellSpotCode: sell.code,
      availableTools: {
        count: availableTools(session).length,
        containsReflect: availableTools(session).includes('reflect'),
        containsGetInsolvencyStatus:
          availableTools(session).includes('get_insolvency_status'),
      },
      providerDay: {
        outcome: day.outcome,
        failureClass: day.failureClass ?? null,
        invocations: provider.invocations,
        seasonFailureClass: seasonFailureClass(
          day.outcome,
          day.failureClass ?? null,
        ),
        rankable: isRankable({
          outcome: day.outcome,
          failureClass: day.failureClass ?? null,
        }),
        excludedFromRanking: shouldExcludeFromRanking({
          outcome: day.outcome,
          failureClass: day.failureClass ?? null,
        }),
      },
    },
    null,
    2,
  ),
);
