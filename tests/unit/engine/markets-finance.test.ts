/** Markets. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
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
import { qualityAdjustedPriceCents } from '../../../src/farmbench/engine/market-sale-paths.ts';
import {
  ageStoredGrainGradesNight,
  applyDeliveryWindowMisses,
  createMarketSystem,
  MARKET_REALIZED_LOSS_ENABLING_TOOL,
  marketRealizedLossObservation,
} from '../../../src/farmbench/engine/market-system.ts';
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
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';

/** Coherent clock for a run day and phase, derived from the tick authority. */
function clockOn(
  yearIndex: number,
  day: number,
  phase: (typeof PHASES)[number],
) {
  return clockAtTick((yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(phase));
}

// @lat: [[unit-engine#Engine unit tests#markets]]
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
      const corn = prices['corn'];
      const soybean = prices['soybean'];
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

  test('deferred-payment contracts hold proceeds as receivables until due', async () => {
    const run = await createRun({ seed: 'deferred-payment-contract' });
    const signed = signForwardContract(run.state, {
      type: 'deferred_pay',
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 2,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: 1,
      paymentDay: 3,
    });
    expect(signed.code).toBe('OK');
    const contract = signed.state.market?.contracts?.[0];
    if (contract === undefined) {
      throw new Error('deferred-payment contract was not saved');
    }
    expect(contract.priceCentsPerUnit).toBe(
      marketPrice(signed.state.market ?? createMarketState(), 'corn'),
    );
    const inventoryState = {
      ...signed.state,
      inventory: [
        {
          id: 'DEFERRED-CORN',
          productId: 'corn',
          quantity: 2,
          unit: 'bu',
          valueCents: 1_000,
        },
      ],
    };
    const deliveryClock = {
      ...inventoryState.clock,
      day: 1,
      phase: 'evening' as const,
    };
    const delivered = settleDueForwardContracts(inventoryState, deliveryClock);
    const receivableCents = Math.round(2 * contract.priceCentsPerUnit);
    expect(delivered.market?.contracts?.[0]).toMatchObject({
      type: 'deferred_pay',
      status: 'pending_payment',
      deliveredQuantity: 2,
      paymentDay: 3,
      receivableCents,
    });
    expect(delivered.finance.cashCents).toBe(signed.state.finance.cashCents);
    expect(accountBalanceCents(delivered.ledger, 'receivables')).toBe(
      accountBalanceCents(signed.state.ledger, 'receivables') + receivableCents,
    );
    assertStateInvariants(delivered);

    const beforePayment = settleDueForwardContracts(delivered, {
      ...deliveryClock,
      day: 2,
    });
    expect(beforePayment.finance.cashCents).toBe(delivered.finance.cashCents);
    expect(beforePayment.ledger.postings).toHaveLength(
      delivered.ledger.postings.length,
    );

    const paid = settleDueForwardContracts(delivered, {
      ...deliveryClock,
      day: 3,
    });
    expect(paid.market?.contracts?.[0]).toMatchObject({
      status: 'settled',
      receivableCents: 0,
    });
    expect(paid.finance.cashCents).toBe(
      delivered.finance.cashCents + receivableCents,
    );
    expect(accountBalanceCents(paid.ledger, 'receivables')).toBe(
      accountBalanceCents(run.state.ledger, 'receivables'),
    );
    expect(paid.ledger.postings.at(-1)?.memo).toBe(
      `Deferred payment received: ${contract.id}`,
    );
    assertLedgerBalanced(delivered.ledger);
    assertLedgerBalanced(paid.ledger);
    assertStateInvariants(paid);
  });

  test('forward deliveries apply elevator fees, shrink, and severe gates', async () => {
    const run = await createRun({ seed: 'forward-elevator-settlement' });
    const signed = signForwardContract(run.state, {
      cropId: 'corn',
      buyer: 'regional-elevator',
      quantity: 3.73,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: 2,
    });
    const contract = signed.state.market?.contracts?.[0];
    if (contract === undefined) {
      throw new Error('forward contract was not saved');
    }
    const inventoryState = {
      ...signed.state,
      inventory: [
        {
          id: 'FWD-WET-CORN',
          productId: 'corn',
          quantity: 4,
          unit: 'bu',
          moisturePct: 20,
          valueCents: 2_000,
          grade: 'US No. 2',
        },
      ],
    };
    const deliveryClock = {
      ...inventoryState.clock,
      day: 2,
      phase: 'evening' as const,
    };
    const unitPrice = qualityAdjustedPriceCents(
      contract.priceCentsPerUnit,
      'US No. 2',
    );
    const grossRevenue = Math.round(3.73 * unitPrice);
    const dryingFee = 120;
    const settled = settleDueForwardContracts(
      inventoryState,
      deliveryClock,
      run.catalog.grainHandling,
    );
    const settledContract = settled.market?.contracts?.[0];
    if (settledContract === undefined) {
      throw new Error('settled forward contract was not saved');
    }

    expect(settledContract).toMatchObject({
      status: 'settled',
      deliveredQuantity: 3.73,
      grossDeliveredQuantity: 4,
      scaleShrinkQuantity: 0.27,
      dryingFeeCents: dryingFee,
      shortfallQuantity: 0,
      settlementCents: grossRevenue - dryingFee,
    });
    expect(settled.inventory.some((lot) => lot.quantity <= 0)).toBe(false);
    expect(accountBalanceCents(settled.ledger, 'storage')).toBe(dryingFee);
    expect(accountBalanceCents(settled.ledger, 'crop_sales')).toBe(
      grossRevenue,
    );
    expect(settled.ledger.postings.at(-1)?.memo).toBe(
      `Forward contract delivery: ${contract.id}`,
    );
    assertLedgerBalanced(settled.ledger);

    const severeState = {
      ...signed.state,
      inventory: [
        {
          id: 'FWD-SEVERE-CORN',
          productId: 'corn',
          quantity: 4,
          unit: 'bu',
          moisturePct: 23,
          valueCents: 2_000,
        },
      ],
    };
    const rejected = settleDueForwardContracts(
      severeState,
      deliveryClock,
      run.catalog.grainHandling,
    );
    expect(rejected.market?.contracts?.[0]).toMatchObject({
      status: 'defaulted',
      deliveredQuantity: 0,
      grossDeliveredQuantity: 0,
      scaleShrinkQuantity: 0,
      dryingFeeCents: 0,
      shortfallQuantity: 3.73,
    });
    expect(rejected.inventory[0]?.quantity).toBe(4);
    assertLedgerBalanced(rejected.ledger);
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
      clock: clockOn(
        signed.state.clock.yearIndex,
        signed.state.clock.day,
        'evening',
      ),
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
    const closed = runTick(
      state,
      [createMarketSystem(run.catalog.grainHandling)],
      {
        seed: 'forward-contract-evening-close',
      },
    undefined, { allowPartialSystems: true });

    expect(closed.market?.lastClose).toEqual({ yearIndex: 0, day: 1 });
    expect(closed.market?.contracts?.[0]).toMatchObject({
      status: 'settled',
      deliveredQuantity: 2,
      shortfallQuantity: 0,
    });
    expect(closed.inventory.some((lot) => lot.quantity <= 0)).toBe(false);
    assertLedgerBalanced(closed.ledger);
  });

  test('the market system waits for a contract delivery slot', async () => {
    const run = await createRun({ seed: 'forward-contract-delivery-slot' });
    const signed = signForwardContract(run.state, {
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 2,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: 1,
      deliverySlot: 'afternoon',
    });
    const state = {
      ...signed.state,
      inventory: [
        {
          id: 'FWD-AFTERNOON-LOT',
          productId: 'corn',
          quantity: 2,
          unit: 'bu',
          valueCents: 1_000,
        },
      ],
    };
    const marketSystem = createMarketSystem(run.catalog.grainHandling);
    const afterMorning = runTick(state, [marketSystem], {
      seed: 'forward-contract-delivery-slot',
    }, undefined, { allowPartialSystems: true });
    expect(afterMorning.market?.contracts?.[0]?.status).toBe('open');
    expect(afterMorning.inventory[0]?.quantity).toBe(2);

    const afterAfternoon = runTick(afterMorning, [marketSystem], {
      seed: 'forward-contract-delivery-slot',
    }, undefined, { allowPartialSystems: true });
    expect(afterAfternoon.market?.contracts?.[0]).toMatchObject({
      status: 'settled',
      deliveredQuantity: 2,
    });
    expect(afterAfternoon.inventory.some((lot) => lot.quantity <= 0)).toBe(
      false,
    );
    expect(afterAfternoon.ledger.postings.at(-1)?.phase).toBe('afternoon');
    assertLedgerBalanced(afterAfternoon.ledger);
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

    const deferred = signForwardContract(state, {
      type: 'deferred_pay',
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 1,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: 300,
      paymentDay: 30,
    });
    expect(deferred.state.market?.contracts?.[0]).toMatchObject({
      deliveryYearIndex: 1,
      paymentYearIndex: 2,
      paymentDay: 30,
    });
  });
});

/** Correlation. */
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

// @lat: [[unit-engine#Engine unit tests#finance]]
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

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT).not.toBeAny();
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(accrueInterest).not.toBeAny();
expectTypeOf(assertLedgerBalanced).not.toBeAny();
expectTypeOf(assertStateInvariants).not.toBeAny();
expectTypeOf(borrowOperatingLine).not.toBeAny();
expectTypeOf(createMarketState).not.toBeAny();
expectTypeOf(createMarketSystem).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(forwardOfferPriceCents).not.toBeAny();
expectTypeOf(marketPrice).not.toBeAny();
expectTypeOf(qualityAdjustedPriceCents).not.toBeAny();
expectTypeOf(repayOperatingLine).not.toBeAny();
expectTypeOf(runTick).not.toBeAny();
expectTypeOf(seasonalMarketFactor).not.toBeAny();
expectTypeOf(sellSpot).not.toBeAny();
expectTypeOf(settleDueForwardContracts).not.toBeAny();
expectTypeOf(signForwardContract).not.toBeAny();
expectTypeOf(stepMarketPrices).not.toBeAny();

// @lat: [[events-markets#Markets and risks#Markets and prices]]
describe('market settlement realized loss', () => {
  async function nightState(): Promise<FarmState> {
    const run = await createRun({ seed: 'market-realized-loss' });
    return {
      ...run.state,
      clock: {
        ...run.state.clock,
        yearIndex: 0,
        day: 200,
        phase: 'night' as const,
      },
      scheduled: [],
      structures: [
        ...run.state.structures,
        {
          id: 'LOSS-BIN',
          name: 'Wet bin',
          capacity: 20_000,
          capacityUnit: 'bu',
          condition: 70,
          resaleValueCents: 800_000,
        },
      ],
      inventory: [
        {
          id: 'LOSS-DRY',
          productId: 'corn',
          quantity: 10_000,
          unit: 'bu',
          valueCents: 5_000_000,
          moisturePct: 15,
        },
        {
          id: 'LOSS-HOT',
          productId: 'corn',
          quantity: 10_000,
          unit: 'bu',
          valueCents: 5_000_000,
          moisturePct: 22,
          wetHoldingHours: 30,
          wetHoldingLimitHours: 24,
          storageStructureId: 'LOSS-BIN',
        },
      ],
    };
  }

  test('night storage and heating losses post into the shared realized-loss bucket', async () => {
    const state = await nightState();
    const after = createMarketSystem().run(state, {
      completedClock: state.clock,
      seed: 'market-realized-loss',
    }) as FarmState;
    const observed = marketRealizedLossObservation(after);
    expect(observed.storageLossCents).toBeGreaterThan(0);
    expect(observed.heatingLossCents).toBeGreaterThan(0);
    expect(observed.deliveryLossCents).toBe(0);
    expect(observed.realizedLossCents).toBe(
      observed.storageLossCents + observed.heatingLossCents,
    );
    expect(observed.enablingTool).toBe(MARKET_REALIZED_LOSS_ENABLING_TOOL);
    expect(accountBalanceCents(after.ledger, 'losses')).toBe(
      observed.realizedLossCents,
    );
    expect(accountBalanceCents(after.ledger, 'cash')).toBe(
      after.finance.cashCents,
    );
    assertLedgerBalanced(after.ledger);
    const heating = after.notices.find(
      (notice) => notice.code === 'SILO_HEATING',
    );
    expect(heating).toMatchObject({ enablingTool: 'manage_storage' });
    expect(
      (heating as unknown as { readonly realizedLossCents: number })
        .realizedLossCents,
    ).toBeGreaterThan(0);
  });

  test('a delivery miss posts realized loss to cash and is charged once', async () => {
    const run = await createRun({ seed: 'delivery-realized-loss' });
    const state = {
      ...run.state,
      clock: { ...run.state.clock, day: 3, phase: 'night' as const },
      scheduled: [
        {
          id: 'DL-REALIZED',
          dueDay: 1,
          dueYearIndex: 0,
          kind: 'delivery' as const,
          amountCents: null,
          productId: 'elevator',
          quantity: 100,
          unit: 'bu',
        },
      ],
    };
    const after = applyDeliveryWindowMisses(state, state.clock);
    const observed = marketRealizedLossObservation(after);
    expect(observed.deliveryLossCents).toBe(800);
    expect(observed.realizedLossCents).toBe(800);
    expect(after.finance.cashCents).toBe(state.finance.cashCents - 800);
    const notice = after.notices.find(
      (item) => item.code === 'DELIVERY_WINDOW_MISSED',
    );
    expect(notice).toMatchObject({
      realizedLossCents: 800,
      enablingTool: MARKET_REALIZED_LOSS_ENABLING_TOOL,
    });
    expect(
      applyDeliveryWindowMisses(after, after.clock).finance.cashCents,
    ).toBe(after.finance.cashCents);
    assertLedgerBalanced(after.ledger);
  });

  test('grade ageing is idempotent within one tick', async () => {
    const run = await createRun({ seed: 'grade-age-idempotent' });
    const lot = {
      id: 'AGE-IDEMPOTENT',
      productId: 'corn',
      quantity: 1_000,
      unit: 'bu',
      valueCents: 500_000,
      grade: 'US No. 1',
      storageQuality: {
        storedYearIndex: 0,
        storedDay: 1,
        handlingClass: 'grain' as const,
        storageLossPct: 0,
      },
    } as (typeof run.state.inventory)[number];
    const clock = { ...run.state.clock, yearIndex: 0, day: 130 };
    const first = ageStoredGrainGradesNight([lot], clock);
    expect(first[0]?.grade).toBe('US No. 3');
    expect(first[0]).not.toBe(lot);
    const second = ageStoredGrainGradesNight(first, clock);
    expect(second).toBe(first);
    expect(second[0]?.grade).toBe('US No. 3');
  });
});
