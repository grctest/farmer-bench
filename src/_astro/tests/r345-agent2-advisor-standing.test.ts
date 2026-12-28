/** Round-345 agent-2 sweep: the information desk publishes the advisor standing it is weighted by. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../_elysia/app/src/benchmark.ts';
import type { SessionView } from '../../_elysia/app/src/protocol.ts';
import { buildTurnContext } from '../../_elysia/app/src/sessions/observation.ts';
import { standingRating } from '../../farmbench/engine/advisories.ts';

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r345-agent2',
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

describe('advisor standing on the information desk', () => {
  test('derives the standing band from cash, debt and the operating line', () => {
    expect(
      standingRating({
        cashCents: 100_000,
        debtCents: 0,
        operatingLineCents: 0,
      }).standing,
    ).toBe('good');
    expect(
      standingRating({
        cashCents: -300_000,
        debtCents: 0,
        operatingLineCents: 0,
      }).standing,
    ).toBe('poor');
  });

  test('publishes the standing report on the information desk view', async () => {
    const run = await createRun({ seed: 'r345-advisor-standing' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-r345-advisor-standing',
      round: 0,
      phase: 'morning',
    });
    const standing = context.desks?.information?.standing;
    expect(standing).toBeDefined();
    expect(['good', 'watch', 'poor']).toContain(standing?.standing ?? '');
    const finance = session.run.state.finance;
    expect(standing?.cashCents).toBe(finance.cashCents);
    expect(standing?.debtCents).toBe(finance.debtCents);
    expect(standing?.operatingLineCents).toBe(finance.operatingLineCents);
  });
});
