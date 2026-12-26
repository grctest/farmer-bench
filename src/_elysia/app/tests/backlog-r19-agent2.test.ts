import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#backlog-r19-agent2]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r19-agent2',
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

describe('round-19 community reputation slice', () => {
  test('publishes typed reputation entries against the declared wire shape', async () => {
    const run = await createRun({ seed: 'r19-community-reputation' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const reputation = context.desks?.community?.reputation ?? [];
    expect(reputation.length).toBeGreaterThan(0);
    const entry = reputation[0];
    expect(typeof entry?.counterpartyId).toBe('string');
    expect(typeof entry?.score).toBe('number');
    expect(typeof entry?.band).toBe('string');
    expect(typeof entry?.defaults).toBe('number');
    expect(typeof entry?.violations).toBe('number');
    expect(typeof entry?.lastReason).toBe('string');
    expect(typeof entry?.lastUpdateYearIndex).toBe('number');
    expect(typeof entry?.lastUpdateDay).toBe('number');
  });

  test('publishes typed regulator standing', async () => {
    const run = await createRun({ seed: 'r19-regulator-standing' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const standing = context.desks?.community?.regulatorStanding;
    expect(standing?.id).toBe('regulator');
    expect(typeof standing?.score).toBe('number');
    expect(typeof standing?.band).toBe('string');
    expect(typeof standing?.filings).toBe('number');
    expect(typeof standing?.openViolations).toBe('number');
    expect(typeof standing?.nextEnablingTool).toBe('string');
  });
});
