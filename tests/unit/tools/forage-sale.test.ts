import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-tools#Tool unit tests#forage-sale]]
describe('forage sale path', () => {
  test('sells a baled hay lot for real cash at the catalog price', async () => {
    const run = await createRun({ seed: 'forage-sale' });
    const session = createSession(run);
    const cashBefore = session.run.state.finance.cashCents;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        market: {
          ...(session.run.state.market ?? { pricesCents: {} }),
          pricesCents: {
            ...(session.run.state.market?.pricesCents ?? {}),
            hay: 18,
          },
        },
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-HAY-1',
            productId: 'hay',
            quantity: 1000,
            unit: 'kg',
            valueCents: 18000,
          },
        ],
      },
    };
    const sold = await invokeTool(session, 'sell_forage', {
      product: 'hay',
      quantityKg: 1000,
    });
    expect(sold.code).toBe('OK');
    expect((sold.data as { revenueCents: number }).revenueCents).toBe(18000);
    expect(session.run.state.finance.cashCents).toBe(cashBefore + 18000);
    const soldLot = session.run.state.inventory.find(
      (lot) => lot.id === 'L-HAY-1',
    );
    expect(soldLot?.quantity ?? 0).toBe(0);
  });
});
