/** Round-11 buyer/contract/outlet projections: outlet matrix, delivery bookings, defaults. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#observation-r11-agent2]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r11-agent2',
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
    turnId: 'turn-r11-agent2',
    round: 0,
    phase: 'morning',
  });
}

function patchState(session: ReturnType<typeof createSession>) {
  return session.run.state as unknown as {
    clock: { day: number; yearIndex: number };
    inventory: unknown[];
    market: Record<string, unknown>;
    extendedSystems: Record<string, unknown>;
    programsState: Record<string, unknown>;
    scheduled: unknown[];
    reputation: Record<string, unknown>;
  };
}

function contractRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'CONTRACT-1',
    type: 'forward',
    cropId: 'corn',
    buyer: 'elevator',
    quantity: 1000,
    unit: 'bu',
    priceCentsPerUnit: 500,
    deliveryYearIndex: 0,
    deliveryDay: 120,
    status: 'open',
    deliveredQuantity: 0,
    shortfallQuantity: 0,
    receivableCents: 25_000,
    settlementCents: null,
    ...overrides,
  };
}

describe('observation round-11 buyer/outlet projections', () => {
  test('publishes a per-lot outlet matrix with the spot row and catalog channels', async () => {
    const run = await createRun({ seed: 'r11-outlet-matrix' });
    const session = createSession(run);
    const state = patchState(session);
    state.inventory.length = 0;
    state.inventory.push({
      id: 'LOT-CORN',
      productId: 'corn',
      quantity: 120,
      unit: 'bu',
      valueCents: 60_000,
      grade: 'US No. 2',
      moisturePct: 15,
      wetHoldingHours: 0,
    });
    const sales = context('r11-outlet-matrix', session).desks?.sales;
    const rows = (sales?.outletMatrix ?? []).filter(
      (row) => row.lotId === 'LOT-CORN',
    );
    expect(rows.length).toBeGreaterThan(1);
    const spot = rows.find((row) => row.channelId === 'spot_elevator');
    expect(spot?.netCentsPerUnit).toBeGreaterThan(0);
    const channels = rows.filter((row) => row.channelId !== 'spot_elevator');
    expect(channels.length).toBeGreaterThan(0);
    for (const row of channels) {
      expect(row.enablingTool).toBe(
        row.channelType === 'direct' ? 'sell_direct' : 'sell_spot',
      );
      expect(row.netCentsPerUnit).toBeGreaterThan(0);
      expect(typeof row.gateSatisfied).toBe('boolean');
    }
  });

  test('publishes delivery bookings, default records and buyer default counts', async () => {
    const run = await createRun({ seed: 'r11-contract-book' });
    const session = createSession(run);
    const state = patchState(session);
    state.inventory.length = 0;
    state.clock.day = 10;
    const dueDay = 5;
    state.market = {
      ...state.market,
      pricesCents: { corn: 500 },
      contracts: [contractRow()],
    };
    state.extendedSystems = {
      ...state.extendedSystems,
      marketSalePaths: {
        contracts: 1,
        blacklistedBuyers: [],
      },
    };
    state.programsState = {
      ...state.programsState,
      applications: ['buyer_default:CONTRACT-1'],
    };
    state.scheduled.push({
      id: 'DEL-1',
      kind: 'delivery',
      dueDay,
      dueYearIndex: state.clock.yearIndex,
      quantity: 100,
      unit: 'bu',
      productId: 'corn',
      rankedBuyerId: 'elevator',
    });
    const book = context('r11-contract-book', session).desks?.sales?.contracts;
    expect(book?.deliveryMissPenaltyCentsPerBu).toBe(8);
    expect(book?.buyerDefaultHaircutPct).toBe(0.5);
    const booking = book?.deliveryBookings?.[0];
    expect(booking?.bookingId).toBe('DEL-1');
    expect(booking?.overdue).toBe(true);
    expect(booking?.penaltyCentsPerUnit).toBe(8);
    expect(booking?.penaltyCents).toBe(800);
    const record = book?.defaults?.[0];
    expect(record?.contractId).toBe('CONTRACT-1');
    expect(record?.buyer).toBe('elevator');
    expect(record?.amountCents).toBe(25_000);
    expect(record?.haircutCents).toBe(12_500);
  });
});
