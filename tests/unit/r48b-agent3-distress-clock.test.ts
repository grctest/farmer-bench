/** Round 48b: distress clock fields on the emergency credit projection. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

// @lat: [[unit#Unit test suite#r48b-agent3-distress-clock]]
const base = await createRun({ seed: 'r48b-distress-clock' });

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r48b-distress',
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

describe('emergency credit distress clock', () => {
  test('publishes consecutive negative days, fee threshold and posted flag', async () => {
    const state = {
      ...base.state,
      finance: {
        ...base.state.finance,
        cashCents: -500_000,
        negativeCashDays: 2,
      },
    };
    const session = createSession(base);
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
    const slice = context.desks?.finance?.emergencyLoan;
    expect(slice?.negativeCashDays).toBe(2);
    expect(slice?.distressFeeThresholdDays).toBe(3);
    expect(slice?.distressFeeCents).toBe(10_000);
    expect(slice?.distressFeePosted).toBe(false);
  });
});
