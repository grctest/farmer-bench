/** A named but unknown lot id must refuse, never retarget the sale. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit#Unit test suite#sell-spot-unknown-lot]]
function withCornLot(state: FarmState): FarmState {
  return {
    ...state,
    inventory: [
      {
        id: 'L-UNKNOWN-LOT-TEST',
        productId: 'corn',
        quantity: 100,
        unit: 'bu',
        valueCents: 0,
        grade: 'US No. 1',
        storageStructureId: 'elevator',
      },
      ...state.inventory,
    ] as FarmState['inventory'],
  };
}

describe('sell_spot lot identity', () => {
  test('an unknown named lot is refused with unchanged cash and inventory', async () => {
    const run = await createRun({ seed: 'sell-spot-unknown-lot' });
    const session = createSession({ ...run, state: withCornLot(run.state) });
    await invokeTool(session, 'end_phase', {});
    await invokeTool(session, 'end_phase', {});
    const cashBefore = session.run.state.finance.cashCents;
    const inventoryBefore = session.run.state.inventory.map((lot) => lot.id);

    const result = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      lotId: 'L-DOES-NOT-EXIST',
      quantity: 10,
    });

    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('expected UNKNOWN_LOT');
    expect(result.code).toBe('UNKNOWN_LOT');
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
    expect(session.run.state.inventory.map((lot) => lot.id)).toEqual(
      inventoryBefore,
    );
  });

  test('the real lot still sells by id', async () => {
    const run = await createRun({ seed: 'sell-spot-known-lot' });
    const session = createSession({ ...run, state: withCornLot(run.state) });
    await invokeTool(session, 'end_phase', {});
    await invokeTool(session, 'end_phase', {});

    const result = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      lotId: 'L-UNKNOWN-LOT-TEST',
      quantity: 10,
    });

    expect(result.code).not.toBe('UNKNOWN_LOT');
    expect(
      session.run.state.inventory.find((lot) => lot.id === 'L-UNKNOWN-LOT-TEST')
        ?.quantity ?? 0,
    ).toBeLessThan(100);
  });
});
