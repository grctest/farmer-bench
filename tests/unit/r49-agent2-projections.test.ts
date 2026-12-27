/** Round-49 agent-2 sweep: worker absence recovery countdown projected. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r49',
    runRef,
    mode: 'manual',
    status: 'awaiting_turn',
    participant: 'local',
    seedVisible: false,
    day: 10,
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

describe('worker absence details', () => {
  test('forwards the injury/illness recovery countdown to the people desk', async () => {
    const base = await createRun({ seed: 'r49-worker-absence' });
    const session = createSession(base);
    const worker = {
      id: 'W-INJ',
      role: 'hand',
      skill: 0.5,
      hourlyWageCents: 1800,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 0,
      employed: true,
      injury: { kind: 'sprain', severity: 'minor', daysRemaining: 3 },
    };
    const state = {
      ...base.state,
      labour: {
        ...(base.state.labour ?? { workers: [] }),
        workers: [...(base.state.labour?.workers ?? []), worker],
      },
    };
    const patched = {
      ...session,
      run: { ...session.run, state },
    } as typeof session;
    const context = buildTurnContext({
      session: patched,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const row = context.workers.find((entry) => entry.workerId === 'W-INJ');
    expect(row?.injured).toBe(true);
    expect(row?.injury?.daysRemaining).toBe(3);
    expect(row?.injury?.kind).toBe('sprain');
  });
});
