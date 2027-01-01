/** Round 50b: scoring policy identity published on the finance desk view. */
import { describe, expect, test } from 'bun:test';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import { createRun, createSession } from '../../src/farmbench/index.ts';

// @lat: [[unit#Unit test suite#r50b-agent3-scoring-policy]]
const base = await createRun({ seed: 'r50b-scoring-policy' });

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r50b-scoring',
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

describe('finance desk scoring policy', () => {
  test('publishes the scoring policy version and hash', async () => {
    const session = createSession(base);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const policy = context.desks?.finance?.scoringPolicy;
    expect(policy?.version).toBe('farmbench-scoring-v6');
    expect(typeof policy?.hash).toBe('string');
    expect((policy?.hash ?? '').length).toBeGreaterThan(0);
  });
});
