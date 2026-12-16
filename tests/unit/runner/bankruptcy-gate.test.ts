/** Terminal (bankrupt) runs block mutations but keep reads and the reason visible. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  availableTools,
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#bankruptcy-gate]]
async function bankruptSession(seed: string) {
  const run = await createRun({ seed });
  const session = createSession(run);
  Object.assign(session.run.state.finance, {
    defaultedLoanId: 'TL-TERMINAL-TEST',
  });
  return session;
}

describe('bankruptcy terminal gate', () => {
  test('a paid get_ tool is blocked and mutates nothing', async () => {
    const session = await bankruptSession('bankruptcy-gate-paid');
    const cashBefore = session.run.state.finance.cashCents;
    const stateBefore = session.run.state;

    const advice = await invokeTool(session, 'get_advice', {
      source: 'extension',
    });
    expect(advice.ok).toBe(false);
    if (advice.ok) throw new Error('expected BANKRUPT');
    expect(advice.code).toBe('BANKRUPT');
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
    expect(session.run.state).toBe(stateBefore);
  });

  test('terminal-safe reads stay callable and discoverable', async () => {
    const session = await bankruptSession('bankruptcy-gate-reads');
    const tools = availableTools(session);
    expect(tools).toContain('get_insolvency_status');
    expect(tools).toContain('get_observation');
    expect(tools).not.toContain('get_advice');
    expect(tools).not.toContain('plant_field');

    const status = await invokeTool(session, 'get_insolvency_status', {});
    expect(status.ok).toBe(true);
    if (!status.ok) throw new Error('expected insolvency status');
    expect(String((status.data as Record<string, unknown>)['reason'])).toBe(
      'loan_default',
    );
  });

  test('a solvent run still executes ordinary reads', async () => {
    const run = await createRun({ seed: 'bankruptcy-gate-solvent' });
    const session = createSession(run);
    expect(availableTools(session)).toContain('get_advice');
    const advice = await invokeTool(session, 'get_advice', {});
    expect(advice.ok).toBe(true);
  });
});
