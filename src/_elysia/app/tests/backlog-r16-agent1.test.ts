import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#backlog-r16-agent1]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r16-agent1',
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

describe('round-16 pest crop value projection', () => {
  test('the pest desk publishes catalog crop value per acre for a standing crop', async () => {
    const run = await createRun({ seed: 'r16-pest-crop-value' });
    const field = run.state.fields[0];
    if (field === undefined) throw new TypeError('expected a field');
    Object.assign(field, {
      cropStand: {
        ...(field.cropStand ?? {}),
        cropId: 'corn',
        stage: 'vegetative',
      },
    });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const row = context.desks?.pest?.fieldPests?.find(
      (entry) => entry.fieldId === field.id,
    );
    // Corn: 220 bu/ac ceiling at 460c/bu = 101,200c/ac.
    expect(row?.cropValueCentsPerAcre).toBe(101_200);
  });
});
