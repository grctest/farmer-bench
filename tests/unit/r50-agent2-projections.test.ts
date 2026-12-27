/** Round-50 agent-2 sweep: crop seed-count conversion basis. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r50',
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

describe('crop seed count basis', () => {
  test('publishes seeds/lb and lb/bu beside the seed population', async () => {
    const base = await createRun({ seed: 'r50-seed-chain' });
    const session = createSession(base);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const corn = context.crops.find(
      (crop) => (crop as { cropId?: string }).cropId === 'corn',
    ) as
      | {
          seedPopulation?: { plantedSeedsPerAcre?: number };
          seedCountBasis?: {
            seedsPerPound?: number;
            poundsPerBushel?: number;
          };
        }
      | undefined;
    expect(corn?.seedCountBasis?.seedsPerPound).toBe(1600);
    expect(corn?.seedCountBasis?.poundsPerBushel).toBe(56);
    expect(corn?.seedPopulation).toBeDefined();
  });
});
