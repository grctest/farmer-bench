/** Round-5 run-day projection: absolute run day on the calendar view. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';
import { clockRunDay } from '../../../farmbench/engine/clock.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#observation-r5-observe-views]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r5-observe-views',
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

describe('observation round-5 observe views', () => {
  test('calendar publishes the absolute run day beside the crop-year day', async () => {
    const run = await createRun({ seed: 'r5-run-day' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-r5-run-day',
      round: 0,
      phase: 'morning',
    });
    expect(context.calendar?.runDay).toBe(clockRunDay(session.run.state.clock));
    expect(context.calendar?.day).toBe(session.run.state.clock.day);
  });
});
