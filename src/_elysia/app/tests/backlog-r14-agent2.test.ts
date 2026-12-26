import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r14-agent2',
    runRef,
    mode: 'manual',
    status: 'awaiting_turn',
    participant: 'local',
    seedVisible: false,
    day: 1,
    yearIndex: 0,
    horizonDays: 365,
    phase: 'morning',
    roundsLeft: 4,
    cashCents: 0,
    debtCents: 0,
    autonomyLabel: 'human',
    practice: false,
    resumable: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('round-14 market event start day', () => {
  test('an active price event publishes its start day', async () => {
    const run = await createRun({ seed: 'r14-agent2-market' });
    run.state.events = [
      {
        id: 'EV-R14',
        eventId: 'price_spike',
        name: 'Drought spike',
        day: 1,
        yearIndex: 0,
        phase: 'morning',
        startTick: 0,
        expiresAtTick: 400,
        severity: 'high',
        affectedSystems: ['markets'],
      },
    ];
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const event = context.desks?.market?.events.find(
      (row) => row.id === 'EV-R14',
    );
    expect(event?.startDay).toBe(1);
    expect(event?.expiresDay).toBe(100);
  });
});
