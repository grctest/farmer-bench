/** Round-50c agent-2 sweep: legume N credit projection. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';
import { rotationHint } from '../../src/_astro/src/game/crop-plan.ts';

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r50c',
    runRef,
    mode: 'manual',
    status: 'awaiting_turn',
    participant: 'local',
    seedVisible: false,
    day: 10,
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

describe('legume N credit', () => {
  test('crop observations publish the credit and the rotation hint names it', async () => {
    const base = await createRun({ seed: 'r50c-legume' });
    const session = createSession(base);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const soybean = context.crops.find(
      (crop) => (crop as { cropId?: string }).cropId === 'soybean',
    ) as { legumeNCreditLbAc?: number } | undefined;
    expect(soybean?.legumeNCreditLbAc).toBe(40);
    const hint = rotationHint(
      { previousCropId: 'soybean' },
      [],
      context.crops,
    );
    expect(hint?.note).toContain('40 lb N/ac');
  });
});
