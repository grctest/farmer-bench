/**
 * Sales-readiness v2 supply-shock-pricing farmer regressions: shortfall-based
 * substitute rationing, difficulty-scaled frequency, deterministic shock
 * scenarios, inline observation shock detail, honest saleable-lot truncation,
 * fertilizer supplier price shocks and expiry-stable rationed deliveries.
 */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { placeInputOrder } from '../../src/farmbench/engine/input-market.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildSalesObservationSlices } from '../../src/farmbench/engine/observe-views.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  advanceSupplyShocks,
  createSupplyShockRecord,
  rationedSupplyQuantity,
  revalidateSupplyShockExposure,
} from '../../src/farmbench/engine/supply-shocks.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const tool = (
  name: string,
  state: FarmState,
  args: unknown,
  context: unknown,
) => {
  const definition = findTool(name);
  if (definition === undefined) throw new TypeError(`${name} is missing`);
  return definition.invoke(state, args, context as never);
};

interface InputQuoteRow {
  readonly productId: string;
  readonly unitPriceCents: number;
  readonly priceMultiplier: number;
  readonly rationingPct: number;
  readonly substitutes: readonly string[];
  readonly priceShockApplied: boolean;
}

const marketQuotes = (
  state: FarmState,
  catalog: unknown,
  seed: string,
): readonly InputQuoteRow[] => {
  const result = tool('get_input_market', state, {}, { catalog, seed });
  if (result.code !== 'OK') {
    throw new TypeError(`get_input_market returned ${result.code}`);
  }
  const data = result.data as { readonly products: readonly InputQuoteRow[] };
  return data.products;
};

describe('F1 fertilizer substitute rationing', () => {
  test('substitute recovery applies to the shortfall, not the desired quantity', () => {
    expect(
      rationedSupplyQuantity({
        desiredQuantity: 10_000,
        rationingPct: 75,
        substitutes: ['manure'],
      }),
    ).toEqual({
      availableQuantity: 8_750,
      shortfallQuantity: 1_250,
      substituteUsed: true,
    });
    expect(
      rationedSupplyQuantity({
        desiredQuantity: 10_000,
        rationingPct: 75,
      }),
    ).toEqual({
      availableQuantity: 7_500,
      shortfallQuantity: 2_500,
      substituteUsed: false,
    });
  });

  test('a fertilizer shock quote publishes the 75% ration with manure substitutes', async () => {
    const run = await createRun({
      seed: '1',
      supplyShockScenario: { shockId: 'shock-fertilizer-spike' },
    });
    const quote = marketQuotes(run.state, run.catalog, run.seed).find(
      (row) => row.productId === 'fertilizer-n',
    );
    expect(quote?.priceMultiplier).toBe(1.8);
    expect(quote?.rationingPct).toBe(75);
    expect(quote?.substitutes).toContain('manure');
  });
});

describe('F2 difficulty-scaled supply-shock frequency', () => {
  test('stress difficulty uses the derived 2.5x multiplier', async () => {
    const stress = await createRun({ seed: '44', difficulty: 'stress' });
    const standard = await createRun({ seed: '44' });
    const fuel = stress.catalog.supplyShocks?.shocks.find(
      (shock) => shock.id === 'shock-fuel-rationing',
    );
    if (fuel === undefined) throw new TypeError('missing fuel shock');
    const definition = {
      ...fuel,
      id: 'supply-test-stress',
      annual_probability: 0.02,
    };
    const stressState: FarmState = {
      ...stress.state,
      supplyShocks: undefined,
    };
    const standardState: FarmState = {
      ...standard.state,
      supplyShocks: undefined,
    };
    const rolled = advanceSupplyShocks({
      state: stressState,
      clock: { yearIndex: 0, day: 1 },
      definitions: [definition],
      seed: '44',
    });
    expect(rolled.started.map((record) => record.shockId)).toEqual([
      'supply-test-stress',
    ]);
    const quiet = advanceSupplyShocks({
      state: standardState,
      clock: { yearIndex: 0, day: 1 },
      definitions: [definition],
      seed: '44',
    });
    expect(quiet.started).toHaveLength(0);
  });
});

describe('F3 deterministic input-shock scenario on seed 1', () => {
  test('supplyShockScenario arms fuel rationing that re-quotes diesel', async () => {
    const run = await createRun({
      seed: '1',
      supplyShockScenario: { shockId: 'shock-fuel-rationing' },
    });
    const active = run.state.supplyShocks?.records ?? [];
    expect(
      active.some(
        (record) =>
          record.shockId === 'shock-fuel-rationing' &&
          record.status === 'active',
      ),
    ).toBe(true);
    const diesel = marketQuotes(run.state, run.catalog, run.seed).find(
      (row) => row.productId === 'diesel',
    );
    expect(diesel?.priceMultiplier).toBe(1.5);
    expect(diesel?.rationingPct).toBe(60);
  });

  test('an unknown shock id is refused at run creation', async () => {
    await expect(
      createRun({
        seed: '1',
        supplyShockScenario: { shockId: 'shock-does-not-exist' },
      }),
    ).rejects.toThrow(/unknown shock/);
  });
});

describe('F4 inline active supply-shock observation', () => {
  test('an active shock appears on the observation with salePriceEffect none', async () => {
    const run = await createRun({
      seed: '1',
      supplyShockScenario: { shockId: 'shock-fuel-rationing' },
    });
    const observation = buildObservation(run.state, {
      catalog: run.catalog,
      navCents: 0,
    });
    expect(observation.activeSupplyShocks).toMatchObject({
      severity: 0.5,
      context: 'input-cost',
      salePriceEffect: 'none',
      enablingTool: 'get_input_market',
    });
    const shock = observation.activeSupplyShocks?.active.find(
      (record) => record.shockId === 'shock-fuel-rationing',
    );
    expect(shock).toMatchObject({
      category: 'fuel',
      priceMultiplier: 1.5,
      rationingPct: 60,
    });
    expect(shock?.expiresDay).toBeGreaterThan(1);
  });
});

describe('F5 bounded saleable-lot slice honesty', () => {
  test('the slice ranks graded lots first and reports total and dropped rows', async () => {
    const base = await createRun({ seed: 'supply-shock-sales-slice' });
    const inertLots = [1, 2, 3, 4, 5].map((index) => ({
      id: `L-00${index}`,
      productId: 'diesel',
      quantity: 100,
      unit: 'L',
      valueCents: 12_000,
    }));
    const gradedLot = {
      id: 'Z-LATE-CORN',
      productId: 'corn',
      quantity: 1_000,
      unit: 'bu',
      valueCents: 460_000,
      grade: 'US No. 1',
    };
    const state = {
      ...base.state,
      inventory: [...inertLots, gradedLot],
    } as unknown as FarmState;
    const sales = buildSalesObservationSlices(state, false);
    expect(sales?.saleableLotsTotal).toBe(6);
    expect(sales?.saleableLots).toHaveLength(4);
    expect(sales?.saleableLotsDropped).toBe(2);
    expect(sales?.inventoryLookupTool).toBe('get_inventory');
    expect(
      sales?.saleableLots?.some((lot) => lot.lotId === 'Z-LATE-CORN'),
    ).toBe(true);
  });
});

describe('F6 fertilizer supplier price shock', () => {
  test('the coop_standard supplier shock fires on both quote and order paths', async () => {
    const run = await createRun({ seed: '20' });
    const fertilizer = run.catalog.products.products.find(
      (product) => product.id === 'fertilizer-n',
    );
    if (fertilizer === undefined) {
      throw new TypeError('missing fertilizer-n product');
    }
    const supplier = run.catalog.products.supplier_policies.find(
      (policy) => policy.id === fertilizer.supplier_id,
    );
    if (supplier === undefined) {
      throw new TypeError('missing fertilizer supplier');
    }
    expect(supplier.price_shock_events).toBe(true);
    const quote = marketQuotes(run.state, run.catalog, run.seed).find(
      (row) => row.productId === 'fertilizer-n',
    );
    expect(quote?.priceShockApplied).toBe(true);
    const order = placeInputOrder(run.state, fertilizer, supplier, 10, {
      seed: run.seed,
    });
    expect(order.code).toBe('OK');
    expect(order.data).toMatchObject({
      priceShockApplied: true,
      unitPriceCents: quote?.unitPriceCents,
    });
  });
});

describe('F7 shock expiry keeps rationed deliveries stable', () => {
  test('an expiry-only tick does not re-ration or re-refund a delivery', async () => {
    const run = await createRun({ seed: 'supply-shock-expiry' });
    const fuel = run.catalog.supplyShocks?.shocks.find(
      (shock) => shock.id === 'shock-fuel-rationing',
    );
    if (fuel === undefined) throw new TypeError('missing fuel shock');
    const startedRecord = {
      ...createSupplyShockRecord({
        id: 'SS-EXP',
        definition: fuel,
        clock: { yearIndex: 0, day: 1 },
        seed: run.seed,
      }),
      expiresYearIndex: 0,
      expiresDay: 10,
    };
    const state: FarmState = {
      ...run.state,
      supplyShocks: {
        records: [startedRecord],
        lastUpdateYearIndex: 0,
        lastUpdateDay: 1,
      },
      scheduled: [
        {
          id: 'PO-EXP',
          dueDay: 15,
          dueYearIndex: 0,
          kind: 'input_delivery',
          amountCents: 10_000,
          productId: 'diesel',
          quantity: 100,
          unit: 'L',
          inventoryLotId: 'L-PO-EXP',
          supplierId: 'fuel_terminal',
        },
      ],
    };
    const started = revalidateSupplyShockExposure({
      state,
      clock: { yearIndex: 0, day: 1 },
      active: [startedRecord],
      started: [startedRecord],
      products: run.catalog.products,
    }).state;
    const reduced = started.scheduled.find((item) => item.id === 'PO-EXP');
    expect(reduced?.quantity).toBe(60);
    const cashAfterStart = started.finance.cashCents;
    const expired = advanceSupplyShocks({
      state: started,
      clock: { yearIndex: 0, day: 30 },
      definitions: run.catalog.supplyShocks?.shocks ?? [],
      seed: run.seed,
      frequencyMultiplier: 0,
    });
    expect(expired.expired.map((record) => record.id)).toContain('SS-EXP');
    const after = expired.state.scheduled.find((item) => item.id === 'PO-EXP');
    expect(after?.quantity).toBe(60);
    expect(expired.state.finance.cashCents).toBe(cashAfterStart);
  });
});
