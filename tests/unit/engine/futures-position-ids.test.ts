/**
 * CH-05: futures position ids are monotonic across settlement, and the state
 * invariant rejects a duplicate id before a fee once-key can be shared.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import {
  nextFuturesPositionId,
  openPositionMarkToMarketCents,
} from '../../../src/farmbench/engine/market-system.ts';
import { createMarketState } from '../../../src/farmbench/engine/markets.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#futures position ids]]
const catalog = await loadCatalogBundle();

const position = {
  id: 'FUT-0-1-001',
  crop: 'corn',
  expiryDay: 60,
  expiryYearIndex: 0,
  quantityBu: 1_000,
  side: 'short' as const,
  entryPriceCents: 500,
  marginCents: 4_000,
};

describe('CH-05 futures position ids', () => {
  test('a settled position id is not re-minted from the live count', () => {
    const base = buildStartingState(catalog);
    // The position is gone, but its exchange-fee posting remains.
    const ledger = postLedgerEntry(
      base.ledger,
      base.clock,
      'futures exchange fee',
      [
        { accountId: 'professional_fees', direction: 'debit', amountCents: 1 },
        { accountId: 'cash', direction: 'credit', amountCents: 1 },
      ],
      'futures-exchange-fee:FUT-0-1-001:open',
    );
    const settled: FarmState = {
      ...base,
      ledger,
      market: { ...(base.market ?? createMarketState()), positions: [] },
    };
    expect(nextFuturesPositionId(settled)).toEndWith('-002');
  });

  test('a live position still raises the high-water', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      market: {
        ...(base.market ?? createMarketState()),
        positions: [{ ...position, id: 'FUT-0-1-007' }],
      },
    };
    expect(nextFuturesPositionId(state)).toEndWith('-008');
  });

  test('the invariant rejects a duplicate futures id', () => {
    const base = buildStartingState(catalog);
    const duplicated: FarmState = {
      ...base,
      market: {
        ...(base.market ?? createMarketState()),
        positions: [position, { ...position }],
      },
    };
    expect(() => assertStateInvariants(duplicated)).toThrow(
      /future position/,
    );
  });

  test('open futures value is in NAV and closing removes exactly the mark', () => {
    const base = buildStartingState(catalog);
    const market = base.market ?? createMarketState();
    const opened: FarmState = {
      ...base,
      market: {
        ...market,
        positions: [{ ...position, entryPriceCents: 1, side: 'long' }],
      },
    };
    const mark = openPositionMarkToMarketCents(opened, opened.clock);
    expect(mark).not.toBe(0);
    const baseNav = computeNav(base).total;
    expect(computeNav(opened).total - baseNav).toBe(mark);
    const closed: FarmState = {
      ...opened,
      market: { ...market, positions: [] },
    };
    expect(computeNav(closed).total).toBe(baseNav);
  });
});
