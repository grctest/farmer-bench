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
import { createMarketSystem } from '../../../src/farmbench/engine/market-system.ts';
import {
  FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT,
  forwardOfferPriceCents,
  settleDueForwardContracts,
  signForwardContract,
} from '../../../src/farmbench/engine/marketing-contracts.ts';
import {
  createMarketState,
  marketPrice,
  seasonalMarketFactor,
  sellSpot,
  stepMarketPrices,
} from '../../../src/farmbench/engine/markets.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';

describe('markets', () => {
  test('prices close once per evening and are deterministic by seed and date', () => {
    const market = createMarketState();
    expect(stepMarketPrices(market, 'seed', 1, 'morning')).toBe(market);
    const next = stepMarketPrices(market, 'seed', 1, 'evening', 0);
    expect(next).toEqual(stepMarketPrices(market, 'seed', 1, 'evening', 0));
    expect(stepMarketPrices(next, 'different-seed', 1, 'evening', 0)).toBe(
      next,
    );
    expect(next.lastClose).toEqual({ yearIndex: 0, day: 1 });
    expect(marketPrice(next, 'corn')).toBeGreaterThan(0);
  });

  test('seasonal references dip at harvest and firm before harvest', () => {
    expect(seasonalMarketFactor('corn', 150)).toBeGreaterThan(
      seasonalMarketFactor('corn', 225),
    );
    expect(seasonalMarketFactor('wheat', 85)).toBeGreaterThan(
      seasonalMarketFactor('wheat', 130),
    );
  });

  test('prices stay near seasonal catalog bands and crop shocks are correlated', () => {
    const market = createMarketState();
    const day = 200;
    const target = 500 * seasonalMarketFactor('corn', day);
    const cornResiduals: number[] = [];
    const soybeanResiduals: number[] = [];
    let cornTotal = 0;
    const samples = 500;
    for (let index = 0; index < samples; index += 1) {
      const prices = stepMarketPrices(
        market,
        `market-band-${index}`,
        day,
        'evening',
      ).pricesCents;
      const corn = prices.corn;
      const soybean = prices.soybean;
      if (corn === undefined || soybean === undefined) {
        throw new Error('market profile is missing a crop quote');
      }
      cornTotal += corn;
      cornResiduals.push(Math.log(corn / target));
      soybeanResiduals.push(
        Math.log(soybean / (1200 * seasonalMarketFactor('soybean', day))),
      );
    }

    expect(cornTotal / samples / target).toBeGreaterThan(0.98);
    expect(cornTotal / samples / target).toBeLessThan(1.02);
    expect(correlation(cornResiduals, soybeanResiduals)).toBeGreaterThan(0.1);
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

  test('forward contracts lock an engine quote and settle graded delivery', async () => {
    const run = await createRun({ seed: 'forward-contract-delivery' });
    const signed = signForwardContract(run.state, {
      cropId: 'corn',
      buyer: 'regional-elevator',
      quantity: 3,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: 2,
    });
    expect(signed.code).toBe('OK');
    const contract = signed.state.market?.contracts?.[0];
    if (contract === undefined)
      throw new Error('forward contract was not saved');
    expect(contract.priceCentsPerUnit).toBe(
      forwardOfferPriceCents(
        marketPrice(signed.state.market ?? createMarketState(), 'corn'),
      ),
    );

    const inventoryState = {
      ...signed.state,
      inventory: [
        {
          id: 'FWD-LOT-1',
          productId: 'corn',
          quantity: 4,
          unit: 'bu',
          valueCents: 2_000,
          grade: 'US No. 2',
        },
      ],
    };
    const expectedRevenue = Math.round(contract.priceCentsPerUnit * 0.98) * 3;
    const deliveryClock = {
      ...inventoryState.clock,
      day: 2,
      phase: 'evening' as const,
    };
    const settled = settleDueForwardContracts(inventoryState, deliveryClock);
    const settledContract = settled.market?.contracts?.[0];
    if (settledContract === undefined) {
      throw new Error('settled forward contract was not saved');
    }

    expect(settledContract).toMatchObject({
      status: 'settled',
      deliveredQuantity: 3,
      shortfallQuantity: 0,
      settlementCents: expectedRevenue,
    });
    expect(settled.inventory[0]?.quantity).toBe(1);
    expect(settled.finance.cashCents).toBe(
      inventoryState.finance.cashCents + expectedRevenue,
    );
    assertLedgerBalanced(settled.ledger);
  });

  test('the evening market close settles due contracts through the tick system', async () => {
    const run = await createRun({ seed: 'forward-contract-evening-close' });
    const signed = signForwardContract(run.state, {
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 2,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: 1,
    });
    expect(signed.code).toBe('OK');

    const state = {
      ...signed.state,
      clock: { ...signed.state.clock, phase: 'evening' as const },
      inventory: [
        {
          id: 'FWD-EVENING-LOT',
          productId: 'corn',
          quantity: 2,
          unit: 'bu',
          valueCents: 1_000,
        },
      ],
    };
    const closed = runTick(state, [createMarketSystem()], {
      seed: 'forward-contract-evening-close',
    });

    expect(closed.market?.lastClose).toEqual({ yearIndex: 0, day: 1 });
    expect(closed.market?.contracts?.[0]).toMatchObject({
      status: 'settled',
      deliveredQuantity: 2,
      shortfallQuantity: 0,
    });
    expect(closed.inventory[0]?.quantity).toBe(0);
    assertLedgerBalanced(closed.ledger);
  });

  test('forward shortfall is bought back at spot plus the published penalty', async () => {
    const run = await createRun({ seed: 'forward-contract-shortfall' });
    const signed = signForwardContract(run.state, {
      cropId: 'corn',
      buyer: 'regional-elevator',
      quantity: 2,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: 1,
    });
    expect(signed.code).toBe('OK');
    const spotPrice = marketPrice(
      signed.state.market ?? createMarketState(),
      'corn',
    );
    const deliveryClock = {
      ...signed.state.clock,
      phase: 'evening' as const,
    };
    const settled = settleDueForwardContracts(signed.state, deliveryClock);
    const contract = settled.market?.contracts?.[0];
    if (contract === undefined) throw new Error('forward contract was lost');

    const penalty = 2 * (spotPrice + FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT);
    expect(contract).toMatchObject({
      status: 'defaulted',
      deliveredQuantity: 0,
      shortfallQuantity: 2,
      settlementCents: -penalty,
    });
    expect(settled.finance.cashCents).toBe(
      signed.state.finance.cashCents - penalty,
    );
    assertLedgerBalanced(settled.ledger);
  });

  test('forward contracts roll delivery into the next crop year', async () => {
    const run = await createRun({ seed: 'forward-contract-rollover' });
    const state = {
      ...run.state,
      clock: { ...run.state.clock, day: 365, yearIndex: 0 },
    };
    const signed = signForwardContract(state, {
      cropId: 'corn',
      buyer: 'regional-elevator',
      quantity: 1,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: 1,
    });
    expect(signed.state.market?.contracts?.[0]?.deliveryYearIndex).toBe(1);
  });
});

function correlation(
  left: readonly number[],
  right: readonly number[],
): number {
  const leftMean = left.reduce((sum, value) => sum + value, 0) / left.length;
  const rightMean = right.reduce((sum, value) => sum + value, 0) / right.length;
  let covariance = 0;
  let leftVariance = 0;
  let rightVariance = 0;
  for (let index = 0; index < left.length; index += 1) {
    const leftDelta = (left[index] ?? 0) - leftMean;
    const rightDelta = (right[index] ?? 0) - rightMean;
    covariance += leftDelta * rightDelta;
    leftVariance += leftDelta ** 2;
    rightVariance += rightDelta ** 2;
  }
  return covariance / Math.sqrt(leftVariance * rightVariance);
}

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
