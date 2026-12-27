/** Round 49: residue NAV bucket published on the finance desk projection. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

// @lat: [[unit#Unit test suite#r49-agent3-residue-nav]]
const base = await createRun({ seed: 'r49-residue-nav' });

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r49-residue',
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

describe('finance desk residue NAV', () => {
  test('publishes the residue compliance bucket and cap', async () => {
    const state = {
      ...base.state,
      inventory: [
        ...base.state.inventory,
        {
          id: 'LOT-RESIDUE-1',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 1_000,
          residueTestResult: { tested: true, passed: true },
        },
      ],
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
    const quality = context.desks?.finance?.environmentalQuality;
    expect(quality?.residueComplianceCents).toBe(100);
    expect(quality?.residueNavCapCents).toBe(10_000);
    expect(quality?.residueNavPassCreditCents).toBe(100);
    expect(quality?.residueNavFailWriteDownCents).toBe(500);
  });
});
