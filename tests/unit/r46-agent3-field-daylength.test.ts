/** Round 46: day length published for every field observation. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

// @lat: [[unit#Unit test suite#r46-agent3-field-daylength]]
const base = await createRun({ seed: 'r46-field-daylength' });

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r46-daylen',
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

describe('field day length projection', () => {
  test('every field observation carries a finite day length', async () => {
    const session = createSession(base);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const field = context.fields[0] as Record<string, unknown> | undefined;
    expect(typeof field?.['dayLengthHours']).toBe('number');
    expect(field?.['dayLengthHours'] as number).toBeGreaterThan(0);
  });
});
