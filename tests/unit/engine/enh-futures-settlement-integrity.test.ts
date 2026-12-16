/** Futures settlement integrity: marks and forced liquidation keep cash and margin balanced. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../../src/farmbench/engine/ledger.ts';
import { createMarketSystem } from '../../../src/farmbench/engine/market-system.ts';
import {
  createMarketState,
  futuresMarkPriceCents,
  marketPrice,
} from '../../../src/farmbench/engine/markets.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { marketsToolEntries } from '../../../src/farmbench/tools/registry/markets.ts';
import { quotesToolEntries } from '../../../src/farmbench/tools/registry/quotes.ts';
import type { OrderedToolDefinition } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-futures-settlement-integrity]]
const SEED = 'enh-futures-settlement-integrity';

/** Finds one ordered tool entry by name. */
function tool(
  entries: readonly OrderedToolDefinition[],
  name: string,
): OrderedToolDefinition['tool'] {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`${name} tool not registered`);
  return entry.tool;
}

/** Runs one Night of the market system at the state's own clock. */
function night(state: FarmState): FarmState {
  const clock = { ...state.clock, phase: 'night' as const };
  return createMarketSystem().run(
    { ...state, clock },
    { completedClock: clock, seed: SEED },
  ) as FarmState;
}

/** Reprices corn at a chosen spot, keeping the revert target on the same value. */
function withCornSpot(state: FarmState, spotCents: number): FarmState {
  const market = state.market ?? createMarketState();
  return {
    ...state,
    market: {
      ...market,
      pricesCents: { ...market.pricesCents, corn: spotCents },
      basePricesCents: {
        ...(market.basePricesCents ?? market.pricesCents),
        corn: spotCents,
      },
    },
  };
}

/** Asserts the double-entry ledger and the cash/margin balances agree with it. */
function expectBalanced(state: FarmState): void {
  assertLedgerBalanced(state.ledger);
  expect(state.finance.cashCents).toBe(
    accountBalanceCents(state.ledger, 'cash'),
  );
  const postedMargin = (state.market?.positions ?? []).reduce(
    (total, position) => total + position.marginCents,
    0,
  );
  expect(accountBalanceCents(state.ledger, 'margin')).toBe(postedMargin);
}

describe('futures settlement integrity', () => {
  test('mark-to-market plus forced liquidation leaves cash and margin balanced', async () => {
    const run = await createRun({ seed: SEED });
    const opened = tool(marketsToolEntries, 'buy_futures').invoke(
      {
        ...run.state,
        market: createMarketState({ corn: 500 }),
        clock: { ...run.state.clock, yearIndex: 0, day: 30 },
      },
      { crop: 'corn', qty: 100, side: 'long', deliveryDay: 300 },
    );
    expect(opened.code).toBe('OK');
    const position = (opened.state.market?.positions ?? [])[0];
    if (position === undefined) throw new Error('futures position not opened');
    expectBalanced(opened.state);

    // Worst case: spot collapses 90% the night after entry, so the long is
    // far below maintenance and the call clock starts.
    let state = withCornSpot(
      { ...opened.state, clock: { ...opened.state.clock, day: 31 } },
      50,
    );
    state = night(state);
    expectBalanced(state);
    const marginCall = state.market?.positions?.[0];
    if (marginCall === undefined) throw new Error('position vanished early');
    expect(marginCall.marginCallDeadlineDay).toBe(34);
    expect(
      state.notices.filter((notice) => notice.code === 'MARGIN_CALL'),
    ).toHaveLength(1);

    // Walk the cure window; nothing posts until the deadline Night.
    for (const day of [32, 33]) {
      state = night({ ...state, clock: { ...state.clock, day } });
      expectBalanced(state);
      expect(state.market?.positions ?? []).toHaveLength(1);
      expect(
        state.notices.filter((notice) => notice.code === 'MARGIN_LIQUIDATION'),
      ).toHaveLength(0);
    }

    // The mark at the liquidation Night is the same quote the close tool uses.
    const marked = state.market?.positions?.[0];
    if (marked === undefined) throw new Error('position vanished before cure');
    const market = state.market ?? createMarketState();
    const liquidationMark = futuresMarkPriceCents(market, marked, 0, 34);
    const expectedPnl = Math.round(
      (liquidationMark - marked.entryPriceCents) * marked.quantityBu,
    );
    expect(expectedPnl).toBeLessThan(0);
    const expectedUnpaid = Math.max(0, -expectedPnl - marked.marginCents);
    expect(expectedUnpaid).toBeGreaterThan(0);

    state = night({ ...state, clock: { ...state.clock, day: 34 } });
    expectBalanced(state);
    expect(state.market?.positions ?? []).toHaveLength(0);
    expect(accountBalanceCents(state.ledger, 'margin')).toBe(0);
    expect(accountBalanceCents(state.ledger, 'accounts_payable')).toBe(
      expectedUnpaid,
    );
    expect(
      state.ledger.postings.filter((posting) =>
        posting.memo.startsWith(`Futures liquidated: ${position.id}`),
      ),
    ).toHaveLength(1);
    expect(
      state.notices.filter((notice) => notice.code === 'MARGIN_LIQUIDATION'),
    ).toHaveLength(1);

    // Replaying the same Night cannot post or notify a second time.
    const replay = night(state);
    expectBalanced(replay);
    expect(
      replay.ledger.postings.filter((posting) =>
        posting.memo.startsWith(`Futures liquidated: ${position.id}`),
      ),
    ).toHaveLength(1);
    expect(
      replay.notices.filter((notice) => notice.code === 'MARGIN_LIQUIDATION'),
    ).toHaveLength(1);
  });

  test('the futures curve prices the published evening close', async () => {
    const run = await createRun({ seed: SEED });
    const evening: FarmState = {
      ...run.state,
      market: createMarketState({ corn: 500 }),
      clock: { ...run.state.clock, yearIndex: 0, day: 50, phase: 'evening' },
    };
    const closed = createMarketSystem().run(evening, {
      completedClock: evening.clock,
      seed: SEED,
    }) as FarmState;
    expect(closed.market?.lastClose).toEqual({ yearIndex: 0, day: 50 });
    const closeCents = marketPrice(
      closed.market ?? createMarketState(),
      'corn',
    );

    const curve = tool(quotesToolEntries, 'get_futures_curve').invoke(closed, {
      crop: 'corn',
      deliveryDays: [50, 120, 300],
    });
    expect(curve.code).toBe('OK');
    const data = curve.data as {
      spotCents: number;
      quotes: { deliveryDay: number; quoteCents: number }[];
    };
    expect(data.spotCents).toBe(closeCents);
    for (const row of data.quotes) {
      // The curve row is the same mark the Night and close_position settle on.
      expect(row.quoteCents).toBe(
        futuresMarkPriceCents(
          closed.market ?? createMarketState(),
          {
            crop: 'corn',
            entryPriceCents: 0,
            expiryDay: row.deliveryDay,
            expiryYearIndex: 0,
          },
          0,
          50,
        ),
      );
    }
  });
});
