/** Round-12 market option chain projection. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildSalesObservationSlices } from '../../../farmbench/engine/observe-views.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#observation-r12-agent2]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r12-agent2',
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

describe('observation round-12 option chain', () => {
  test('publishes listed option series with strikes, premium, margin and expiry', async () => {
    const run = await createRun({ seed: 'r12-option-chain' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('r12-option-chain'),
      turnId: 'turn-r12-agent2',
      round: 0,
      phase: 'morning',
    });
    const contracts = context.desks?.catalogues?.optionsContracts ?? [];
    expect(contracts.length).toBeGreaterThan(0);
    const cornCall = contracts.find(
      (contract) => contract.id === 'opt-corn-call-dec',
    );
    expect(cornCall).toBeDefined();
    expect(cornCall?.underlyingCropId).toBe('corn');
    expect(cornCall?.kind).toBe('call');
    expect(cornCall?.contractSize).toBe(5000);
    expect(cornCall?.minStrikeCents).toBe(400);
    expect(cornCall?.maxStrikeCents).toBe(800);
    expect(cornCall?.premiumPct).toBe(4);
    expect(cornCall?.marginPct).toBe(15);
    expect(cornCall?.expiryMonth).toBe(11);
    expect(cornCall?.expiryDay).toBe(20);
  });

  test('publishes the pre-slice futures total so the four-row cap is visible', async () => {
    const run = await createRun({ seed: 'r12-position-cap' });
    const session = createSession(run);
    const state = session.run.state as unknown as {
      market: Record<string, unknown>;
    };
    state.market = {
      ...state.market,
      pricesCents: { corn: 500 },
      positions: Array.from({ length: 6 }, (_, index) => ({
        id: `FUT-${index + 1}`,
        crop: 'corn',
        expiryDay: 120,
        expiryYearIndex: 0,
        quantityBu: 1000,
        side: 'long',
        entryPriceCents: 500,
        marginCents: 40_000,
      })),
    };
    const slices = buildSalesObservationSlices(
      session.run.state,
      false,
    )?.marketPositions;
    expect(slices?.futures.length).toBe(4);
    expect(slices?.futuresTotal).toBe(6);
  });
});
