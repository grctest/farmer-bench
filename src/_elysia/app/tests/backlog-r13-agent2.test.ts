/** Round-13 option-source catalogues and session tick projection. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#observation-r12-agent2]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r13-agent2',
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

describe('observation round-13 option catalogues', () => {
  test('publishes training systems, perennial crops and security controls', async () => {
    const run = await createRun({ seed: 'r13-option-catalogues' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('r13-option-catalogues'),
      turnId: 'turn-r13-agent2',
      round: 0,
      phase: 'morning',
    });
    const catalogues = context.desks?.catalogues;
    const training = catalogues?.trainingSystems ?? [];
    expect(training.map((entry) => entry.id)).toContain('pergola');
    expect(training.find((entry) => entry.id === 'pergola')?.yieldFactor).toBe(
      1.15,
    );
    const perennials = catalogues?.perennialCrops ?? [];
    expect(perennials.map((entry) => entry.id)).toContain('apple');
    const security = catalogues?.securityControls ?? [];
    expect(security.map((entry) => entry.id)).toContain('alarm');
    expect(security.find((entry) => entry.id === 'alarm')?.costCents).toBe(
      260_000,
    );
  });

  test('publishes the live clock tick on the session view', async () => {
    const run = await createRun({ seed: 'r13-session-tick' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('r13-session-tick'),
      turnId: 'turn-r13-agent2-tick',
      round: 0,
      phase: 'morning',
    });
    expect(context.session.tick).toBe(session.run.state.clock.ticks);
    expect(context.builtAt?.tick).toBe(session.run.state.clock.ticks);
  });
});
