/**
 * Implementation-verification probe for the futures-margin-liquidation report.
 *
 * The audit probe (`probe-futures-margin.seed1.ts`) advances days through the
 * public dispatcher (`advance_one_day` -> full scheduler tick). In this
 * workspace that path currently fails on an unrelated supply-shock invariant
 * (`SHOCK_CATEGORIES` is missing the catalog's `seed` category), so this probe
 * keeps all agent actions on the public tool surface and runs only the market
 * system Night pass directly for the day transitions. It exercises every
 * finding that can be reached without the full scheduler.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/futures-margin-liquidation-farmer/probes/probe-futures-margin.impl.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
  postLedgerEntry,
} from '../../../../src/farmbench/engine/ledger.ts';
import {
  createMarketSystem,
  nightlyPositionMarks,
} from '../../../../src/farmbench/engine/market-system.ts';
import { createMarketState } from '../../../../src/farmbench/engine/markets.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { marketsToolEntries } from '../../../../src/farmbench/tools/registry/markets.ts';

const SEED = '1';
const run = await createRun({ seed: SEED });
const session = createSession(run);
const state = (): FarmState => session.run.state;
const log = (label: string, payload: unknown): void => {
  console.log(`${label} ${JSON.stringify(payload)}`);
};

function night(input: FarmState): FarmState {
  const clock = { ...input.clock, phase: 'night' as const };
  return createMarketSystem().run(
    { ...input, clock },
    { completedClock: clock, seed: SEED },
  ) as FarmState;
}

function withCornSpot(input: FarmState, spotCents: number): FarmState {
  const market = input.market ?? createMarketState();
  return {
    ...input,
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

// F-07: empty book points at buy_futures.
log(
  'POSITIONS_BEFORE_OPEN',
  (await invokeTool(session, 'get_futures_positions', {})).data,
);

// F-04: curve accepts crop aliases and deliveryDays.
for (const [label, args] of [
  ['FUTURES_CURVE_CROP', { crop: 'corn' }],
  ['FUTURES_CURVE_CROP_ID', { crop_id: 'corn' }],
  ['FUTURES_CURVE_DAYS', { crop_id: 'corn', deliveryDays: [60, 120] }],
] as const) {
  const result = await invokeTool(session, 'get_futures_curve', args);
  log(label, {
    code: result.code,
    quoteCount: ((result.data as { quotes?: unknown[] }).quotes ?? []).length,
  });
}

// F-06 / F-09: forged prices echoed, and a missing deliveryDay defaults ahead.
const opened = await invokeTool(session, 'buy_futures', {
  crop: 'corn',
  qty: 8_000,
  side: 'long',
  priceCentsPerBu: 1,
  entryPriceCents: 1,
});
log('BUY_FUTURES_DEFAULT_DELIVERY', {
  code: opened.code,
  expiryDay: (opened.data as { expiryDay: number }).expiryDay,
  clockDay: state().clock.day,
  ignoredArgs: (opened.data as { ignoredArgs?: string[] }).ignoredArgs,
  entryPriceCents: (opened.data as { entryPriceCents: number }).entryPriceCents,
});

// F-03: the observation carries the open position under the 12k sales budget.
const obs = await invokeTool(session, 'get_observation', {});
const sales = (obs.data as Record<string, unknown>)['sales'] as Record<
  string,
  unknown
>;
log('OBSERVATION_MARKET_POSITIONS', {
  code: obs.code,
  futures: (
    (sales['marketPositions'] as { futures?: unknown[] })?.futures ?? []
  ).length,
});

// F-08: the published nightly mark helper has a live caller.
const marks = nightlyPositionMarks(state(), state().clock);
log('NIGHTLY_POSITION_MARKS', {
  rows: marks.length,
  positionId: marks[0]?.positionId ?? null,
});

// F-01: a call that recovers clears the deadline and does not liquidate on a
// later dip.
let next: FarmState = night(
  withCornSpot({ ...state(), clock: { ...state().clock, day: 31 } }, 500),
);
// make a dip first
next = night(withCornSpot({ ...next, clock: { ...next.clock, day: 32 } }, 50));
const called = next.market?.positions?.[0];
next = night(withCornSpot({ ...next, clock: { ...next.clock, day: 33 } }, 500));
const recovered = next.market?.positions?.[0];
next = night(withCornSpot({ ...next, clock: { ...next.clock, day: 40 } }, 50));
const rebreached = next.market?.positions?.[0];
log('STALE_DEADLINE_AFTER_RECOVERY', {
  calledDeadline: called?.marginCallDeadlineDay ?? null,
  recoveredDeadline: recovered?.marginCallDeadlineDay ?? null,
  rebreachedDeadline: rebreached?.marginCallDeadlineDay ?? null,
  liquidations: next.notices.filter((n) => n.code === 'MARGIN_LIQUIDATION')
    .length,
});

// F-02 + F-05: day-365 call survives to year-1 day 3 and carries a close-side
// liquidation fee.
const ybSession = createSession(await createRun({ seed: SEED }));
const ybBase: FarmState = {
  ...ybSession.run.state,
  clock: { ...ybSession.run.state.clock, yearIndex: 0, day: 365 },
};
const yearEndOpen = marketsToolEntries
  .find((entry) => entry.tool.name === 'buy_futures')
  ?.tool.invoke(withCornSpot(ybBase, 500), {
    crop: 'corn',
    qty: 100,
    side: 'long',
    deliveryDay: 300,
  });
if (yearEndOpen?.code !== 'OK') {
  throw new Error(`year-end open failed: ${yearEndOpen?.code}`);
}
let y = night(withCornSpot(yearEndOpen.state, 50));
const yCall = y.market?.positions?.[0];
y = night(
  withCornSpot({ ...y, clock: { ...y.clock, yearIndex: 1, day: 1 } }, 50),
);
const day1Count = (y.market?.positions ?? []).length;
y = night(
  withCornSpot({ ...y, clock: { ...y.clock, yearIndex: 1, day: 3 } }, 50),
);
const positionId = yCall?.id ?? '';
log('YEAR_BOUNDARY_AND_FEE', {
  callDeadline: yCall?.marginCallDeadlineDay ?? null,
  callYear: yCall?.marginCallYearIndex ?? null,
  survivedDay1: day1Count,
  remainingAfterDay3: (y.market?.positions ?? []).length,
  liquidationFeeOnceKey: y.ledger.postings.some(
    (p) => p.onceKey === `futures-exchange-fee:${positionId}:liquidate`,
  ),
});

// F-10: accounts payable is on the payable wall with a settlement tool.
const payableSession = createSession(await createRun({ seed: SEED }));
const payableState = payableSession.run.state;
const payableLedger = postLedgerEntry(
  payableState.ledger,
  payableState.clock,
  'Probe payable',
  [
    { accountId: 'marketing', direction: 'debit', amountCents: 5_000 },
    { accountId: 'accounts_payable', direction: 'credit', amountCents: 5_000 },
  ],
);
payableSession.run = {
  ...payableSession.run,
  state: {
    ...payableState,
    ledger: payableLedger,
    finance: {
      ...payableState.finance,
      cashCents: accountBalanceCents(payableLedger, 'cash'),
    },
  },
};
const obligations = await invokeTool(
  payableSession,
  'get_upcoming_obligations',
  {},
);
const paid = await invokeTool(payableSession, 'pay_accounts_payable', {});
log('ACCOUNTS_PAYABLE_SETTLEMENT', {
  obligationCode: obligations.code,
  payableRow:
    (
      (
        obligations.data as {
          payables?: { kind: string; enablingTool?: string }[];
        }
      ).payables ?? []
    ).find((row) => row.kind === 'accounts_payable') ?? null,
  payCode: paid.code,
  paidCents: (paid.data as { paidCents?: number }).paidCents,
  remainingAfter: accountBalanceCents(
    payableSession.run.state.ledger,
    'accounts_payable',
  ),
  balanced: (() => {
    try {
      assertLedgerBalanced(payableSession.run.state.ledger);
      return true;
    } catch {
      return false;
    }
  })(),
});

log('PROBE_COMPLETE', { seed: SEED });
