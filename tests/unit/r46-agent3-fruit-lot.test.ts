/** Round 46: provisional fruit-lot haircut fields on the storage desk view. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

// @lat: [[unit#Unit test suite#r46-agent3-fruit-lot]]
const base = await createRun({ seed: 'r46-fruit-lot' });

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r46-fruit',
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

describe('storage desk provisional fruit lot', () => {
  test('forwards haircut and unhaircut value onto the lot row', async () => {
    const state = {
      ...base.state,
      inventory: [
        ...base.state.inventory,
        {
          id: 'INV-FRUIT-1',
          productId: 'apple',
          quantity: 500,
          unit: 'lb',
          valueCents: 90_000,
          storageStructureId: 'BIN-1',
          provisional: true,
          provisionalHaircutPct: 18,
          provisionalUnhaircutValueCents: 100_000,
        },
      ],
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
    const row = context.desks?.storage?.lots?.find(
      (lot) => lot.lotId === 'INV-FRUIT-1',
    );
    expect(row?.provisional).toBe(true);
    expect(row?.provisionalHaircutPct).toBe(18);
    expect(row?.provisionalUnhaircutValueCents).toBe(100_000);
  });
});
