import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accrueInterest,
  borrowOperatingLine,
  repayOperatingLine,
} from '../../../src/farmbench/engine/finance.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../../src/farmbench/engine/ledger.ts';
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

  test('uses crop-specific and crop-year-specific price shocks', () => {
    const market = {
      pricesCents: { corn: 1_000_000_000, oats: 1_000_000_000 },
    };
    expect(stepMarketPrices(market, 'coord-test', 125, 'afternoon', 0)).toEqual(
      { pricesCents: { corn: 1_002_344_692, oats: 1_003_445_911 } },
    );
    expect(stepMarketPrices(market, 'coord-test', 125, 'afternoon', 1)).toEqual(
      { pricesCents: { corn: 1_006_227_158, oats: 990_608_557 } },
    );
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
    expect(accountBalanceCents(result.state.ledger, 'cash')).toBe(
      result.state.finance.cashCents,
    );
    expect(accountBalanceCents(result.state.ledger, 'crop_sales')).toBe(2000);
    assertLedgerBalanced(result.state.ledger);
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
