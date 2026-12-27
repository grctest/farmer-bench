/** Round 59: land auction window/reserve/neighbour-bid projections on the sales slice. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import {
  bindObservationCatalog,
  buildSalesObservationSlices,
} from '../../src/farmbench/engine/observe-views.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

// @lat: [[unit#Unit test suite#r59-agent3-land-auction]]
const base = await createRun({ seed: 'r59-land-auction' });
bindObservationCatalog(base.catalog);

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r59-auction',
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

const clock = base.state.clock;
const lot = {
  id: 'auction_crp_ready_sale',
  parcelId: 'crp_ready_strip_35',
  kind: 'sale' as const,
  acres: 35,
  openingBidCents: 6_200_000,
  reservePriceCents: 6_300_000,
  opensYearIndex: clock.yearIndex,
  opensDay: 1,
  closesYearIndex: clock.yearIndex,
  closesDay: 30,
  status: 'open' as const,
};

describe('land auction window projection', () => {
  test('publishes window, reserve per acre and neighbour bid projections', () => {
    const state = {
      ...base.state,
      landAuctions: { lots: [lot] },
    } as unknown as typeof base.state;
    const sales = buildSalesObservationSlices(state, false);
    const row = sales?.auctions?.land[0];
    expect(row).toMatchObject({
      lotId: 'auction_crp_ready_sale',
      windowStatus: 'open',
      isOpen: true,
      reserveCentsPerAcre: 180_000,
      neighbourBidIncrementPct: 5,
    });
    expect(row?.neighbourBidCount).toBeGreaterThan(0);
    expect(row?.topNeighbourBidCentsPerAcre).toBeGreaterThan(0);
    expect(row?.winAtCentsPerAcre).toBeGreaterThanOrEqual(180_000);
  });

  test('publishes the same lot fields on the session entity records', () => {
    const state = {
      ...base.state,
      inventory: [],
      structures: [],
      machinery: { ...base.state.machinery, machines: [] },
      competitors: { ...base.state.competitors, elevatorSlots: [] },
      landAuctions: { lots: [lot] },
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
    const record = context.records.find(
      (entry) => entry.id === 'auction_crp_ready_sale',
    );
    expect(record).toBeDefined();
    expect(record?.fields).toMatchObject({
      windowStatus: 'open',
      windowCode: 'OK',
      isOpen: true,
      reserveCentsPerAcre: 180_000,
      neighbourBidIncrementPct: 5,
    });
    expect(record?.fields?.['neighbourBidCount']).toBeGreaterThan(0);
    expect(record?.fields?.['topNeighbourBidCentsPerAcre']).toBeGreaterThan(0);
    expect(record?.fields?.['winAtCentsPerAcre']).toBeGreaterThanOrEqual(180_000);
  });
});
