/** Regression coverage for futures-margin-liquidation sales-readiness findings. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { createMarketSystem } from '../../../src/farmbench/engine/market-system.ts';
import {
  createMarketState,
  FUTURES_MAINTENANCE_MARGIN_RATE,
} from '../../../src/farmbench/engine/markets.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { financeToolEntries } from '../../../src/farmbench/tools/registry/finance.ts';
import { marketsToolEntries } from '../../../src/farmbench/tools/registry/markets.ts';
import { quotesToolEntries } from '../../../src/farmbench/tools/registry/quotes.ts';
import type { OrderedToolDefinition } from '../../../src/farmbench/tools/registry-types.ts';

const SEED = 'sales-readiness-futures-margin';

function tool(
  entries: readonly OrderedToolDefinition[],
  name: string,
): OrderedToolDefinition['tool'] {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`${name} tool not registered`);
  return entry.tool;
}

function night(state: FarmState): FarmState {
  const clock = { ...state.clock, phase: 'night' as const };
  return createMarketSystem().run(
    { ...state, clock },
    { completedClock: clock, seed: SEED },
  ) as FarmState;
}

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

async function openedLong(day: number, deliveryDay = 300): Promise<FarmState> {
  const run = await createRun({ seed: SEED });
  const base: FarmState = {
    ...run.state,
    market: createMarketState({ corn: 500 }),
    clock: { ...run.state.clock, yearIndex: 0, day },
  };
  const opened = tool(marketsToolEntries, 'buy_futures').invoke(base, {
    crop: 'corn',
    qty: 100,
    side: 'long',
    deliveryDay,
  });
  if (opened.code !== 'OK') throw new Error(`open failed: ${opened.code}`);
  return opened.state;
}

describe('F-01 stale margin-call deadline', () => {
  test('a recovered position clears its deadline and a new dip starts a fresh call', async () => {
    const opened = await openedLong(30);
    let state = night(
      withCornSpot({ ...opened, clock: { ...opened.clock, day: 31 } }, 50),
    );
    expect(state.market?.positions?.[0]?.marginCallDeadlineDay).toBe(34);

    // Recover above maintenance: the call must clear.
    state = night(
      withCornSpot({ ...state, clock: { ...state.clock, day: 32 } }, 500),
    );
    expect(state.market?.positions?.[0]?.marginCallDeadlineDay).toBeUndefined();
    expect(state.market?.positions?.[0]?.marginCallYearIndex).toBeUndefined();

    // A later dip must open a fresh call rather than liquidate immediately.
    state = night(
      withCornSpot({ ...state, clock: { ...state.clock, day: 40 } }, 50),
    );
    expect(state.market?.positions?.[0]?.marginCallDeadlineDay).toBe(43);
    expect(
      state.notices.filter((notice) => notice.code === 'MARGIN_LIQUIDATION'),
    ).toHaveLength(0);
  });
});

describe('F-02 year-boundary cure window', () => {
  test('a day-365 call survives to year-1 day 3 instead of liquidating day 1', async () => {
    const opened = await openedLong(365, 300);
    let state = night(withCornSpot(opened, 50));
    const call = state.market?.positions?.[0];
    expect(call?.marginCallDeadlineDay).toBe(368);
    expect(call?.marginCallYearIndex).toBe(0);

    state = night(
      withCornSpot(
        { ...state, clock: { ...state.clock, yearIndex: 1, day: 1 } },
        50,
      ),
    );
    expect(state.market?.positions ?? []).toHaveLength(1);
    expect(
      state.notices.filter((notice) => notice.code === 'MARGIN_LIQUIDATION'),
    ).toHaveLength(0);

    state = night(
      withCornSpot(
        { ...state, clock: { ...state.clock, yearIndex: 1, day: 3 } },
        50,
      ),
    );
    expect(state.market?.positions ?? []).toHaveLength(0);
    expect(
      state.notices.filter((notice) => notice.code === 'MARGIN_LIQUIDATION'),
    ).toHaveLength(1);
  });
});

describe('F-05 forced-liquidation and expiry exchange fees', () => {
  test('liquidation charges one close-side fee with a stable once key', async () => {
    const opened = await openedLong(30);
    let state = night(
      withCornSpot({ ...opened, clock: { ...opened.clock, day: 31 } }, 50),
    );
    const positionId = state.market?.positions?.[0]?.id ?? '';
    for (const day of [32, 33, 34]) {
      state = night(
        withCornSpot({ ...state, clock: { ...state.clock, day } }, 50),
      );
    }
    const feePosting = state.ledger.postings.find(
      (posting) =>
        posting.onceKey === `futures-exchange-fee:${positionId}:liquidate`,
    );
    expect(feePosting).toBeDefined();
    expect(
      state.ledger.postings.filter(
        (posting) =>
          posting.onceKey === `futures-exchange-fee:${positionId}:liquidate`,
      ),
    ).toHaveLength(1);
    assertLedgerBalanced(state.ledger);
  });

  test('expiry charges one close-side fee with a stable once key', async () => {
    const opened = await openedLong(29, 30);
    const positionId = opened.market?.positions?.[0]?.id ?? '';
    const state = night({ ...opened, clock: { ...opened.clock, day: 30 } });
    const feePosting = state.ledger.postings.find(
      (posting) =>
        posting.onceKey === `futures-exchange-fee:${positionId}:expiry`,
    );
    expect(feePosting).toBeDefined();
    assertLedgerBalanced(state.ledger);
  });
});

describe('F-07 get_futures_positions enabling tool', () => {
  test('points at buy_futures when empty and deposit_futures_margin under a call', () => {
    const baseRun = createRun({ seed: SEED });
    return baseRun.then((run) => {
      const empty = tool(quotesToolEntries, 'get_futures_positions').invoke(
        run.state,
        {},
      );
      expect((empty.data as { enablingTool: string }).enablingTool).toBe(
        'buy_futures',
      );
    });
  });

  test('switches to deposit_futures_margin when a position carries a call', async () => {
    const opened = await openedLong(30);
    const called: FarmState = {
      ...opened,
      market: {
        ...(opened.market ?? createMarketState()),
        positions: (opened.market?.positions ?? []).map((position) => ({
          ...position,
          marginCallDeadlineDay: 34,
          marginCallYearIndex: 0,
        })),
      },
    };
    const result = tool(quotesToolEntries, 'get_futures_positions').invoke(
      called,
      {},
    );
    expect((result.data as { enablingTool: string }).enablingTool).toBe(
      'deposit_futures_margin',
    );
  });
});

describe('F-09 buy_futures default delivery day', () => {
  test('omitting deliveryDay does not default to today', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const result = await invokeTool(session, 'buy_futures', {
      crop: 'corn',
      qty: 100,
      side: 'long',
    });
    expect(result.code).toBe('OK');
    const expiryDay = (result.data as { expiryDay: number }).expiryDay;
    expect(expiryDay).not.toBe(session.run.state.clock.day);
    expect(expiryDay).toBe(((session.run.state.clock.day + 90 - 1) % 365) + 1);
  });
});

describe('F-10 accounts payable settlement', () => {
  test('the payables wall lists accounts payable and the tool clears it', async () => {
    const run = await createRun({ seed: SEED });
    const ledger = postLedgerEntry(
      run.state.ledger,
      run.state.clock,
      'Test payable',
      [
        { accountId: 'marketing', direction: 'debit', amountCents: 5_000 },
        {
          accountId: 'accounts_payable',
          direction: 'credit',
          amountCents: 5_000,
        },
      ],
    );
    const state: FarmState = {
      ...run.state,
      ledger,
      finance: {
        ...run.state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    };
    const obligations = tool(
      financeToolEntries,
      'get_upcoming_obligations',
    ).invoke(state, {});
    const payables = (
      obligations.data as {
        payables: { kind: string; enablingTool?: string }[];
      }
    ).payables;
    expect(
      payables.some(
        (row) =>
          row.kind === 'accounts_payable' &&
          row.enablingTool === 'pay_accounts_payable',
      ),
    ).toBe(true);
    const items = (
      obligations.data as { items: { kind: string; enablingTool?: string }[] }
    ).items;
    expect(
      items.some(
        (row) =>
          row.kind === 'accounts_payable' &&
          row.enablingTool === 'pay_accounts_payable',
      ),
    ).toBe(true);

    const paid = tool(financeToolEntries, 'pay_accounts_payable').invoke(
      state,
      {},
    );
    expect(paid.code).toBe('OK');
    expect((paid.data as { paidCents: number }).paidCents).toBe(5_000);
    expect(accountBalanceCents(paid.state.ledger, 'accounts_payable')).toBe(0);
    assertLedgerBalanced(paid.state.ledger);
  });
});

describe('F-11 maintenance docstring/constant alignment', () => {
  test('the published maintenance rate stays 6%', () => {
    expect(FUTURES_MAINTENANCE_MARGIN_RATE).toBe(0.06);
    const description = tool(marketsToolEntries, 'buy_futures').description;
    expect(description).toContain('6% maintenance');
  });
});
