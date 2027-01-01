/** Terminated (bankrupt) runs freeze every read/settlement surface identically. */
import { describe, expect, test } from 'bun:test';
import { createRun, snapshot } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { scoreFarmRun } from '../../../src/farmbench/engine/scoring.ts';
import { navFor } from '../../../src/farmbench/engine/state/nav.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  availableTools,
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

async function bankruptSetup() {
  const run = await createRun({ seed: '1' });
  const opening = run.state;
  const terminal: FarmState = {
    ...opening,
    finance: { ...opening.finance, insolventDays: 3 },
  };
  return { run, opening, terminal };
}

// @lat: [[scoring#Scoring and benchmark#NAV and outcomes]]
describe('bankruptcy terminal freeze consistency', () => {
  test('snapshot, observation, nav tool and payout publish one forced NAV', async () => {
    const { run, opening, terminal } = await bankruptSetup();
    const score = scoreFarmRun(opening, terminal, 'completed');
    expect(score.outcome).toBe('bankrupt');
    const terminalNav = score.terminal.total;

    const snap = snapshot({ ...run, state: terminal });
    expect(snap.navBasis).toBe('forced');
    expect(snap.navCents).toBe(terminalNav);

    const observation = buildObservation(terminal, {});
    expect(observation.finance.navCents).toBe(terminalNav);
    expect(observation.finance.bankruptcyReason).toBe('insolvent');
    expect(observation.nav?.basis).toBe('forced');
    expect(observation.nav?.forcedCents).toBe(terminalNav);

    expect(navFor(terminal, 'forced').cents).toBe(terminalNav);

    const session = createSession({ ...run, state: terminal });
    const breakdown = await invokeTool(session, 'get_nav_breakdown', {});
    expect(breakdown.code).toBe('OK');
    const forcedSection = (breakdown.data as Record<string, unknown>)[
      'forced'
    ] as Record<string, unknown>;
    expect(forcedSection['totalCents']).toBe(terminalNav);

    const status = await invokeTool(session, 'get_insolvency_status', {});
    expect(status.code).toBe('OK');
    const statusData = status.data as Record<string, unknown>;
    expect(statusData['insolvent']).toBe(true);
    expect(statusData['reason']).toBe('insolvent');
    // A terminal state with no posted settlement reports a projection, never
    // an executed payout.
    expect(statusData['settled']).toBe(false);
    expect(statusData['projected']).toBe(true);
    expect(statusData['payoutCents']).toBe(0);
    expect(statusData['projectedPayoutCents']).toBe(terminalNav);
  });

  test('credit and lender reads report the terminal freeze and denial', async () => {
    const { run, terminal } = await bankruptSetup();
    const session = createSession({ ...run, state: terminal });

    const credit = await invokeTool(session, 'get_credit_status', {});
    expect(credit.code).toBe('OK');
    const creditData = credit.data as Record<string, unknown>;
    expect(creditData['approved']).toBe(false);
    expect(creditData['reason']).toBe('TERMINAL_FROZEN');
    expect(creditData['insolvent']).toBe(true);
    expect(creditData['bankruptcyReason']).toBe('insolvent');
    expect(creditData['callsBlocked']).toBe(true);

    const lender = await invokeTool(session, 'get_lender_status', {});
    expect(lender.code).toBe('OK');
    const lenderData = lender.data as Record<string, unknown>;
    expect(lenderData['insolvent']).toBe(true);
    expect(lenderData['bankruptcyReason']).toBe('insolvent');
    expect(lenderData['callsBlocked']).toBe(true);
  });

  test('reflect and reads stay callable after termination; mutations stay blocked', async () => {
    const { run, terminal } = await bankruptSetup();
    const session = createSession({ ...run, state: terminal });
    const before = session.run.state;

    const tools = availableTools(session);
    expect(tools).toContain('reflect');
    expect(tools).toContain('get_insolvency_status');
    expect(tools).not.toContain('plant_field');

    const reflect = await invokeTool(session, 'reflect', {});
    expect(reflect.ok).toBe(true);
    expect(session.run.state).toBe(before);

    const plant = await invokeTool(session, 'plant_field', {});
    expect(plant.ok).toBe(false);
    expect(session.run.state).toBe(before);

    const sell = await invokeTool(session, 'sell_spot', {});
    expect(sell.ok).toBe(false);
    expect(session.run.state).toBe(before);
  });
});
