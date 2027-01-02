/** Entity-readiness regression coverage for the futures-position findings. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { covenantInputsFromState } from '../../../src/farmbench/engine/lender.ts';
import {
  createMarketSystem,
  nightlyPositionMarks,
} from '../../../src/farmbench/engine/market-system.ts';
import {
  createMarketState,
  FUTURES_INITIAL_MARGIN_RATE,
} from '../../../src/farmbench/engine/markets.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { boundSalesSlices } from '../../../src/farmbench/engine/observe-views-slices.ts';
import {
  COUNTERPARTY,
  getReputationScore,
} from '../../../src/farmbench/engine/reputation.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { marketsToolEntries } from '../../../src/farmbench/tools/registry/markets.ts';
import { quotesToolEntries } from '../../../src/farmbench/tools/registry/quotes.ts';
import type { OrderedToolDefinition } from '../../../src/farmbench/tools/registry-types.ts';

const SEED = 'futures-position-readiness';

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

describe('FUT-04 INVALID_DEPOSIT is a registered domain rejection', () => {
  test('an over-cash deposit is rejected without a harness fault', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const opened = await invokeTool(session, 'buy_futures', {
      crop: 'corn',
      qty: 100,
      side: 'long',
      deliveryDay: 200,
    });
    expect(opened.code).toBe('OK');
    const positionId = (opened.data as { id: string }).id;
    const stateBefore = session.run.state;
    const result = await invokeTool(session, 'deposit_futures_margin', {
      positionId,
      amountCents: 999_999_999,
    });
    expect(result.code).toBe('INVALID_DEPOSIT');
    expect(result.status).toBe('rejected');
    expect(result.harness).not.toBe(true);
    expect(session.run.state).toBe(stateBefore);
  }, 20_000);
});

describe('FUT-05 get_futures_curve accepts (crop, deliveryDays)', () => {
  test('crop and deliveryDays reach the handler', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const ok = await invokeTool(session, 'get_futures_curve', {
      crop: 'corn',
      deliveryDays: [60, 120],
    });
    expect(ok.code).toBe('OK');
    expect((ok.data as { quotes: unknown[] }).quotes).toHaveLength(2);
    const floral = await invokeTool(session, 'get_futures_curve', {
      crop: 'cut_flowers',
    });
    expect(floral.code).toBe('NON_BUSHEL_LOT');
    const bogus = await invokeTool(session, 'get_futures_curve', {
      crop: 'corn',
      bogusKey: 1,
    });
    expect(bogus.code).toBe('VALIDATION_ERROR');
  });
});

describe('FUT-09 forced liquidation records a broker default', () => {
  test('the futures counterparty score drops after forced liquidation', async () => {
    const before = await openedLong(30);
    const baseScore = getReputationScore(before, COUNTERPARTY.processor);
    let state = night(
      withCornSpot({ ...before, clock: { ...before.clock, day: 31 } }, 50),
    );
    for (const day of [32, 33, 34]) {
      state = night(
        withCornSpot({ ...state, clock: { ...state.clock, day } }, 50),
      );
    }
    expect(state.market?.positions ?? []).toHaveLength(0);
    expect(getReputationScore(state, COUNTERPARTY.processor)).toBeLessThan(
      baseScore,
    );
  });

  test('a voluntary close with a gain does not lower the score', async () => {
    const run = await createRun({ seed: SEED });
    const state = withCornSpot(run.state, 700);
    const opened = tool(marketsToolEntries, 'buy_futures').invoke(state, {
      crop: 'corn',
      qty: 100,
      side: 'long',
      deliveryDay: 200,
    });
    const positionId = opened.state.market?.positions?.[0]?.id ?? '';
    const closed = tool(marketsToolEntries, 'close_position').invoke(
      opened.state,
      { positionId },
    );
    expect(closed.code).toBe('OK');
    expect(getReputationScore(closed.state, COUNTERPARTY.processor)).toBe(
      getReputationScore(run.state, COUNTERPARTY.processor),
    );
  });
});

describe('FUT-10 margin stays in covenant current assets', () => {
  test('posting margin does not shrink working capital', async () => {
    const run = await createRun({ seed: SEED });
    const before = covenantInputsFromState(run.state, 0);
    const opened = tool(marketsToolEntries, 'buy_futures').invoke(
      {
        ...run.state,
        market: createMarketState({ corn: 500 }),
      },
      { crop: 'corn', qty: 100, side: 'long', deliveryDay: 200 },
    );
    expect(opened.code).toBe('OK');
    const margin = accountBalanceCents(opened.state.ledger, 'margin');
    expect(margin).toBeGreaterThan(0);
    const notionalCents = (opened.data as { notionalCents: number })
      .notionalCents;
    expect(margin).toBe(
      Math.max(1, Math.round(notionalCents * FUTURES_INITIAL_MARGIN_RATE)),
    );
    const feeCents = (opened.data as { feeCents: number }).feeCents;
    const after = covenantInputsFromState(opened.state, 0);
    // Margin is reclassified from cash to margin, not spent. The exchange fee
    // is the only real reduction in working capital.
    expect(after.currentAssetsCents).toBe(before.currentAssetsCents - feeCents);
    expect(after.workingCapitalCents).toBe(
      before.workingCapitalCents - feeCents,
    );
  });

  test('an uncovered liquidation shortfall still reduces working capital', async () => {
    const run = await createRun({ seed: SEED });
    const before = covenantInputsFromState(run.state, 0);
    const ledger = postLedgerEntry(
      run.state.ledger,
      run.state.clock,
      'payable',
      [
        { accountId: 'marketing', direction: 'debit', amountCents: 5_000 },
        {
          accountId: 'accounts_payable',
          direction: 'credit',
          amountCents: 5_000,
        },
      ],
    );
    const after = covenantInputsFromState(
      {
        ...run.state,
        ledger,
        finance: {
          ...run.state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
      },
      0,
    );
    expect(after.workingCapitalCents).toBeLessThan(before.workingCapitalCents);
  });
});

describe('FUT-14 observation row names the live action', () => {
  test('a margin-call row points at deposit_futures_margin', async () => {
    const opened = await openedLong(30);
    const called: FarmState = {
      ...opened,
      market: {
        ...(opened.market ?? createMarketState()),
        positions: (opened.market?.positions ?? []).map((position) => ({
          ...position,
          marginCents: 1,
          marginCallDeadlineDay: 34,
          marginCallYearIndex: 0,
        })),
      },
    };
    const observation = buildObservation(called);
    expect(observation.sales?.marketPositions?.futures[0]?.enablingTool).toBe(
      'deposit_futures_margin',
    );
  });
});

describe('FUT-17 buy_futures accepts the advertised crop_id alias', () => {
  test('crop_id opens at the engine quote', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const result = await invokeTool(session, 'buy_futures', {
      crop_id: 'corn',
      qty: 100,
      side: 'short',
      deliveryDay: 120,
    });
    expect(result.code).toBe('OK');
  });
});

describe('FUT-18 fractional bushels are rejected', () => {
  test('qty 100.5 is rejected without posting', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const result = await invokeTool(session, 'buy_futures', {
      crop: 'corn',
      qty: 100.5,
      side: 'long',
      deliveryDay: 120,
    });
    expect(result.code).toBe('INVALID_HEDGE');
    expect(session.run.state.ledger).toBe(run.state.ledger);
  });

  test('qty 100 still opens', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const result = await invokeTool(session, 'buy_futures', {
      crop: 'corn',
      qty: 100,
      side: 'long',
      deliveryDay: 120,
    });
    expect(result.code).toBe('OK');
    expect(
      accountBalanceCents(session.run.state.ledger, 'margin'),
    ).toBeGreaterThan(0);
    assertLedgerBalanced(session.run.state.ledger);
  });
});

describe('FUT-13 get_futures_positions enabling tool', () => {
  test('empty book points at buy_futures, healthy at close_position', async () => {
    const run = await createRun({ seed: SEED });
    const empty = tool(quotesToolEntries, 'get_futures_positions').invoke(
      run.state,
      {},
    );
    expect((empty.data as { enablingTool: string }).enablingTool).toBe(
      'buy_futures',
    );
    const opened = await openedLong(30);
    const openResult = tool(quotesToolEntries, 'get_futures_positions').invoke(
      opened,
      {},
    );
    expect((openResult.data as { enablingTool: string }).enablingTool).toBe(
      'close_position',
    );
  });
});

describe('FUT-08 margin positions survive the sales-slice budget', () => {
  test('boundSalesSlices keeps marketPositions even when over budget', () => {
    const draft = {
      saleableLots: Array.from({ length: 200 }, (_, index) => ({
        id: `LOT-${index}`,
        crop: 'corn',
        quantity: 100,
        unit: 'bu',
        valueCents: 1_000,
        quote: { priceCents: 10 },
      })),
      marketPositions: {
        futuresTotal: 1,
        optionsTotal: 0,
        futures: [
          {
            id: 'FUT-1',
            cropId: 'corn',
            side: 'long',
            quantityBu: 100,
            entryPriceCents: 500,
            markCents: 400,
            unrealizedCents: -10_000,
            marginCents: 1_000,
            marginAssetCents: 1_000,
            maintenanceFloorCents: 2_400,
            equityCents: -9_000,
            marginCoveragePct: 0,
            marginCallAmountCents: 11_400,
            marginCallRisk: true,
            enablingTool: 'deposit_futures_margin',
            rollEnablingTool: 'roll_futures',
          },
        ],
        options: [],
      },
      marketing: undefined,
    };
    const bounded = boundSalesSlices(draft as never);
    expect(bounded).toBeDefined();
    expect(bounded?.marketPositions?.futures[0]?.marginCallRisk).toBe(true);
  });
});

describe('FUT-12 declared price arguments are echoed as ignored', () => {
  test('buy_futures echoes an ignored price argument', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const result = await invokeTool(session, 'buy_futures', {
      crop: 'corn',
      qty: 100,
      side: 'long',
      deliveryDay: 120,
      price: 1,
    });
    expect(result.code).toBe('OK');
    expect((result.data as { ignoredArgs: string[] }).ignoredArgs).toContain(
      'price',
    );
  });
});

describe('FUT-20 nightlyPositionMarks feeds get_futures_positions', () => {
  test('the positions read agrees with the nightly mark report', async () => {
    const opened = await openedLong(30);
    const nightly = nightlyPositionMarks(opened, opened.clock);
    const positions = tool(quotesToolEntries, 'get_futures_positions').invoke(
      opened,
      {},
    );
    const row = (
      positions.data as {
        positions: {
          id: string;
          unrealizedPnlCents: number;
          maintenanceFloorCents: number;
        }[];
      }
    ).positions[0];
    expect(row?.id).toBe(nightly[0]?.positionId);
    expect(row?.unrealizedPnlCents).toBe(nightly[0]?.pnlCents);
    expect(row?.maintenanceFloorCents).toBe(nightly[0]?.marginFloorCents);
  });
});

describe('FUT-21 deposit_futures_margin is idempotent by depositId', () => {
  test('a repeated depositId posts one transfer and one margin increase', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const opened = await invokeTool(session, 'buy_futures', {
      crop: 'corn',
      qty: 100,
      side: 'long',
      deliveryDay: 200,
    });
    expect(opened.code).toBe('OK');
    const positionId = (opened.data as { id: string }).id;
    const marginBefore = accountBalanceCents(
      session.run.state.ledger,
      'margin',
    );
    const cashBefore = session.run.state.finance.cashCents;
    const positionBefore = session.run.state.market?.positions?.find(
      (candidate) => candidate.id === positionId,
    );
    const first = await invokeTool(session, 'deposit_futures_margin', {
      positionId,
      amountCents: 1_000,
      depositId: 'cure-1',
    });
    expect(first.code).toBe('OK');
    const second = await invokeTool(session, 'deposit_futures_margin', {
      positionId,
      amountCents: 1_000,
      depositId: 'cure-1',
    });
    expect(second.code).toBe('OK');
    expect((second.data as { replayed?: boolean }).replayed).toBe(true);
    expect(accountBalanceCents(session.run.state.ledger, 'margin')).toBe(
      marginBefore + 1_000,
    );
    expect(session.run.state.finance.cashCents).toBe(cashBefore - 1_000);
    const position = session.run.state.market?.positions?.find(
      (candidate) => candidate.id === positionId,
    );
    expect(position?.marginCents).toBe(
      (positionBefore?.marginCents ?? 0) + 1_000,
    );
    assertLedgerBalanced(session.run.state.ledger);
  }, 20_000);

  test('distinct deposit ids post two separate transfers', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const opened = await invokeTool(session, 'buy_futures', {
      crop: 'corn',
      qty: 100,
      side: 'long',
      deliveryDay: 200,
    });
    expect(opened.code).toBe('OK');
    const positionId = (opened.data as { id: string }).id;
    const marginBefore = accountBalanceCents(
      session.run.state.ledger,
      'margin',
    );
    for (const depositId of ['cure-a', 'cure-b']) {
      const result = await invokeTool(session, 'deposit_futures_margin', {
        positionId,
        amountCents: 1_000,
        depositId,
      });
      expect(result.code).toBe('OK');
    }
    expect(accountBalanceCents(session.run.state.ledger, 'margin')).toBe(
      marginBefore + 2_000,
    );
  }, 20_000);
});

describe('FUT-22 observation unrealized P&L follows the live mark', () => {
  test('a stale persisted P&L does not outrank the live quote', async () => {
    const opened = await openedLong(30);
    const market = opened.market ?? createMarketState();
    const stale: FarmState = {
      ...opened,
      market: {
        ...market,
        pricesCents: { ...market.pricesCents, corn: 600 },
        basePricesCents: {
          ...(market.basePricesCents ?? market.pricesCents),
          corn: 600,
        },
        positions: (market.positions ?? []).map((position) => ({
          ...position,
          unrealizedCents: -999_999,
        })),
      },
    };
    const observation = buildObservation(stale);
    const row = observation.sales?.marketPositions?.futures[0];
    expect(row).toBeDefined();
    if (row === undefined) return;
    const expected = (row.markCents - row.entryPriceCents) * row.quantityBu;
    expect(row.unrealizedCents).toBe(expected);
    expect(row.equityCents).toBe(row.marginCents + expected);
  }, 20_000);
});

describe('FUT-23 deposit_futures_margin cures a live call', () => {
  test('a covering deposit clears the deadline and raises margin', async () => {
    const opened = await openedLong(30);
    let state = night(
      withCornSpot({ ...opened, clock: { ...opened.clock, day: 31 } }, 50),
    );
    const called = state.market?.positions?.[0];
    expect(called?.marginCallDeadlineDay).toBe(34);
    const marginBefore = called?.marginCents ?? 0;
    const deposited = tool(marketsToolEntries, 'deposit_futures_margin').invoke(
      state,
      { positionId: called?.id, amountCents: 60_000, depositId: 'cure-full' },
    );
    expect(deposited.code).toBe('OK');
    state = deposited.state;
    const cured = state.market?.positions?.[0];
    expect(cured?.marginCallDeadlineDay).toBeUndefined();
    expect(cured?.marginCallYearIndex).toBeUndefined();
    expect(cured?.marginCents).toBe(marginBefore + 60_000);
    assertLedgerBalanced(state.ledger);
  }, 20_000);

  test('a token deposit leaves the deadline in place', async () => {
    const opened = await openedLong(30);
    let state = night(
      withCornSpot({ ...opened, clock: { ...opened.clock, day: 31 } }, 50),
    );
    const called = state.market?.positions?.[0];
    expect(called?.marginCallDeadlineDay).toBe(34);
    const deposited = tool(marketsToolEntries, 'deposit_futures_margin').invoke(
      state,
      { positionId: called?.id, amountCents: 1 },
    );
    expect(deposited.code).toBe('OK');
    state = deposited.state;
    expect(state.market?.positions?.[0]?.marginCallDeadlineDay).toBe(34);
    expect(state.market?.positions?.[0]?.marginCents).toBe(
      (called?.marginCents ?? 0) + 1,
    );
  }, 20_000);
});
