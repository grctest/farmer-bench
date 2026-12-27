/** Round 46c: heat-damage stamp on the storage lot observation. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

// @lat: [[unit#Unit test suite#r46c-agent3-storage-heat]]
const base = await createRun({ seed: 'r46c-storage-heat' });

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r46c-heat',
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

describe('storage lot heat-damage stamp', () => {
  test('publishes the drying heat-damage temperature, share and pre-dry moisture', async () => {
    const state = {
      ...base.state,
      inventory: [
        ...base.state.inventory,
        {
          id: 'INV-HEAT-1',
          productId: 'corn',
          quantity: 1000,
          unit: 'bu',
          valueCents: 50_000,
          storageStructureId: 'BIN-1',
          heatDamageShare: 0.05,
          heatDamageApplied: {
            tempC: 60,
            share: 0.05,
            moisturePct: 22,
          },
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
      (lot) => lot.lotId === 'INV-HEAT-1',
    );
    expect(row?.heatDamageShare).toBe(0.05);
    expect(row?.heatDamageTempC).toBe(60);
    expect(row?.heatDamageMoisturePct).toBe(22);
    expect(row?.heatDamageAppliedShare).toBe(0.05);
  });
});
