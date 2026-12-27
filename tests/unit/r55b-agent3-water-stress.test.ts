/** Round 55b: water-stress Ky response published on the field observation. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

// @lat: [[unit#Unit test suite#r55b-agent3-water-stress]]
const base = await createRun({ seed: 'r55b-water-stress' });

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r55b-water',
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

describe('field water stress projection', () => {
  test('publishes waterStressKy for a standing crop', async () => {
    const first = base.state.fields[0];
    if (first === undefined) throw new Error('missing field');
    const state = {
      ...base.state,
      fields: [
        {
          ...first,
          cropStand: {
            ...(first.cropStand ?? {}),
            cropId: 'corn',
            stage: 'vegetative',
          },
        },
        ...base.state.fields.slice(1),
      ],
    } as unknown as typeof base.state;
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
    expect(typeof row?.['waterStressKy']).toBe('number');
  });
});
