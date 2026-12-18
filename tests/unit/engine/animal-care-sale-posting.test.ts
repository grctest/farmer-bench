/**
 * Wave 8: a livestock cull posts one balanced sale entry with one leg per
 * account, reconciling removed book value against cash proceeds.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  buyLivestock,
  HERD_MIN_CAPACITY_CAPS,
} from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#movement, culls and disposal]]
const catalog = await loadCatalogBundle();
const SEED = 'wave8-animal-care-sale';

type LedgerEntry = FarmState['ledger']['postings'][number]['entries'][number];

function baseState(): FarmState {
  return buildStartingState(catalog);
}

/**
 * Buys a sheep flock and clears the arrival records the sale gate would
 * otherwise hold, so the cull is lawful. `valueCents` is caller-controlled so
 * both the gain and the loss side of the sale posting are reachable.
 */
function withSheep(overrides: Partial<HerdState> = {}): {
  state: FarmState;
  herd: HerdState;
} {
  const bought = buyLivestock(
    baseState(),
    {
      speciesId: 'sheep',
      head: Math.max(10, HERD_MIN_CAPACITY_CAPS['sheep'] ?? 1),
    },
    { catalog },
  );
  expect(bought.code).toBe('OK');
  const herd = bought.state.livestock.find(
    (candidate) => candidate.speciesId === 'sheep',
  );
  if (herd === undefined) throw new Error('missing sheep herd');
  const { purchaseOnFile: _purchase, ...rest } = herd;
  const clean: HerdState = {
    ...rest,
    movements: [],
    avgWeightKg: 80,
    conditionScore: 4,
    ...overrides,
  };
  return {
    state: {
      ...bought.state,
      livestock: bought.state.livestock.map((candidate) =>
        candidate.id === clean.id ? clean : candidate,
      ),
    },
    herd: clean,
  };
}

function cull(state: FarmState, herd: HerdState, headCount: number) {
  const tool = findTool('cull_livestock');
  if (tool === undefined) throw new Error('missing cull_livestock');
  const result = tool.invoke(
    state,
    { action: 'cull', herdId: herd.id, headCount },
    { catalog, seed: SEED },
  );
  expect(result.code).toBe('OK');
  return result;
}

function salePosting(state: FarmState, herdId: string) {
  const posting = state.ledger.postings
    .filter((candidate) => candidate.memo.startsWith(`Cull ${herdId}`))
    .at(-1);
  if (posting === undefined) throw new Error('missing cull sale posting');
  return posting;
}

function netCents(entry: LedgerEntry): number {
  return entry.direction === 'debit' ? entry.amountCents : -entry.amountCents;
}

describe('cull sale posting reconciles book value to proceeds', () => {
  test('a sale above book value posts cash / livestock / gain once each', () => {
    const { state, herd } = withSheep({ valueCents: 10_000 });
    const headCount = 2;
    const result = cull(state, herd, headCount);
    const payoutCents = Number(
      (result.data as Record<string, unknown>)['payoutCents'],
    );
    const bookValueCents = Math.round(
      (herd.valueCents * headCount) / herd.head,
    );
    expect(payoutCents).toBeGreaterThan(bookValueCents);

    const entries = salePosting(result.state, herd.id).entries;
    const accounts = entries.map((entry) => entry.accountId);
    expect(new Set(accounts).size).toBe(accounts.length);

    const debits = entries
      .filter((entry) => entry.direction === 'debit')
      .reduce((total, entry) => total + entry.amountCents, 0);
    const credits = entries
      .filter((entry) => entry.direction === 'credit')
      .reduce((total, entry) => total + entry.amountCents, 0);
    expect(debits).toBe(credits);

    expect(entries.find((entry) => entry.accountId === 'cash')).toEqual({
      accountId: 'cash',
      direction: 'debit',
      amountCents: payoutCents,
    });
    expect(entries.find((entry) => entry.accountId === 'livestock')).toEqual({
      accountId: 'livestock',
      direction: 'credit',
      amountCents: bookValueCents,
    });
    const sales = entries.find(
      (entry) => entry.accountId === 'livestock_sales',
    );
    expect(sales === undefined ? 0 : -netCents(sales)).toBe(
      payoutCents - bookValueCents,
    );
  });

  test('a sale below book value debits the margin instead of the asset twice', () => {
    const { state, herd } = withSheep({ valueCents: 10_000_000 });
    const headCount = 2;
    const result = cull(state, herd, headCount);
    const payoutCents = Number(
      (result.data as Record<string, unknown>)['payoutCents'],
    );
    const bookValueCents = Math.round(
      (herd.valueCents * headCount) / herd.head,
    );
    expect(payoutCents).toBeLessThan(bookValueCents);

    const entries = salePosting(result.state, herd.id).entries;
    const accounts = entries.map((entry) => entry.accountId);
    expect(new Set(accounts).size).toBe(accounts.length);
    expect(entries.reduce((total, entry) => total + netCents(entry), 0)).toBe(
      0,
    );

    expect(entries.find((entry) => entry.accountId === 'cash')).toEqual({
      accountId: 'cash',
      direction: 'debit',
      amountCents: payoutCents,
    });
    expect(entries.find((entry) => entry.accountId === 'livestock')).toEqual({
      accountId: 'livestock',
      direction: 'credit',
      amountCents: bookValueCents,
    });
    const sales = entries.find(
      (entry) => entry.accountId === 'livestock_sales',
    );
    expect(sales).toEqual({
      accountId: 'livestock_sales',
      direction: 'debit',
      amountCents: bookValueCents - payoutCents,
    });
  });

  test('a zero-book-value cull books the whole proceeds as margin', () => {
    const { state, herd } = withSheep({ valueCents: 0 });
    const result = cull(state, herd, 2);
    const payoutCents = Number(
      (result.data as Record<string, unknown>)['payoutCents'],
    );
    const entries = salePosting(result.state, herd.id).entries;
    expect(entries).toEqual([
      { accountId: 'cash', direction: 'debit', amountCents: payoutCents },
      {
        accountId: 'livestock_sales',
        direction: 'credit',
        amountCents: payoutCents,
      },
    ]);
  });
});
