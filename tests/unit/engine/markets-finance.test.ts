import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accrueInterest,
  borrowOperatingLine,
  repayOperatingLine,
} from '../../../src/farmbench/engine/finance.ts';
import {
  createMarketState,
  marketPrice,
  sellSpot,
  stepMarketPrices,
} from '../../../src/farmbench/engine/markets.ts';

describe('markets', () => {
  test('prices step deterministically', () => {
    const market = createMarketState();
    const next = stepMarketPrices(market, 'seed', 1, 'morning');
    expect(marketPrice(next, 'corn')).toBeGreaterThan(0);
  });

  test('sellSpot reduces inventory and increases cash', async () => {
    const run = await createRun({ seed: 'market-sell' });
    const state = {
      ...run.state,
      inventory: [
        {
          id: 'L-1',
          productId: 'corn',
          quantity: 10,
          unit: 'bu',
          valueCents: 5000,
        },
      ],
    };
    const result = sellSpot(state, 'corn', 4, 500);
    expect(result.revenueCents).toBe(2000);
    expect(result.state.finance.cashCents).toBe(state.finance.cashCents + 2000);
    expect(result.state.inventory[0]?.quantity).toBe(6);
  });
});

describe('finance', () => {
  test('borrow and repay update debt and cash', async () => {
    const run = await createRun({ seed: 'finance-test' });
    const borrowed = borrowOperatingLine(run.state, 1000);
    expect(borrowed.finance.debtCents).toBe(1000);
    expect(borrowed.finance.cashCents).toBe(run.state.finance.cashCents + 1000);
    const repaid = repayOperatingLine(borrowed, 400);
    expect(repaid.finance.debtCents).toBe(600);
  });

  test('interest accrual increases debt', async () => {
    const run = await createRun({ seed: 'interest-test' });
    const borrowed = borrowOperatingLine(run.state, 10000);
    const accrued = accrueInterest(borrowed, 800, 1);
    expect(accrued.finance.debtCents).toBeGreaterThan(10000);
  });
});
