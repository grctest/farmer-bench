/** Wave B regressions: computed quality/grade/IP value must reach cash at sale. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../../src/farmbench/engine/ledger.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-tools#Tool unit tests#wave-b-premiums]]
type Lot = FarmState['inventory'][number];

/** Opens a fresh dispatcher session. */
async function sessionFor(seed: string): Promise<ToolSession> {
  return createSession(await createRun({ seed }));
}

/** Stages a controlled evening market and the supplied lots. */
function stage(
  session: ToolSession,
  lots: readonly Lot[],
  pricesCents: Record<string, number> = { corn: 500, barley: 450 },
): void {
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      clock: { ...session.run.state.clock, phase: 'evening' },
      market: { pricesCents },
      inventory: [...lots],
    },
  };
}

/** Cash actually posted by the ledger for the current state. */
function ledgerCash(session: ToolSession): number {
  return accountBalanceCents(session.run.state.ledger, 'cash');
}

/** Every sale must leave a balanced ledger and a mirrored cash field. */
function expectBalanced(session: ToolSession): void {
  assertLedgerBalanced(session.run.state.ledger);
  expect(session.run.state.finance.cashCents).toBe(ledgerCash(session));
}

/** A high-value conforming lot and a downgraded feed lot of equal size. */
function contrastLots(): { readonly high: Lot; readonly feed: Lot } {
  return {
    high: {
      id: 'LOT-HIGH',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 90_000,
      grade: 'grade_1',
      storageStructureId: 'elevator',
    },
    feed: {
      id: 'LOT-FEED',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 30_000,
      grade: 'feed',
      storageStructureId: 'elevator',
    },
  };
}

describe('Wave B: quality, grade and IP premiums reach cash', () => {
  test('sell_spot pays a high-value lot more than a feed lot of the same quantity', async () => {
    const lots = contrastLots();

    const highSession = await sessionFor('wave-b-spot-high');
    stage(highSession, [lots.high]);
    const highBefore = ledgerCash(highSession);
    const highSale = await invokeTool(highSession, 'sell_spot', {
      lotId: lots.high.id,
      crop: 'corn',
      quantity: 100,
      enforceDelivery: false,
    });
    expect(highSale.code).toBe('OK');
    const highRevenue = (highSale.data as { revenueCents: number })
      .revenueCents;
    expect(ledgerCash(highSession) - highBefore).toBeGreaterThan(0);
    expectBalanced(highSession);

    const feedSession = await sessionFor('wave-b-spot-feed');
    stage(feedSession, [lots.feed]);
    const feedSale = await invokeTool(feedSession, 'sell_spot', {
      lotId: lots.feed.id,
      crop: 'corn',
      quantity: 100,
      enforceDelivery: false,
    });
    expect(feedSale.code).toBe('OK');
    const feedRevenue = (feedSale.data as { revenueCents: number })
      .revenueCents;
    expectBalanced(feedSession);

    expect(highRevenue).toBeGreaterThan(feedRevenue);
  }, 120_000);

  test('settle_elevator honours lot value and posts the revenue it reports', async () => {
    const lots = contrastLots();
    const results: number[] = [];

    for (const [seed, lot] of [
      ['wave-b-elevator-high', lots.high],
      ['wave-b-elevator-feed', lots.feed],
    ] as const) {
      const current = await sessionFor(seed);
      stage(current, [lot]);
      const before = ledgerCash(current);
      const sale = await invokeTool(current, 'settle_elevator', {
        lotId: lot.id,
      });
      expect(sale.code).toBe('OK');
      const data = sale.data as {
        revenueCents: number;
        netRevenueCents: number;
      };
      const cashDelta = ledgerCash(current) - before;
      expect(cashDelta).toBe(data.netRevenueCents);
      expect(data.revenueCents).toBeGreaterThan(0);
      expectBalanced(current);
      results.push(data.revenueCents);
    }
    expect(results[0]).toBeGreaterThan(results[1] as number);
  }, 120_000);

  test('specialty settlement posts IP and malting premiums, not feed prices', async () => {
    const ipHigh: Lot = {
      id: 'LOT-IP',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 90_000,
      grade: 'grade_1',
    };
    const ipFeed: Lot = {
      id: 'LOT-IP-FEED',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 30_000,
      grade: 'feed',
    };
    const payouts: number[] = [];
    for (const [seed, lot, passedSpec] of [
      ['wave-b-ip-high', ipHigh, true],
      ['wave-b-ip-feed', ipFeed, false],
    ] as const) {
      const current = await sessionFor(seed);
      stage(current, [lot]);
      const before = ledgerCash(current);
      const settled = await invokeTool(current, 'settle_specialty_contract', {
        lotId: lot.id,
        quantity: 100,
        passedSpec,
        ipPremiumCentsPerBu: 30,
      });
      expect(settled.code).toBe('OK');
      const data = settled.data as { payableCents: number };
      expect(ledgerCash(current) - before).toBe(data.payableCents);
      expectBalanced(current);
      payouts.push(data.payableCents);
    }
    expect(payouts[0]).toBeGreaterThan(payouts[1] as number);

    const inSpecReport = {
      yieldPotentialPerAcre: 0,
      biologicalYieldPerAcre: 0,
      harvestedYieldPerAcre: 0,
      cumulativeDailyQuality: 0.9,
      qualityHistory: [],
      proteinPct: 11,
      germinationPct: 97,
    };
    const malting: Lot = {
      id: 'LOT-MALT',
      productId: 'barley',
      quantity: 100,
      unit: 'bu',
      valueCents: 70_000,
      grade: 'malting',
      moisturePct: 12,
      harvestReport: inSpecReport,
    };
    const feedBarley: Lot = {
      ...malting,
      id: 'LOT-MALT-FEED',
      grade: 'feed',
      valueCents: 30_000,
      harvestReport: { ...inSpecReport, proteinPct: 14 },
    };
    const maltingPayouts: number[] = [];
    for (const [seed, lot, specsMet] of [
      ['wave-b-malt-good', malting, true],
      ['wave-b-malt-feed', feedBarley, false],
    ] as const) {
      const current = await sessionFor(seed);
      stage(current, [lot]);
      const before = ledgerCash(current);
      const settled = await invokeTool(current, 'settle_specialty_contract', {
        lotId: lot.id,
        contractKind: 'barley',
        quantity: 100,
        ...(specsMet
          ? { proteinPct: 11, moisturePct: 12, germinationPct: 97 }
          : { proteinPct: 14, moisturePct: 12, germinationPct: 97 }),
      });
      expect(settled.code).toBe('OK');
      const data = settled.data as {
        payableCents: number;
        maltingPriceCentsPerBu: number;
        feedPriceCentsPerBu: number;
        maltingSpecsMet: boolean;
        ignoredArgs: readonly string[];
      };
      // Spec is engine-derived from the persisted harvest report; the caller
      // marks above are accepted but reported as ignored.
      expect(data.maltingSpecsMet).toBe(specsMet);
      expect(data.ignoredArgs).toEqual(
        expect.arrayContaining(['proteinPct', 'moisturePct', 'germinationPct']),
      );
      expect(data.maltingPriceCentsPerBu).toBeGreaterThan(
        data.feedPriceCentsPerBu,
      );
      expect(ledgerCash(current) - before).toBe(data.payableCents);
      expectBalanced(current);
      maltingPayouts.push(data.payableCents);
    }
    expect(maltingPayouts[0]).toBeGreaterThan(maltingPayouts[1] as number);
  }, 120_000);

  test('sell_product applies product grade multipliers to cash', async () => {
    const honey = (id: string, grade: string, valueCents: number): Lot => ({
      id,
      productId: 'honey_extracted',
      quantity: 100,
      unit: 'lb',
      valueCents,
      grade,
      seedLotId: `${id}-origin`,
    });
    const sales: number[] = [];
    for (const [seed, lot] of [
      ['wave-b-honey-a', honey('LOT-HONEY-A', 'A', 50_000)],
      ['wave-b-honey-processing', honey('LOT-HONEY-P', 'processing', 50_000)],
      [
        'wave-b-honey-lamb',
        {
          id: 'LOT-LAMB',
          productId: 'lamb',
          quantity: 100,
          unit: 'lb',
          valueCents: 18_000,
          grade: 'A',
          seedLotId: 'LOT-LAMB-origin',
        },
      ],
      [
        'wave-b-honey-hens',
        {
          id: 'LOT-HENS',
          productId: 'spent-hens',
          quantity: 10,
          unit: 'head',
          valueCents: 1_500,
          grade: 'processing',
          seedLotId: 'LOT-HENS-origin',
        },
      ],
    ] as const) {
      const current = await sessionFor(seed);
      stage(current, [lot]);
      const before = ledgerCash(current);
      const sale = await invokeTool(current, 'sell_product', {
        product: lot.productId,
        quantity: lot.quantity,
      });
      expect(sale.code).toBe('OK');
      const data = sale.data as {
        revenueCents: number;
        productQualityMultiplier: number;
      };
      expect(data.productQualityMultiplier).toBeGreaterThan(0);
      expect(ledgerCash(current) - before).toBeGreaterThan(0);
      expectBalanced(current);
      sales.push(data.revenueCents);
    }
    expect(sales[0]).toBeGreaterThan(sales[1] as number);
  }, 120_000);

  test('caller price overrides cannot mint money at any sale path', async () => {
    const absurd = 1_000_000_000;

    const spot = await sessionFor('wave-b-override-spot');
    stage(spot, [contrastLots().high]);
    const spotBefore = ledgerCash(spot);
    const spotSale = await invokeTool(spot, 'sell_spot', {
      lotId: 'LOT-HIGH',
      crop: 'corn',
      quantity: 100,
      priceCents: absurd,
      priceCentsPerUnit: absurd,
      enforceDelivery: false,
    });
    expect(spotSale.code).toBe('INVALID_SALE');
    expect(ledgerCash(spot)).toBe(spotBefore);
    expectBalanced(spot);

    const elevator = await sessionFor('wave-b-override-elevator');
    stage(elevator, [contrastLots().high]);
    const elevatorBefore = ledgerCash(elevator);
    const elevatorSale = await invokeTool(elevator, 'settle_elevator', {
      lotId: 'LOT-HIGH',
      priceCentsPerBu: absurd,
    });
    expect(elevatorSale.code).toBe('OK');
    const elevatorData = elevatorSale.data as {
      revenueCents: number;
      netRevenueCents: number;
    };
    expect(elevatorData.revenueCents).toBeLessThan(absurd);
    expect(ledgerCash(elevator) - elevatorBefore).toBe(
      elevatorData.netRevenueCents,
    );
    expectBalanced(elevator);

    const specialty = await sessionFor('wave-b-override-specialty');
    stage(specialty, [contrastLots().high]);
    const specialtyBefore = ledgerCash(specialty);
    const specialtySale = await invokeTool(
      specialty,
      'settle_specialty_contract',
      {
        lotId: 'LOT-HIGH',
        quantity: 100,
        passedSpec: true,
        priceCentsPerUnit: absurd,
        ipPremiumCentsPerBu: absurd,
        maltingPriceCentsPerBu: absurd,
      },
    );
    expect(specialtySale.code).toBe('OK');
    const specialtyData = specialtySale.data as {
      payableCents: number;
      ignoredArgs: string[];
    };
    expect(specialtyData.ignoredArgs).toEqual(
      expect.arrayContaining(['priceCentsPerUnit', 'ipPremiumCentsPerBu']),
    );
    expect(specialtyData.payableCents).toBeLessThan(absurd);
    expect(ledgerCash(specialty) - specialtyBefore).toBe(
      specialtyData.payableCents,
    );
    expectBalanced(specialty);

    const product = await sessionFor('wave-b-override-product');
    stage(product, [
      {
        id: 'LOT-EGGS',
        productId: 'eggs',
        quantity: 12,
        unit: 'egg',
        valueCents: 320,
        grade: 'A',
      },
    ]);
    const productBefore = ledgerCash(product);
    const productSale = await invokeTool(product, 'sell_product', {
      product: 'eggs',
      quantity: 12,
      priceCentsPerKg: absurd,
      unitPriceCents: absurd,
    });
    expect(productSale.code).toBe('INVALID_SALE');
    expect(ledgerCash(product)).toBe(productBefore);
    expectBalanced(product);
  }, 120_000);
});
