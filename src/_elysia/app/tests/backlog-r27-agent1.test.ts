import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#backlog-r27-agent1]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r27-agent1',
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

describe('crop yield ceiling on the turn context', () => {
  test('publishes the catalog yield ceiling for a crop', async () => {
    const run = await createRun({ seed: 'r27-yield-ceiling' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const corn = context.crops.find(
      (entry) =>
        typeof entry === 'object' &&
        entry !== null &&
        (entry as Record<string, unknown>)['cropId'] === 'corn',
    ) as Record<string, unknown> | undefined;
    const ceiling = corn?.['yieldCeiling'] as
      | { quantity?: number; unit?: string }
      | undefined;
    expect(ceiling?.quantity).toBeGreaterThan(0);
    expect(typeof ceiling?.unit).toBe('string');
  });
});
