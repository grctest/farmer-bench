/** Round 55: pending fuel deliveries published on the fuel desk slice. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

// @lat: [[unit#Unit test suite#r55-agent3-fuel-delivery]]
const base = await createRun({ seed: 'r55-fuel-delivery' });

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r55-fuel',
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

describe('fuel desk pending deliveries', () => {
  test('publishes scheduled yard fuel orders', async () => {
    const state = {
      ...base.state,
      scheduled: [
        ...base.state.scheduled,
        {
          id: 'FUEL-1',
          kind: 'fuel_delivery',
          dueYearIndex: 0,
          dueDay: 3,
          productId: 'diesel',
          quantity: 500,
          unit: 'L',
          amountCents: 125_000,
          inventoryLotId: 'INV-DIESEL-1',
          supplierId: 'fuel-depot',
        },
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
    const pending = context.desks?.equipment?.fuel?.pendingDeliveries;
    expect(pending?.[0]).toMatchObject({
      id: 'FUEL-1',
      dueYearIndex: 0,
      dueDay: 3,
      quantity: 500,
      unit: 'L',
      amountCents: 125_000,
    });
  });
});
