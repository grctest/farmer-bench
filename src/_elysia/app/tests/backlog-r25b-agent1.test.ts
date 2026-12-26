import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../farmbench/engine/scenario.ts';
import type { FarmState } from '../../../farmbench/engine/state/types.ts';
import { findTool } from '../../../farmbench/tools/registry.ts';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-dashboard-server#Server dashboard tests#backlog-r25b-agent1]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r25b-agent1',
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

/** Farm state with one graded, elevated grain lot ready to settle. */
function withLot(id: string): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    inventory: [
      ...base.inventory.filter((lot) => lot.id !== id),
      {
        id,
        productId: 'corn',
        quantity: 100,
        unit: 'bu',
        valueCents: 50_000,
        grade: 'US No. 1',
        storageStructureId: 'elevator',
      },
    ],
  };
}

describe('round-25b itemized settlement receipts', () => {
  test('a settled elevator ticket persists its itemized lines', () => {
    const state = withLot('L-R25B-LINES');
    const settle = findTool('settle_elevator');
    if (settle === undefined) throw new TypeError('missing settle_elevator');
    const result = settle.invoke(state, { lotId: 'L-R25B-LINES' }, {
      catalog,
      seed: 'r25b-settlement-lines',
    } as never);
    expect(result.code).toBe('OK');
    const settlements = result.state.elevator?.settlements ?? [];
    expect(settlements).toHaveLength(1);
    const receipt = settlements[0];
    expect(receipt?.lines).toBeDefined();
    expect(receipt?.lines?.length).toBeGreaterThan(0);
    expect(receipt?.lines?.[0]).toMatchObject({ label: 'gross' });
    expect(receipt?.grossCents).toBe(receipt?.lines?.[0]?.amountCents);
    expect(receipt?.deductionsCents).toBeLessThanOrEqual(0);
  });

  test('the turn context publishes the itemized receipt and stops naming it unpublished', async () => {
    const state = withLot('L-R25B-PROJECT');
    const settle = findTool('settle_elevator');
    if (settle === undefined) throw new TypeError('missing settle_elevator');
    const settled = settle.invoke(state, { lotId: 'L-R25B-PROJECT' }, {
      catalog,
      seed: 'r25b-settlement-projection',
    } as never);
    expect(settled.code).toBe('OK');
    const run = await createRun({ seed: 'r25b-settlement-projection' });
    const session = createSession({
      ...run,
      state: settled.state,
    });
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const board = context.desks?.sales?.settlementReceipts;
    expect(board?.receipts).toHaveLength(1);
    const receipt = board?.receipts[0];
    expect(receipt?.lines).toBeDefined();
    expect(receipt?.lines?.[0]).toMatchObject({ label: 'gross' });
    expect(
      board?.unpublished?.some((entry) => entry.field === 'lineItems') ?? false,
    ).toBe(false);
  });

  test('a legacy receipt without lines still names lineItems unpublished', async () => {
    const run = await createRun({ seed: 'r25b-legacy-receipt' });
    const session = createSession(run);
    const state = session.run.state;
    const patched = {
      ...state,
      elevator: {
        ...(state.elevator ?? { tickets: 0 }),
        settlements: [
          {
            ticketId: 'SETTLE-LEGACY-0-5-LOT-LEGACY',
            lotId: 'LOT-LEGACY',
            yearIndex: 0,
            day: 5,
            netCents: 12_345,
          },
        ],
      },
    } as unknown as typeof state;
    const context = buildTurnContext({
      session: { ...session, run: { ...session.run, state: patched } },
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const board = context.desks?.sales?.settlementReceipts;
    expect(board?.receipts[0]?.lines).toBeUndefined();
    expect(board?.unpublished?.[0]?.field).toBe('lineItems');
  });
});
