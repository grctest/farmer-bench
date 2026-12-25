/** Round-7 observation projections: field rotation gaps and price citation. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#observation-r7-agent1]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r7-agent1',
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

describe('observation round-7 agent1 projections', () => {
  test('field crop history publishes missing year gap rows', async () => {
    const run = await createRun({ seed: 'r7-gap-years' });
    const session = createSession(run);
    const field = session.run.state.fields[0]!;
    (field as unknown as { fieldHistory: unknown }).fieldHistory = [
      { cropId: 'corn', yearIndex: 0 },
      { cropId: 'corn', yearIndex: 2 },
    ];
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-r7-gap-years',
      round: 0,
      phase: 'morning',
    });
    const history = context.desks?.crop?.fieldHistory?.find(
      (entry) => entry.fieldId === field.id,
    );
    expect(history?.gapYears).toEqual([1]);
    expect(history?.seasons.map((season) => season.cropId)).toEqual([
      'corn',
      'corn',
    ]);
  });

  test('market prices publish the catalog citation behind the quote', async () => {
    const run = await createRun({ seed: 'r7-price-citation' });
    const session = createSession(run);
    const marketState = session.run.state.market as unknown as
      | Record<string, unknown>
      | undefined;
    const provenance =
      (marketState?.['priceProvenance'] as Record<string, unknown>) ?? {};
    (session.run.state as unknown as { market: unknown }).market = {
      ...session.run.state.market,
      priceProvenance: {
        ...provenance,
        corn: {
          sourceId: 'catalog:crops/corn',
          sourceLabel: 'Crop catalog',
          confidence: 'medium',
          citation: 'catalog/data/crops/corn.json#provenance.economics',
        },
      },
    };
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-r7-price-citation',
      round: 0,
      phase: 'morning',
    });
    const row = context.marketPrices?.find(
      (entry) => entry.productId === 'corn',
    );
    expect(row?.sourceLabel).toBe('Crop catalog');
    expect(row?.citation).toBe(
      'catalog/data/crops/corn.json#provenance.economics',
    );
  });
});
