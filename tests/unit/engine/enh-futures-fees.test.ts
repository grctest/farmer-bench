/** Exchange fees: every futures/option trade pays the published fee once per side. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import {
  createMarketState,
  EXCHANGE_FEE_BPS,
  exchangeFeeCents,
  postExchangeFee,
} from '../../../src/farmbench/engine/markets.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { advancedSystemsToolEntries } from '../../../src/farmbench/tools/registry/advanced-systems.ts';
import { marketsToolEntries } from '../../../src/farmbench/tools/registry/markets.ts';
import type { OrderedToolDefinition } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-futures-fees]]
const SEED = 'enh-futures-fees';

/** Finds one ordered tool entry by name. */
function tool(
  entries: readonly OrderedToolDefinition[],
  name: string,
): OrderedToolDefinition['tool'] {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`${name} tool not registered`);
  return entry.tool;
}

/** Counts fee postings by memo prefix. */
function feePostings(state: FarmState, prefix: string): number {
  return state.ledger.postings.filter((posting) =>
    posting.memo.startsWith(prefix),
  ).length;
}

describe('exchange fee authority', () => {
  test('a futures round trip pays the published fee once on each side', async () => {
    const run = await createRun({ seed: SEED });
    const state: FarmState = {
      ...run.state,
      market: createMarketState({ corn: 500 }),
      clock: { ...run.state.clock, yearIndex: 0, day: 30 },
    };
    const opened = tool(marketsToolEntries, 'buy_futures').invoke(state, {
      crop: 'corn',
      qty: 100,
      side: 'short',
      deliveryDay: 120,
    });
    expect(opened.code).toBe('OK');
    const position = (opened.state.market?.positions ?? [])[0];
    if (position === undefined) throw new Error('futures not opened');
    const expectedOpenFee = exchangeFeeCents(
      position.entryPriceCents * position.quantityBu,
    );
    expect((opened.data as { feeCents: number }).feeCents).toBe(
      expectedOpenFee,
    );
    expect(feePostings(opened.state, 'Futures exchange fee')).toBe(1);
    assertLedgerBalanced(opened.state.ledger);

    const closed = tool(marketsToolEntries, 'close_position').invoke(
      opened.state,
      { positionId: position.id },
    );
    expect(closed.code).toBe('OK');
    const expectedCloseFee = exchangeFeeCents(
      (closed.data as { exitPriceCents: number }).exitPriceCents *
        position.quantityBu,
    );
    expect((closed.data as { feeCents: number }).feeCents).toBe(
      expectedCloseFee,
    );
    expect(feePostings(closed.state, 'Futures exchange fee')).toBe(2);
    expect(closed.state.finance.cashCents).toBe(
      state.finance.cashCents - expectedOpenFee - expectedCloseFee,
    );
    expect(closed.state.finance.cashCents).toBeLessThan(
      state.finance.cashCents,
    );
    assertLedgerBalanced(closed.state.ledger);
  });

  test('a replayed fee key posts nothing the second time', async () => {
    const run = await createRun({ seed: SEED });
    const first = postExchangeFee(
      run.state.ledger,
      run.state.clock,
      'Futures exchange fee: replay',
      'futures-exchange-fee:replay:open',
      50_000,
    );
    expect(first.feeCents).toBeGreaterThan(0);
    const second = postExchangeFee(
      first.ledger,
      run.state.clock,
      'Futures exchange fee: replay',
      'futures-exchange-fee:replay:open',
      50_000,
    );
    expect(second.feeCents).toBe(0);
    expect(second.ledger).toBe(first.ledger);
    assertLedgerBalanced(first.ledger);
  });

  test('an option open and settle pay the published fee once each', async () => {
    const run = await createRun({ seed: SEED });
    const context = { catalog: run.catalog, seed: run.seed };
    const opened = tool(advancedSystemsToolEntries, 'open_option').invoke(
      run.state,
      {
        contractId: 'opt-corn-call-dec',
        side: 'long',
        quantity: 1_000,
        strikeCentsPerUnit: 500,
      },
      context,
    );
    expect(opened.code).toBe('OK');
    const position = opened.state.options?.positions?.[0];
    if (position === undefined) throw new Error('option not opened');
    expect((opened.data as { feeCents: number }).feeCents).toBeGreaterThan(0);
    expect(feePostings(opened.state, 'Option exchange fee')).toBe(1);

    const settled = tool(advancedSystemsToolEntries, 'settle_option').invoke(
      opened.state,
      { positionId: position.id },
      context,
    );
    expect(settled.code).toBe('OK');
    expect((settled.data as { feeCents: number }).feeCents).toBeGreaterThan(0);
    expect(feePostings(settled.state, 'Option exchange fee')).toBe(2);
    assertLedgerBalanced(settled.state.ledger);
  });

  test('the fee is a published per-side rate, not a caller price', () => {
    expect(EXCHANGE_FEE_BPS).toBeGreaterThan(0);
    expect(exchangeFeeCents(0)).toBe(0);
    expect(exchangeFeeCents(-100)).toBe(0);
    expect(exchangeFeeCents(1)).toBe(1);
    expect(exchangeFeeCents(2_500_000)).toBe(
      Math.round((2_500_000 * EXCHANGE_FEE_BPS) / 10_000),
    );
  });
});
