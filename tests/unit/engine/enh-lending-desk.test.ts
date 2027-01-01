/** Lending-desk regressions: nightly marks, deferral persistence and refinance duplicates. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { SimClock } from '../../../src/farmbench/engine/clock.ts';
import {
  COOP_CALL_DEFERRAL_CAP,
  COOP_CALL_DEFERRALS_KEY_PREFIX,
  coopCallDeferrals,
} from '../../../src/farmbench/engine/coop.ts';
import {
  COOP_CAPITAL_CALL_KIND,
  scheduleEngineCoopCapitalCall,
  settleDueCoopCapitalCalls,
} from '../../../src/farmbench/engine/coop-system.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  futuresMarginAssetCents,
  markFuturesToMarket,
  markOptionsToMarket,
  nightlyPositionMarks,
} from '../../../src/farmbench/engine/market-system.ts';
import { createMarketState } from '../../../src/farmbench/engine/markets.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { parsePersistedState } from '../../../src/farmbench/persistence/persisted-json.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-lending-desk]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-lending-desk';
const toolContext = { seed: SEED, catalog };

function nightClock(day: number, yearIndex = 0): SimClock {
  return { day, yearIndex, phase: 'night', ticks: yearIndex * 365 + day };
}

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} tool not registered`);
  return entry;
}

function memberState(): FarmState {
  const joined = tool('join_coop').invoke(
    buildStartingState(catalog),
    { shares: 1 },
    toolContext,
  );
  if (joined.code !== 'OK') throw new Error(`join_coop failed: ${joined.code}`);
  return {
    ...joined.state,
    finance: { ...joined.state.finance, cashCents: 0 },
  };
}

function withDueCall(state: FarmState, dueDay = 44): FarmState {
  const item = state.scheduled.find(
    (candidate) => candidate.kind === COOP_CAPITAL_CALL_KIND,
  );
  if (item === undefined) throw new Error('no scheduled co-op call');
  return {
    ...state,
    scheduled: state.scheduled.map((candidate) =>
      candidate.id === item.id
        ? { ...candidate, dueDay, dueYearIndex: 0 }
        : candidate,
    ),
  };
}

describe('nightly position marks', () => {
  test('the futures mark reconciles P&L and margin to the close posting', async () => {
    const run = await createRun({ seed: SEED });
    const state: FarmState = {
      ...run.state,
      market: createMarketState({ corn: 500 }),
      clock: { ...run.state.clock, yearIndex: 0, day: 60 },
    };
    const opened = tool('buy_futures').invoke(state, {
      crop: 'corn',
      qty: 100,
      side: 'short',
      deliveryDay: 120,
    });
    expect(opened.code).toBe('OK');
    const marked = markFuturesToMarket(opened.state, opened.state.clock);
    const position = marked.market?.positions?.[0];
    if (position === undefined) throw new Error('futures position not marked');
    expect(position.marginFloorCents).toBeTypeOf('number');
    const marks = nightlyPositionMarks(marked, marked.clock);
    expect(marks).toHaveLength(1);
    expect(marks[0]).toEqual({
      positionId: position.id,
      pnlCents: position.unrealizedCents ?? 0,
      marginBalanceCents: position.marginCents,
      marginFloorCents: position.marginFloorCents ?? 0,
    });
    // The position's margin balance is the ledger's margin asset.
    expect(futuresMarginAssetCents(marked)).toBe(
      accountBalanceCents(marked.ledger, 'margin'),
    );

    const cashBeforeClose = marked.finance.cashCents;
    const closed = tool('close_position').invoke(marked, {
      positionId: position.id,
    });
    expect(closed.code).toBe('OK');
    const data = closed.data as {
      pnlCents: number;
      feeCents: number;
      marginReleasedCents: number;
    };
    // The realized close posting is exactly the nightly mark, once.
    expect(data.pnlCents).toBe(marks[0]?.pnlCents ?? 0);
    expect(data.marginReleasedCents).toBe(marks[0]?.marginBalanceCents ?? 0);
    expect(closed.state.finance.cashCents - cashBeforeClose).toBe(
      data.marginReleasedCents + data.pnlCents - data.feeCents,
    );
    expect(futuresMarginAssetCents(closed.state)).toBe(0);
    assertLedgerBalanced(closed.state.ledger);
  });

  test('the option mark reports P&L, margin and the short maintenance floor', async () => {
    const run = await createRun({ seed: SEED });
    const option = {
      id: 'OPT-TEST',
      underlyingCropId: 'corn',
      kind: 'call' as const,
      side: 'short' as const,
      quantity: 1,
      unit: 'bu',
      strikeCentsPerUnit: 500,
      premiumCentsPerUnit: 20,
      openedYearIndex: 0,
      openedDay: 1,
      expiresYearIndex: 0,
      expiresDay: 320,
      status: 'open' as const,
      marginCents: 1_000,
    };
    const state: FarmState = {
      ...run.state,
      market: createMarketState({ corn: 500 }),
      options: { positions: [option] },
    };
    const marked = markOptionsToMarket(state, state.clock);
    const markedPosition = marked.options?.positions?.[0];
    expect(markedPosition?.pnlCents).toBeTypeOf('number');
    expect(markedPosition?.marginFloorCents).toBeGreaterThan(0);
    const marks = nightlyPositionMarks(marked, marked.clock);
    expect(marks).toHaveLength(1);
    expect(marks[0]).toEqual({
      positionId: option.id,
      pnlCents: markedPosition?.pnlCents ?? 0,
      marginBalanceCents: option.marginCents,
      marginFloorCents: markedPosition?.marginFloorCents ?? 0,
    });
  });
});

describe('co-op call deferral', () => {
  test('a deferral survives save/load and cannot be counted twice for one due day', () => {
    const issued = scheduleEngineCoopCapitalCall(memberState(), nightClock(30));
    const due = withDueCall(issued);
    const itemId = due.scheduled.find(
      (candidate) => candidate.kind === COOP_CAPITAL_CALL_KIND,
    )?.id;
    if (itemId === undefined) throw new Error('no scheduled co-op call');

    const deferred = settleDueCoopCapitalCalls(due, nightClock(44));
    expect(coopCallDeferrals(deferred, itemId)).toBe(1);
    expect(
      deferred.scheduled.find((candidate) => candidate.id === itemId)?.dueDay,
    ).toBe(51);

    const loaded = parsePersistedState(JSON.parse(JSON.stringify(deferred)));
    expect(coopCallDeferrals(loaded, itemId)).toBe(1);
    const replay = settleDueCoopCapitalCalls(loaded, nightClock(44));
    expect(coopCallDeferrals(replay, itemId)).toBe(1);
    expect(
      replay.programsState?.funds?.[
        `${COOP_CALL_DEFERRALS_KEY_PREFIX}${itemId}`
      ],
    ).toBe(1);
  });

  test('the explicit defer action persists a bounded count and no cash movement', () => {
    const issued = scheduleEngineCoopCapitalCall(memberState(), nightClock(30));
    const due = withDueCall(issued);
    const itemId = due.scheduled.find(
      (candidate) => candidate.kind === COOP_CAPITAL_CALL_KIND,
    )?.id;
    if (itemId === undefined) throw new Error('no scheduled co-op call');

    const first = tool('coop_capital_call').invoke(
      due,
      { defer: true },
      toolContext,
    );
    expect(first.code).toBe('OK');
    expect((first.data as { deferrals: number }).deferrals).toBe(1);
    expect(coopCallDeferrals(first.state, itemId)).toBe(1);
    expect(first.state.finance.cashCents).toBe(due.finance.cashCents);
    expect(first.state.ledger.postings).toHaveLength(
      due.ledger.postings.length,
    );

    let state = first.state;
    for (let count = 2; count <= COOP_CALL_DEFERRAL_CAP; count += 1) {
      const next = tool('coop_capital_call').invoke(
        state,
        { defer: true },
        toolContext,
      );
      expect(next.code).toBe('OK');
      expect((next.data as { deferrals: number }).deferrals).toBe(count);
      state = next.state;
    }
    const capped = tool('coop_capital_call').invoke(
      state,
      { defer: true },
      toolContext,
    );
    expect(capped.code).toBe('DEFERRAL_CAP_REACHED');
    expect(coopCallDeferrals(capped.state, itemId)).toBe(
      COOP_CALL_DEFERRAL_CAP,
    );
    expect(capped.state.finance.cashCents).toBe(due.finance.cashCents);
  });
});

describe('co-op call id', () => {
  test('one authoritative call id per crop year', () => {
    const base = memberState();
    // The annual issuer opens on the published issue day (day 30).
    const joined = { ...base, clock: { ...base.clock, day: 30 } };
    const first = tool('schedule_coop_capital_call').invoke(
      joined,
      {},
      toolContext,
    );
    expect(first.code).toBe('OK');
    const firstId = (first.data as { id: string }).id;
    const second = tool('schedule_coop_capital_call').invoke(
      first.state,
      {},
      toolContext,
    );
    expect(second.code).toBe('CALL_ALREADY_SCHEDULED');
    const callIds = second.state.scheduled
      .filter((item) => item.kind === COOP_CAPITAL_CALL_KIND)
      .map((item) => item.id);
    expect(callIds).toEqual([firstId]);
    expect(new Set(callIds).size).toBe(callIds.length);

    const engineIssued = scheduleEngineCoopCapitalCall(joined, nightClock(30));
    const engineId = engineIssued.scheduled.find(
      (item) => item.kind === COOP_CAPITAL_CALL_KIND,
    )?.id;
    expect(engineId).toBe(`COOPCALL-ENGINE-${joined.clock.yearIndex}`);
    const afterEngine = tool('schedule_coop_capital_call').invoke(
      engineIssued,
      {},
      toolContext,
    );
    expect(afterEngine.code).toBe('CALL_ALREADY_SCHEDULED');
  });
});

describe('term-loan refinance duplicates', () => {
  test('a refinance cannot bypass the duplicate-id guard', async () => {
    const run = await createRun({ seed: SEED });
    const loan = {
      id: 'LOAN-X',
      balanceCents: 100_000,
      annualInterestBps: 800,
      dueYearIndex: 1,
      dueDay: 100,
    };
    const replacement = {
      ...loan,
      id: 'LOAN-X-refi-1',
      balanceCents: 101_000,
      annualInterestBps: 900,
      dueYearIndex: 2,
    };
    const state: FarmState = {
      ...run.state,
      finance: {
        ...run.state.finance,
        termLoans: [loan, replacement],
      },
      programsState: {
        applications: [],
        funds: {},
      },
    };
    const refused = tool('refinance_loan').invoke(
      state,
      { loanId: loan.id },
      toolContext,
    );
    expect(refused.code).toBe('ALREADY_REFINANCED');
    expect(
      refused.state.finance.termLoans?.filter((candidate) =>
        candidate.id.startsWith(`${loan.id}-refi-`),
      ),
    ).toHaveLength(1);

    const clean: FarmState = {
      ...state,
      finance: { ...state.finance, termLoans: [loan] },
    };
    const allowed = tool('refinance_loan').invoke(
      clean,
      { loanId: loan.id },
      toolContext,
    );
    expect(allowed.code).toBe('OK');
    expect(
      allowed.state.finance.termLoans?.filter((candidate) =>
        candidate.id.startsWith(`${loan.id}-refi-`),
      ),
    ).toHaveLength(1);
  });
});
