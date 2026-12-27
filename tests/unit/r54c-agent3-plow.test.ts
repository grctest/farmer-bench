/** Round 54c: next-season plow obligation on the field observation. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

// @lat: [[unit#Unit test suite#r54c-agent3-plow]]
const base = await createRun({ seed: 'r54c-plow' });

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r54c-plow',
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

describe('field plow obligation projection', () => {
  test('publishes plowRequiredNext on the field observation', async () => {
    const first = base.state.fields[0];
    if (first === undefined) throw new Error('missing field');
    const state = {
      ...base.state,
      fields: [{ ...first, plowRequiredNext: true }, ...base.state.fields.slice(1)],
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
    const row = context.fields.find(
      (entry) =>
        typeof entry === 'object' &&
        entry !== null &&
        (entry as Record<string, unknown>)['id'] === first.id,
    ) as Record<string, unknown> | undefined;
    expect(row?.['plowRequiredNext']).toBe(true);
  });
});
