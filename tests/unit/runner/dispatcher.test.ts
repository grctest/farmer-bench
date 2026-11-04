import { describe, expect, test } from 'bun:test';
import { createRun, endPhase } from '../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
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

  test('facade phase advance runs standard systems by default', async () => {
    const run = await createRun({ seed: 'facade-tick-test' });
    const soilBefore = run.state.fields[0]?.soil;
    const next = endPhase(run);
    expect(next.state.clock.phase).toBe('afternoon');
    expect(next.state.fields[0]?.soil).not.toEqual(soilBefore);
  });

  test('end_day resolves four system ticks and returns at next morning', async () => {
    const run = await createRun({ seed: 'end-day-test' });
    const session = createSession(run);
    const ticksBefore = session.run.state.clock.ticks;
    const soilBefore = session.run.state.fields[0]?.soil;
    const result = await invokeTool(session, 'end_day');
    expect(result.code).toBe('OK');
    expect(session.run.state.clock).toMatchObject({ day: 2, phase: 'morning' });
    expect(session.run.state.clock.ticks - ticksBefore).toBe(4);
    expect(session.run.state.fields[0]?.soil).not.toEqual(soilBefore);
  });

  test('registered work-order tools activate and progress an operation', async () => {
    const run = await createRun({ seed: 'tool-work-order-test' });
    const session = createSession(run);
    const proposed = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    expect(proposed.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.acres).toBe(40);

    const machineId = session.run.state.machinery.machines[0]?.machineId;
    if (machineId === undefined) throw new Error('missing starting machine');
    const activated = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId,
      operatorId: 'W-owner',
    });
    expect(activated.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.status).toBe('active');

    const tick = await invokeTool(session, 'end_phase');
    expect(tick.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.progressPct).toBeGreaterThan(0);
    assertLedgerBalanced(session.run.state.ledger);
  });
});
