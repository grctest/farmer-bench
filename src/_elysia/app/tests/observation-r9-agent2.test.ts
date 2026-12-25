/** Round-9 settlement/options projections: saleable-lot harvest quality and quote day. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#observation-r9-agent2]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r9-agent2',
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

function context(runRef: string, session: ReturnType<typeof createSession>) {
  return buildTurnContext({
    session,
    sessionView: sessionView(runRef),
    turnId: 'turn-r9-agent2',
    round: 0,
    phase: 'morning',
  });
}

describe('observation round-9 saleable lot harvest quality', () => {
  test('publishes sprout damage, DON risk and fusarium refusal on the lot view', async () => {
    const run = await createRun({ seed: 'r9-harvest-quality' });
    const session = createSession(run);
    (session.run.state as unknown as { inventory: unknown[] }).inventory.push({
      id: 'L-000',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 1000,
      grade: 'sample',
      moisturePct: 15,
      wetHoldingHours: 0,
      sproutDamagePct: 12,
      donRiskPct: 6,
      fusariumRejected: true,
    });
    const lot = context(
      'r9-harvest-quality',
      session,
    ).desks?.sales?.saleableLots?.find((entry) => entry.lotId === 'L-000');
    expect(lot?.sproutDamagePct).toBe(12);
    expect(lot?.donRiskPct).toBe(6);
    expect(lot?.fusariumRejected).toBe(true);
  });

  test('publishes the persisted flower grade on an ornamental lot', async () => {
    const run = await createRun({ seed: 'r9-flower-grade' });
    const session = createSession(run);
    (session.run.state as unknown as { inventory: unknown[] }).inventory.push({
      id: 'L-000',
      productId: 'sunflower_flowers',
      quantity: 10,
      unit: 'bunch',
      valueCents: 500,
      grade: 'A',
      flowerGrade: 'Fancy',
      moisturePct: null,
      wetHoldingHours: 0,
    });
    const lot = context(
      'r9-flower-grade',
      session,
    ).desks?.sales?.saleableLots?.find((entry) => entry.lotId === 'L-000');
    expect(typeof lot?.flowerGrade).toBe('string');
  });
});

describe('observation round-9 market quote day', () => {
  test('ages the price board against the real market close, not the clock', async () => {
    const run = await createRun({ seed: 'r9-quote-day' });
    const session = createSession(run);
    const state = session.run.state as unknown as {
      clock: { yearIndex: number; day: number };
      market: Record<string, unknown>;
    };
    state.clock = { ...state.clock, yearIndex: 0, day: 4 };
    state.market = { ...state.market, lastClose: { yearIndex: 0, day: 1 } };
    const turn = context('r9-quote-day', session);
    const price = turn.marketPrices?.[0];
    expect(price?.day).toBe(1);
    expect(price?.quoteAgeDays).toBe(3);
    const lot = turn.desks?.sales?.saleableLots?.[0];
    expect(lot?.quoteDay).toBe(1);
    expect(lot?.quoteAgeDays).toBe(3);
  });
});
