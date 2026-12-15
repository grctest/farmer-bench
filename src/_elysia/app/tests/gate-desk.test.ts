import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#gate-desk]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-gate',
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

describe('gate desk projection', () => {
  test('the infrastructure desk carries the gate access slice', async () => {
    const run = await createRun({ seed: 'gate-desk' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const infrastructure = context.desks?.infrastructure as
      | {
          gates?: readonly unknown[];
          perimeter?: { theftExposureFactor?: number };
        }
      | undefined;
    expect(Array.isArray(infrastructure?.gates)).toBe(true);
    expect(infrastructure?.gates).toEqual([]);
    expect(
      infrastructure?.perimeter?.theftExposureFactor,
    ).toBeGreaterThanOrEqual(1);
  });
});
