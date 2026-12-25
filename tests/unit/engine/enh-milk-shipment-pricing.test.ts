/** Enhanced milk shipment pricing: every settled lot prices itself, not the first. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  aggregateMilkLotQuality,
  blendMilkSettlementMultiplier,
} from '../../../src/farmbench/engine/dairy-operations.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { sellLivestockProduct } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

// @lat: [[unit-engine#Engine unit tests#enh-milk-shipment-pricing]]
const catalog = await loadCatalogBundle();

interface MilkLotFixture {
  readonly quantity: number;
  readonly netMultiplier: number;
  readonly scc?: number;
  readonly fatPct?: number;
  readonly proteinPct?: number;
  readonly grade?: string;
}

interface MilkSaleData {
  readonly revenueCents: number;
  readonly milkNetPriceMultiplier: number;
  readonly milkFatPct: number;
  readonly milkProteinPct: number;
  readonly milkGrade: string;
  readonly milkSpoilageShare: number;
}

/** Dairy herd that passes the live gates; the tank is cold and freshly milked. */
function dairyHerd(
  clock: FarmState['clock'],
  overrides: Partial<HerdState> = {},
): HerdState {
  return {
    id: 'H-MILK',
    speciesId: 'dairy_cow',
    head: 10,
    valueCents: 500_000,
    healthPct: 100,
    scc: 100,
    lactationDay: 150,
    milkingsPerDay: 2,
    tankTempC: 3,
    lastMilkDay: clock.day,
    lastMilkYear: clock.yearIndex,
    ...overrides,
  };
}

/** Starting state with one dairy herd and the given settled milk lots. */
function stateWithMilkLots(
  lots: readonly MilkLotFixture[],
  herdOverrides: Partial<HerdState> = {},
): FarmState {
  const base = buildStartingState(catalog);
  const herd = dairyHerd(base.clock, herdOverrides);
  return {
    ...base,
    livestock: [
      ...base.livestock.filter((entry) => entry.speciesId !== 'dairy_cow'),
      herd,
    ],
    inventory: [
      ...base.inventory,
      ...lots.map((lot, index) => ({
        id: `LOT-MILK-${index + 1}`,
        productId: 'milk',
        quantity: lot.quantity,
        unit: 'lb',
        valueCents: Math.round(lot.quantity * 100),
        milkFatPct: lot.fatPct ?? 3.5,
        milkProteinPct: lot.proteinPct ?? 3.0,
        scc: lot.scc ?? 100,
        grade: lot.grade ?? 'standard',
        netPriceMultiplier: lot.netMultiplier,
        origin: {
          herdId: herd.id,
          yearIndex: base.clock.yearIndex,
          day: base.clock.day,
        },
      })),
    ],
  };
}

function sellMilk(state: FarmState, quantity: number) {
  return sellLivestockProduct(
    state,
    { product: 'milk', quantity },
    { catalog },
  );
}

/**
 * Two-lot shipment: 10 lb of the first quality then 100 lb of the second.
 * Same grades and components in every variant so only the multipliers differ.
 */
function shipment(
  firstMultiplier: number,
  secondMultiplier: number,
  secondScc = 350,
): FarmState {
  return stateWithMilkLots([
    {
      quantity: 10,
      netMultiplier: firstMultiplier,
      scc: 100,
      fatPct: 4,
      proteinPct: 3.4,
      grade: 'premium',
    },
    {
      quantity: 100,
      netMultiplier: secondMultiplier,
      scc: secondScc,
      fatPct: 3,
      proteinPct: 2.8,
      grade: 'utility',
    },
  ]);
}

describe('milk shipment aggregation helpers', () => {
  test('aggregates components by quantity and gates on the worst SCC', () => {
    const lots = [
      {
        quantity: 10,
        fatPct: 4,
        proteinPct: 3.4,
        scc: 100,
        netMultiplier: 0.95,
      },
      {
        quantity: 100,
        fatPct: 3,
        proteinPct: 2.8,
        scc: 350,
        netMultiplier: 0.6,
      },
    ];
    expect(aggregateMilkLotQuality(lots)).toEqual({
      fatPct: 3.09,
      proteinPct: 2.85,
      scc: 350,
    });
    expect(aggregateMilkLotQuality([])).toBeUndefined();
  });

  test('blends the settlement multiplier over the lots actually sold', () => {
    const lots = [
      { quantity: 10, netMultiplier: 0.95 },
      { quantity: 100, netMultiplier: 0.6 },
    ];
    expect(blendMilkSettlementMultiplier(lots, 10)).toBe(0.95);
    expect(blendMilkSettlementMultiplier(lots, 50)).toBeCloseTo(0.67, 10);
    expect(blendMilkSettlementMultiplier(lots, 110)).toBeCloseTo(0.6318, 4);
    expect(blendMilkSettlementMultiplier([], 10)).toBeUndefined();
  });
});

describe('milk shipment settlement', () => {
  test('two settled lots price their own quantities, not the first lot', () => {
    const mixed = sellMilk(shipment(0.95, 0.6), 110);
    expect(mixed.code).toBe('OK');
    const mixedData = mixed.data as MilkSaleData;
    expect(mixedData.milkNetPriceMultiplier).toBeCloseTo(0.6318, 4);

    const firstLotOnly = sellMilk(shipment(0.95, 0.95), 110);
    const secondLotOnly = sellMilk(shipment(0.6, 0.6), 110);
    expect(firstLotOnly.code).toBe('OK');
    expect(secondLotOnly.code).toBe('OK');
    expect(mixedData.revenueCents).toBeLessThan(
      (firstLotOnly.data as MilkSaleData).revenueCents,
    );
    expect(mixedData.revenueCents).toBeGreaterThan(
      (secondLotOnly.data as MilkSaleData).revenueCents,
    );
  });

  test('lot order does not change a full-shipment receivable', () => {
    const mixedLots: readonly MilkLotFixture[] = [
      {
        quantity: 10,
        netMultiplier: 0.95,
        scc: 100,
        fatPct: 4,
        proteinPct: 3.4,
        grade: 'premium',
      },
      {
        quantity: 100,
        netMultiplier: 0.6,
        scc: 350,
        fatPct: 3,
        proteinPct: 2.8,
        grade: 'utility',
      },
    ];
    const forward = sellMilk(stateWithMilkLots(mixedLots), 110);
    const reversed = sellMilk(stateWithMilkLots([...mixedLots].reverse()), 110);
    expect(forward.code).toBe('OK');
    expect(reversed.code).toBe('OK');
    expect((reversed.data as MilkSaleData).milkNetPriceMultiplier).toBeCloseTo(
      (forward.data as MilkSaleData).milkNetPriceMultiplier,
      10,
    );
    expect((reversed.data as MilkSaleData).revenueCents).toBe(
      (forward.data as MilkSaleData).revenueCents,
    );
  });

  test('selling only the first lot keeps its exact multiplier', () => {
    const partial = sellMilk(shipment(0.95, 0.6), 10);
    expect(partial.code).toBe('OK');
    expect((partial.data as MilkSaleData).milkNetPriceMultiplier).toBe(0.95);
  });

  test('a single settled lot keeps its exact multiplier and grade', () => {
    const single = sellMilk(
      stateWithMilkLots([
        {
          quantity: 50,
          netMultiplier: 0.87,
          scc: 120,
          fatPct: 3.8,
          proteinPct: 3.2,
          grade: 'standard',
        },
      ]),
      10,
    );
    expect(single.code).toBe('OK');
    const data = single.data as MilkSaleData;
    expect(data.milkNetPriceMultiplier).toBe(0.87);
    expect(data.milkGrade).toBe('standard');
  });

  test('a high-SCC lot cannot free-ride a clean first lot', () => {
    const blocked = sellMilk(shipment(0.95, 0.2, 760), 110);
    expect(blocked.code).toBe('SCC_DUMPED');
    expect(blocked.data).toMatchObject({
      productId: 'milk',
      blockReason: 'SCC_REJECTED',
      scc: 760,
    });
    // The calibrated 400-750k band is penalized, not dumped.
    const penalized = sellMilk(shipment(0.95, 0.2, 450), 110);
    expect(penalized.code).toBe('OK');
  });
});

describe('FB-10-01 milk lot truth survives the last dairy herd', () => {
  function withoutDairyHerd(state: FarmState): FarmState {
    return {
      ...state,
      livestock: state.livestock.filter(
        (herd) => herd.speciesId !== 'dairy_cow',
      ),
    };
  }

  test('a frozen 0.8 multiplier still prices the sale with no live herd', () => {
    const noHerd = withoutDairyHerd(
      stateWithMilkLots([
        { quantity: 100, netMultiplier: 0.8, scc: 100, grade: 'standard' },
      ]),
    );
    const result = sellMilk(noHerd, 100);
    expect(result.code).toBe('OK');
    expect((result.data as MilkSaleData).milkNetPriceMultiplier).toBe(0.8);
  });

  test('a quarantined milk lot is refused with no live herd and no cash change', () => {
    const noHerd = withoutDairyHerd(
      stateWithMilkLots([{ quantity: 100, netMultiplier: 0.8, scc: 100 }]),
    );
    const quarantined: FarmState = {
      ...noHerd,
      inventory: noHerd.inventory.map((lot) =>
        lot.productId === 'milk' ? { ...lot, quarantined: true } : lot,
      ),
    };
    const result = sellMilk(quarantined, 100);
    expect(result.code).toBe('LOT_QUARANTINED');
    expect(result.state.finance.cashCents).toBe(quarantined.finance.cashCents);
  });
});
