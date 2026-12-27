/** Round 50c: collateral lien state published on the storage lot row. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

// @lat: [[unit#Unit test suite#r50c-agent3-storage-pledge]]
const base = await createRun({ seed: 'r50c-storage-pledge' });

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r50c-pledge',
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

describe('storage desk pledged lot', () => {
  test('publishes pledged, payoff and lien release state on the lot row', async () => {
    const state = {
      ...base.state,
      inventory: [
        ...base.state.inventory,
        {
          id: 'LOT-PLEDGE-1',
          productId: 'corn',
          quantity: 500,
          unit: 'bu',
          valueCents: 20_000,
          storageStructureId: 'BIN-1',
        },
      ],
      programsState: {
        ...base.state.programsState,
        applications: ['collateral_pledge:LOT-PLEDGE-1'],
      },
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
      (lot) => lot.lotId === 'LOT-PLEDGE-1',
    );
    expect(row?.pledged).toBe(true);
    expect(row?.payoffReady).toBeUndefined();
    expect(row?.lienReleased).toBeUndefined();
  });
});
