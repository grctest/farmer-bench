import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

describe('tool dispatcher', () => {
  test('invokes get_observation and advances phase on end_phase', async () => {
    const run = await createRun({ seed: 'dispatcher-test' });
    const session = createSession(run);
    const first = await invokeTool(session, 'get_observation');
    expect(first.code).toBe('OK');
    const phase = await invokeTool(session, 'end_phase');
    expect(phase.code).toBe('OK');
    expect(session.run.state.clock.phase).toBe('afternoon');
  });

  test('idempotent call ids return the same result', async () => {
    const run = await createRun({ seed: 'idempotent-test' });
    const session = createSession(run);
    const a = await invokeTool(session, 'get_observation', {}, 'call-1');
    const b = await invokeTool(session, 'get_observation', {}, 'call-1');
    expect(a.stateHash).toBe(b.stateHash);
    expect(session.roundsUsed).toBe(1);
  });
});
