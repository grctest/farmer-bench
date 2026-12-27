/** Round 48: tax election state published on the finance desk view. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

// @lat: [[unit#Unit test suite#r48-agent3-tax-election]]
const base = await createRun({ seed: 'r48-tax-election' });

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r48-tax',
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

describe('tax election projection', () => {
  test('publishes section 179, bonus depreciation and prepaid cap figures', async () => {
    const session = createSession(base);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const election = context.desks?.tax?.election;
    expect(election).toBeDefined();
    expect(election?.assetClass).toBe('machinery');
    expect(election?.usefulLifeYears).toBeGreaterThan(0);
    expect(election?.expensingLimitCents).toBeGreaterThanOrEqual(0);
    expect(election?.depreciationCents).toBeGreaterThanOrEqual(0);
    expect(election?.prepaidInputCapCents).toBeGreaterThanOrEqual(0);
    expect(typeof election?.qualifiedFarmer).toBe('boolean');
  });
});
