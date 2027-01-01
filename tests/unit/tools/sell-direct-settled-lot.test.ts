/** Regressions for settled-lot pricing on the sell_direct channel. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-tools#Tool unit tests#sell-direct-settled-lot]]
const LOT_QUANTITY = 100;
const LOT_VALUE_CENTS = 300_000;

async function sessionWithPotatoLot(grade: string | null) {
  const run = await createRun({ seed: 'sell-direct-settled-lot' });
  const session = createSession(run);
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      inventory: [
        {
          id: 'L-GRADED-POTATO',
          productId: 'potato',
          quantity: LOT_QUANTITY,
          unit: 'cwt',
          valueCents: LOT_VALUE_CENTS,
          grade,
        },
        ...session.run.state.inventory.filter(
          (lot) => lot.productId !== 'potato',
        ),
      ],
    },
  };
  return session;
}

interface DirectSaleData {
  code: string;
  priceCentsPerUnit: number;
  revenueCents: number;
}

async function sell(session: Awaited<ReturnType<typeof sessionWithPotatoLot>>) {
  const cashBefore = session.run.state.finance.cashCents;
  const result = await invokeTool(session, 'sell_direct', {
    channel: 'direct_csa',
    crop: 'potato',
    quantity: LOT_QUANTITY,
    priceCents: 1,
    priceCentsPerKg: 1,
  });
  expect(result.code).toBe('OK');
  const data = result.data as DirectSaleData;
  return {
    data,
    cashBefore,
    cashAfter: session.run.state.finance.cashCents,
    state: session.run.state,
  };
}

describe('sell_direct settled-lot pricing', () => {
  test('a graded lot settles at the market quote, capped below its book value', async () => {
    const { data, cashBefore, cashAfter, state } = await sell(
      await sessionWithPotatoLot('A'),
    );
    expect(data.priceCentsPerUnit).toBe(1332);
    expect(data.priceCentsPerUnit).toBeLessThan(LOT_VALUE_CENTS / LOT_QUANTITY);
    expect(data.revenueCents).toBe(
      Math.round(data.priceCentsPerUnit * LOT_QUANTITY),
    );
    expect(cashAfter).toBeGreaterThan(cashBefore);
    expect(cashAfter).toBe(accountBalanceCents(state.ledger, 'cash'));
    expect(
      state.inventory.find((lot) => lot.id === 'L-GRADED-POTATO')?.quantity ??
        0,
    ).toBe(0);
  });

  test('caller-supplied prices are ignored for graded lots', async () => {
    const low = await sell(await sessionWithPotatoLot('A'));
    const run = await createRun({ seed: 'sell-direct-settled-lot' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [
          {
            id: 'L-GRADED-POTATO',
            productId: 'potato',
            quantity: LOT_QUANTITY,
            unit: 'cwt',
            valueCents: LOT_VALUE_CENTS,
            grade: 'A',
          },
          ...session.run.state.inventory.filter(
            (lot) => lot.productId !== 'potato',
          ),
        ],
      },
    };
    const result = await invokeTool(session, 'sell_direct', {
      channel: 'direct_csa',
      crop: 'potato',
      quantity: LOT_QUANTITY,
      priceCents: 1_000_000_000,
      priceCentsPerKg: 1_000_000_000,
    });
    expect(result.code).toBe('OK');
    expect((result.data as DirectSaleData).priceCentsPerUnit).toBe(
      low.data.priceCentsPerUnit,
    );
    expect((result.data as DirectSaleData).revenueCents).toBe(
      low.data.revenueCents,
    );
  });

  test('an ungraded lot keeps the direct-channel market price', async () => {
    const graded = await sell(await sessionWithPotatoLot('A'));
    const ungraded = await sell(await sessionWithPotatoLot(null));
    expect(ungraded.data.priceCentsPerUnit).toBe(graded.data.priceCentsPerUnit);
    expect(ungraded.data.priceCentsPerUnit).toBeLessThan(
      LOT_VALUE_CENTS / LOT_QUANTITY,
    );
  });
});
