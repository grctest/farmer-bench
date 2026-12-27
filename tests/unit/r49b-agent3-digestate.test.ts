/** Round 49b: byproduct lots without a sale path are marked unsellable. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

// @lat: [[unit#Unit test suite#r49b-agent3-digestate]]
const base = await createRun({ seed: 'r49b-digestate' });

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r49b-digestate',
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

describe('digestate lot sale gate', () => {
  test('marks digestate unsellable with the engine refusal reason and no phantom quote', async () => {
    const state = {
      ...base.state,
      inventory: [
        {
          id: 'LOT-DIG-1',
          productId: 'digestate',
          quantity: 1000,
          unit: 'kg',
          valueCents: 5_000,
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
    const lots = context.desks?.sales?.saleableLots ?? [];
    const digestate = lots.find((lot) => lot.lotId === 'LOT-DIG-1');
    expect(digestate?.sellable).toBe(false);
    expect(digestate?.blockedReason).toContain('applied to fields');
    expect(digestate?.blockedTool).toBe('apply_digestate');
    expect(digestate?.netQuoteCentsPerUnit).toBe(0);
    expect(digestate?.enablingTool).toBe('apply_digestate');
  });
});
