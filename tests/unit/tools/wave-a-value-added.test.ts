/** Wave A regression: tool-produced raw kg lot -> processing -> public finished-good sale. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  channelPremiumPct,
  directSalePriceCents,
} from '../../../src/farmbench/engine/direct-channels.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  finishedGoodPriceCentsPerKg,
  LB_PER_KG,
} from '../../../src/farmbench/engine/value-added-processing.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-tools#Tool unit tests#wave-a-value-added]]
const PARLOR = {
  machineId: 'M-PARLOR',
  equipmentId: 'milking_parlor',
  condition: 100,
  engineHours: null,
  resaleValueCents: 0,
  parlorStalls: 24,
};

/** Dairy herd whose milk is intentionally within one cheese line's daily capacity. */
function dairyHerd(): HerdState {
  return {
    id: 'H-D01',
    speciesId: 'dairy_cow',
    head: 10,
    valueCents: 2_000_000,
    feedReserveKg: 1_000,
    feedReserveValueCents: 30_000,
    waterReserveL: 1_000,
    healthPct: 100,
    productUnits: 220,
    manureKg: 0,
    lactationDay: 150,
    scc: 150,
    mastitis: 0,
    milkingsPerDay: 2,
    housing: 'confined',
  };
}

/** Adds a parlor and a test dairy herd to the seeded state. */
function withDairy(state: FarmState): FarmState {
  return {
    ...state,
    machinery: {
      ...state.machinery,
      machines: [...state.machinery.machines, PARLOR],
    },
    livestock: [
      ...state.livestock.filter((herd) => herd.speciesId !== 'dairy_cow'),
      dairyHerd(),
    ],
    // Finished goods need an authoritative quote in market state before a
    // sale can settle; the published provisional register supplies it.
    market: {
      ...state.market,
      pricesCents: {
        ...state.market?.pricesCents,
        processed_cheese: finishedGoodPriceCentsPerKg('processed_cheese') ?? 0,
      },
    },
  };
}

/** Opens a dispatcher session with the dairy staging applied. */
async function stagedSession(seed: string): Promise<ToolSession> {
  const session = createSession(await createRun({ seed }));
  session.run = { ...session.run, state: withDairy(session.run.state) };
  return session;
}

/** Sums every posting's debits and credits to check whole-ledger balance. */
function ledgerTotals(state: FarmState): { debits: number; credits: number } {
  return state.ledger.postings.reduce(
    (totals, posting) => ({
      debits:
        totals.debits +
        posting.entries
          .filter((entry) => entry.direction === 'debit')
          .reduce((sum, entry) => sum + entry.amountCents, 0),
      credits:
        totals.credits +
        posting.entries
          .filter((entry) => entry.direction === 'credit')
          .reduce((sum, entry) => sum + entry.amountCents, 0),
    }),
    { debits: 0, credits: 0 },
  );
}

describe('Wave A: finished-good sale and raw kg producer loop', () => {
  test('collect -> process -> direct sale moves cash and conserves inventory', async () => {
    const session = await stagedSession('wave-a-value-added');
    const built = await invokeTool(session, 'build_processing_line', {
      kind: 'cheese',
    });
    expect(built.code).toBe('OK');
    const lineId = (built.data as { id: string }).id;

    const collected = await invokeTool(session, 'manage_livestock', {
      action: 'collect',
      herdId: 'H-D01',
      product: 'milk',
      unit: 'kg',
    });
    expect(collected.code).toBe('OK');
    const rawLot = collected.data as {
      lotId: string;
      productId: string;
      unit: string;
      quantity: number;
    };
    expect(rawLot.productId).toBe('milk');
    expect(rawLot.unit).toBe('kg');
    expect(rawLot.quantity).toBeGreaterThan(0);
    expect(rawLot.quantity).toBe(Math.round(220 / LB_PER_KG));
    expect(rawLot.quantity).toBeLessThanOrEqual(120);
    const storedRaw = session.run.state.inventory.find(
      (lot) => lot.id === rawLot.lotId,
    );
    expect(storedRaw?.unit).toBe('kg');
    expect(storedRaw?.productId).toBe('milk');

    const cashBeforeProcessing = session.run.state.finance.cashCents;
    const processed = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: rawLot.lotId,
    });
    expect(processed.code).toBe('OK');
    const finished = session.run.state.inventory.find(
      (lot) => lot.productId === 'processed_cheese' && lot.quantity > 0,
    );
    expect(finished).toBeDefined();
    if (finished === undefined) throw new TypeError('no finished lot');
    expect(
      session.run.state.inventory.some(
        (lot) => lot.id === rawLot.lotId && lot.quantity > 0,
      ),
    ).toBe(false);
    expect(session.run.state.finance.cashCents).toBeLessThan(
      cashBeforeProcessing,
    );

    const cashBeforeSale = session.run.state.finance.cashCents;
    const sale = await invokeTool(session, 'sell_direct', {
      channel: 'direct_local',
      crop: 'processed_cheese',
      quantity: finished.quantity,
      priceCents: 1_000_000_000,
      priceCentsPerKg: 1_000_000_000,
    });
    expect(sale.code).toBe('OK');
    const saleData = sale.data as {
      revenueCents: number;
      priceCentsPerUnit: number;
      standing: number;
      ignoredArgs: string[];
    };
    const finishedPrice = finishedGoodPriceCentsPerKg('processed_cheese') ?? 0;
    const qualityMultiplier = Math.min(
      1,
      (finished as { readonly netPriceMultiplier?: number })
        .netPriceMultiplier ?? 1,
    );
    const catalog = await loadCatalogBundle();
    const channel = catalog.markets.channels.find(
      (candidate) => candidate.id === 'direct_local',
    );
    if (channel === undefined) {
      throw new TypeError('direct_local channel missing');
    }
    const rawChannelPrice = directSalePriceCents(
      finishedPrice,
      channelPremiumPct(channel.price_premium_pct),
      saleData.standing,
    );
    const gradedChannelPrice = Math.round(rawChannelPrice * qualityMultiplier);
    const expectedPrice = gradedChannelPrice;
    expect(finishedPrice).toBeGreaterThan(0);
    expect(expectedPrice).toBeLessThanOrEqual(
      directSalePriceCents(
        finishedPrice,
        channelPremiumPct(channel.price_premium_pct),
        saleData.standing,
      ),
    );
    expect(saleData.ignoredArgs).toEqual(
      expect.arrayContaining(['priceCents', 'priceCentsPerKg']),
    );
    expect(saleData.priceCentsPerUnit).toBe(expectedPrice);
    expect(saleData.revenueCents).toBe(
      Math.round(expectedPrice * finished.quantity),
    );
    expect(saleData.revenueCents).toBeLessThan(1_000_000_000);

    const after = session.run.state;
    expect(after.finance.cashCents).toBeGreaterThan(cashBeforeSale);
    expect(after.finance.cashCents).toBe(
      accountBalanceCents(after.ledger, 'cash'),
    );
    expect(after.finance.cashCents).toBeGreaterThan(cashBeforeProcessing);
    const soldLot = after.inventory.find((lot) => lot.id === finished.id);
    expect(soldLot === undefined || soldLot.quantity === 0).toBe(true);
    const totals = ledgerTotals(after);
    expect(totals.debits).toBe(totals.credits);
  }, 120_000);

  test('sell_product also honours the engine-controlled finished-good price', async () => {
    const session = await stagedSession('wave-a-sell-product');
    const built = await invokeTool(session, 'build_processing_line', {
      kind: 'cheese',
    });
    expect(built.code).toBe('OK');
    const lineId = (built.data as { id: string }).id;
    const collected = await invokeTool(session, 'manage_livestock', {
      action: 'collect',
      herdId: 'H-D01',
      product: 'milk',
      unit: 'kg',
    });
    expect(collected.code).toBe('OK');
    const rawLotId = (collected.data as { lotId: string }).lotId;
    const processed = await invokeTool(session, 'process_value_added_batch', {
      lineId,
      lotId: rawLotId,
    });
    expect(processed.code).toBe('OK');
    const finished = session.run.state.inventory.find(
      (lot) => lot.productId === 'processed_cheese' && lot.quantity > 0,
    );
    if (finished === undefined) throw new TypeError('no finished lot');

    const cashBefore = session.run.state.finance.cashCents;
    const sale = await invokeTool(session, 'sell_product', {
      product: 'processed_cheese',
      quantity: finished.quantity,
      priceCents: 1_000_000_000,
    });
    expect(sale.code).toBe('OK');
    const saleData = sale.data as {
      revenueCents: number;
      priceCentsPerKg: number;
      lotId: string;
      lotSelection: string;
      ignoredArgs: string[];
    };
    const registerPrice = finishedGoodPriceCentsPerKg('processed_cheese') ?? 0;
    const qualityMultiplier = Math.min(
      1,
      (finished as { readonly netPriceMultiplier?: number })
        .netPriceMultiplier ?? 1,
    );
    const expectedPrice = Math.max(
      1,
      Math.round(registerPrice * qualityMultiplier),
    );
    expect(expectedPrice).toBeGreaterThan(0);
    expect(saleData.ignoredArgs).toContain('priceCents');
    expect(saleData.lotId).toBe(finished.id);
    expect(saleData.lotSelection).toBe('fifo');
    expect(saleData.priceCentsPerKg).toBe(expectedPrice);
    expect(saleData.revenueCents).toBe(
      Math.round(expectedPrice * finished.quantity),
    );
    const after = session.run.state;
    expect(after.finance.cashCents).toBeGreaterThan(cashBefore);
    expect(
      after.inventory.some((lot) => lot.id === finished.id && lot.quantity > 0),
    ).toBe(false);
    expect(
      after.finance.cashCents === accountBalanceCents(after.ledger, 'cash'),
    ).toBe(true);
  }, 120_000);
});
