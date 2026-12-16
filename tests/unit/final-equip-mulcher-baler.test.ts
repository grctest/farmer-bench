/** Final equipment regressions: cover termination and baler posting rules. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  AUCTION_RELIST_COST_CENTS,
  GROUNDED_CONDITION,
  machineWorkRateFactor,
} from '../../src/farmbench/engine/machinery.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import {
  createTerminateWorkOrder,
  NOT_A_COVER,
} from '../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit#Unit test suite#final-equip-mulcher-baler]]
const catalog = await loadCatalogBundle();

function withStand(cropId: string): FarmState {
  const state = buildStartingState(catalog);
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  return {
    ...state,
    fields: [
      {
        ...field,
        id: 'F-001',
        cropStand: { cropId, stage: 'mature' } as never,
      },
    ],
  };
}

describe('standing cash crops cannot be silently terminated', () => {
  test('a corn stand is refused with NOT_A_COVER and no work order', () => {
    const state = withStand('corn');
    const result = createTerminateWorkOrder(state, { fieldId: 'F-001' }, {
      catalog,
    } as never);
    expect(result.code).toBe(NOT_A_COVER);
    expect(result.state).toBe(state);
    expect(result.state.workOrders).toHaveLength(state.workOrders.length);
  });

  test('a cover stand is still terminable', () => {
    const state = withStand('cover_mix');
    const result = createTerminateWorkOrder(state, { fieldId: 'F-001' }, {
      catalog,
    } as never);
    expect(result.code === 'OK' || result.code === 'QUEUED').toBe(true);
    expect(result.state.workOrders.length).toBeGreaterThan(
      state.workOrders.length,
    );
  });
});

describe('a grounded baler has zero work rate', () => {
  test('sub-grounded condition returns 0, the grounded band keeps 0.8', () => {
    expect(machineWorkRateFactor(GROUNDED_CONDITION - 1)).toBe(0);
    expect(machineWorkRateFactor(GROUNDED_CONDITION)).toBe(0.8);
    expect(machineWorkRateFactor(70)).toBe(1);
  });
});

describe('the auction fee belongs to the failed sale', () => {
  test('a reserve failure posts 7500 cents once and relisting posts nothing', async () => {
    const run = await createRun({ seed: 'final-equip-auction' });
    const session = createSession(run);
    const machineId = run.state.machinery.machines[0]?.machineId;
    if (machineId === undefined) throw new Error('missing starting machine');
    const cashBefore = session.run.state.finance.cashCents;
    const listed = await invokeTool(session, 'list_machine_auction', {
      machineId,
      reservePriceCents: 50_000_000,
    });
    expect(listed.code).toBe('OK');
    const listingId = (listed.data as { listing: { id: string } }).listing.id;

    const failed = await invokeTool(session, 'settle_machine_auction', {
      listingId,
    });
    expect(failed.code).toBe('OK');
    expect(failed.data).toMatchObject({
      sold: false,
      reason: 'reserve_not_met',
    });
    expect(session.run.state.finance.cashCents).toBe(
      cashBefore - AUCTION_RELIST_COST_CENTS,
    );

    const relisted = await invokeTool(session, 'relist_machine_auction', {
      listingId,
    });
    expect(relisted.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBe(
      cashBefore - AUCTION_RELIST_COST_CENTS,
    );
    expect((relisted.data as { relistFeeCents: number }).relistFeeCents).toBe(
      0,
    );
  });
});
