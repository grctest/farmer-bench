/**
 * Wave 9: every livestock sale outlet posts one balanced entry with one leg
 * per account, reconciling removed book value against proceeds.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { sellLivestockProduct } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-engine#Engine unit tests#movement, culls and disposal]]
const catalog = await loadCatalogBundle();
const SEED = 'wave9-sale-outlets';

type LedgerEntry = FarmState['ledger']['postings'][number]['entries'][number];

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function withHerdValue(
  state: FarmState,
  herdId: string,
  valueCents: number,
): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === herdId ? { ...herd, valueCents } : herd,
    ),
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function postingByMemo(state: FarmState, prefix: string) {
  const posting = state.ledger.postings
    .filter((candidate) => candidate.memo.startsWith(prefix))
    .at(-1);
  if (posting === undefined) throw new Error(`missing posting ${prefix}`);
  return posting;
}

/**
 * Asserts the one-leg-per-account invariant and reconciles the posting:
 * proceeds debit, book-value credits, and gain to livestock_sales or
 * shortfall to losses.
 */
function expectSalePosting(
  entries: readonly LedgerEntry[],
  expected: {
    readonly proceedsAccount: 'cash' | 'receivables';
    readonly proceedsCents: number;
    readonly livestockBookValueCents: number;
    readonly inventoryBookValueCents?: number;
  },
): void {
  const accounts = entries.map((entry) => entry.accountId);
  expect(new Set(accounts).size).toBe(accounts.length);
  const debits = entries
    .filter((entry) => entry.direction === 'debit')
    .reduce((total, entry) => total + entry.amountCents, 0);
  const credits = entries
    .filter((entry) => entry.direction === 'credit')
    .reduce((total, entry) => total + entry.amountCents, 0);
  expect(debits).toBe(credits);
  expect(
    entries.find((entry) => entry.accountId === expected.proceedsAccount),
  ).toEqual({
    accountId: expected.proceedsAccount,
    direction: 'debit',
    amountCents: expected.proceedsCents,
  });
  const livestock = entries.find((entry) => entry.accountId === 'livestock');
  if (expected.livestockBookValueCents > 0) {
    expect(livestock).toEqual({
      accountId: 'livestock',
      direction: 'credit',
      amountCents: expected.livestockBookValueCents,
    });
  } else {
    expect(livestock).toBeUndefined();
  }
  const inventory = entries.find((entry) => entry.accountId === 'inventory');
  const inventoryBookValueCents = expected.inventoryBookValueCents ?? 0;
  if (inventoryBookValueCents > 0) {
    expect(inventory).toEqual({
      accountId: 'inventory',
      direction: 'credit',
      amountCents: inventoryBookValueCents,
    });
  } else {
    expect(inventory).toBeUndefined();
  }
  const margin =
    expected.proceedsCents -
    expected.livestockBookValueCents -
    inventoryBookValueCents;
  const sales = entries.find((entry) => entry.accountId === 'livestock_sales');
  const losses = entries.find((entry) => entry.accountId === 'losses');
  if (margin > 0) {
    expect(sales).toEqual({
      accountId: 'livestock_sales',
      direction: 'credit',
      amountCents: margin,
    });
    expect(losses).toBeUndefined();
  } else if (margin < 0) {
    expect(losses).toEqual({
      accountId: 'losses',
      direction: 'debit',
      amountCents: -margin,
    });
    expect(sales).toBeUndefined();
  } else {
    expect(sales).toBeUndefined();
    expect(losses).toBeUndefined();
  }
}

describe('live cull sale posting', () => {
  test('a cull above book value posts cash / livestock / gain once', () => {
    const state = withHerdValue(baseState(), 'H-001', 4_800);
    const result = invoke('manage_livestock', state, {
      action: 'sell',
      herdId: 'H-001',
      head: 2,
      transport: 'careful',
      transportHours: 1,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      netRevenueCents: number;
      herdValueRemovedCents: number;
    };
    expect(data.netRevenueCents).toBeGreaterThan(data.herdValueRemovedCents);
    expectSalePosting(postingByMemo(result.state, 'Sell 2 layer').entries, {
      proceedsAccount: 'cash',
      proceedsCents: data.netRevenueCents,
      livestockBookValueCents: data.herdValueRemovedCents,
    });
  });

  test('a cull below book value debits losses, not the asset twice', () => {
    const state = withHerdValue(baseState(), 'H-001', 60_000_000);
    const result = invoke('manage_livestock', state, {
      action: 'sell',
      herdId: 'H-001',
      head: 2,
      transport: 'careful',
      transportHours: 1,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      netRevenueCents: number;
      herdValueRemovedCents: number;
    };
    expect(data.netRevenueCents).toBeLessThan(data.herdValueRemovedCents);
    expectSalePosting(postingByMemo(result.state, 'Sell 2 layer').entries, {
      proceedsAccount: 'cash',
      proceedsCents: data.netRevenueCents,
      livestockBookValueCents: data.herdValueRemovedCents,
    });
  });
});

describe('live auction sale posting', () => {
  test('an auction sale posts cash / livestock / margin once', () => {
    const result = invoke('manage_livestock', baseState(), {
      action: 'auction',
      herdId: 'H-001',
      headCount: 1,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      netCents: number;
      valueRemovedCents: number;
    };
    expectSalePosting(postingByMemo(result.state, 'Auction layer x1').entries, {
      proceedsAccount: 'cash',
      proceedsCents: data.netCents,
      livestockBookValueCents: data.valueRemovedCents,
    });
  });

  test('an auction below book value debits losses', () => {
    const state = withHerdValue(baseState(), 'H-001', 60_000_000);
    const result = invoke('manage_livestock', state, {
      action: 'auction',
      herdId: 'H-001',
      headCount: 1,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      netCents: number;
      valueRemovedCents: number;
    };
    expect(data.netCents).toBeLessThan(data.valueRemovedCents);
    expectSalePosting(postingByMemo(result.state, 'Auction layer x1').entries, {
      proceedsAccount: 'cash',
      proceedsCents: data.netCents,
      livestockBookValueCents: data.valueRemovedCents,
    });
  });
});

describe('livestock product sale posting', () => {
  function withEggLot(valueCents: number): FarmState {
    const state = baseState();
    return {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'LOT-W9-EGG',
          productId: 'eggs',
          quantity: 240,
          unit: 'egg',
          valueCents,
          origin: { herdId: 'H-001' },
        } as FarmState['inventory'][number],
      ],
    };
  }

  test('a product sale above book value posts proceeds / inventory / gain once', () => {
    const result = sellLivestockProduct(
      withEggLot(2_400),
      { product: 'eggs', qty: 12 },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      revenueCents: number;
      bookValueCents: number;
    };
    expectSalePosting(
      postingByMemo(result.state, 'Sell livestock product eggs').entries,
      {
        proceedsAccount: 'cash',
        proceedsCents: data.revenueCents,
        livestockBookValueCents: 0,
        inventoryBookValueCents: data.bookValueCents,
      },
    );
  });

  test('a product sale below book value debits losses', () => {
    const result = sellLivestockProduct(
      withEggLot(2_400_000),
      { product: 'eggs', qty: 12 },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      revenueCents: number;
      bookValueCents: number;
    };
    expect(data.revenueCents).toBeLessThan(data.bookValueCents);
    expectSalePosting(
      postingByMemo(result.state, 'Sell livestock product eggs').entries,
      {
        proceedsAccount: 'cash',
        proceedsCents: data.revenueCents,
        livestockBookValueCents: 0,
        inventoryBookValueCents: data.bookValueCents,
      },
    );
  });
});

describe('processor delivery posting', () => {
  test('a delivery posts receivables / livestock / margin once', () => {
    const result = invoke('send_to_processing', baseState(), {
      species: 'layer',
      headCount: 2,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      payoutCents: number;
      removedValueCents: number;
    };
    expectSalePosting(
      postingByMemo(result.state, 'Processor delivery: layer x2').entries,
      {
        proceedsAccount: 'receivables',
        proceedsCents: data.payoutCents,
        livestockBookValueCents: data.removedValueCents,
      },
    );
  });

  test('a delivery below book value debits losses', () => {
    const state = withHerdValue(baseState(), 'H-001', 60_000_000);
    const result = invoke('send_to_processing', state, {
      species: 'layer',
      headCount: 2,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      payoutCents: number;
      removedValueCents: number;
    };
    expect(data.payoutCents).toBeLessThan(data.removedValueCents);
    expectSalePosting(
      postingByMemo(result.state, 'Processor delivery: layer x2').entries,
      {
        proceedsAccount: 'receivables',
        proceedsCents: data.payoutCents,
        livestockBookValueCents: data.removedValueCents,
      },
    );
  });
});
