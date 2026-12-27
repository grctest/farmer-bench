/** Round-71 agent-2 sweep: intercrop catalog projection. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r71',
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

describe('intercrop catalog', () => {
  test('publishes the oats nurse profile for the companion preview', async () => {
    const base = await createRun({ seed: 'r71-intercrop' });
    const session = createSession(base);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const oats = context.desks?.catalogues?.intercropProfiles?.find(
      (profile) => profile.id === 'oats_nurse',
    );
    expect(oats?.competitionFactor).toBe(0.9);
    expect(oats?.nitrogenCreditKgHa).toBe(20);
    expect(oats?.seedCostCentsPerAcre).toBe(2_200);
  });
});
