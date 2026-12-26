import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#backlog-r12-agent1]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-test',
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

describe('pasture reserve cover days', () => {
  test('publishes cover days and daily forage demand on the pasture reserve', async () => {
    const run = await createRun({ seed: 'r12-pasture-cover' });
    const session = createSession(run);
    const state = session.run.state;
    const patched = {
      ...state,
      fields: state.fields.map((field, index) =>
        index === 0 ? { ...field, pastureAcres: 10, forageKgHa: 1_500 } : field,
      ),
    } as unknown as typeof state;
    const context = buildTurnContext({
      session: { ...session, run: { ...session.run, state: patched } },
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const reserve = context.desks?.pasture?.reserve;
    expect(reserve).toBeDefined();
    expect(typeof reserve?.coverDays).toBe('number');
    expect(reserve?.dailyForageDemandKg).toBeGreaterThan(0);
  });
});
