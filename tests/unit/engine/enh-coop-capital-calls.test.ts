/** Regressions for NEW-01: due co-op calls settle from the current co-op state. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { SimClock } from '../../../src/farmbench/engine/clock.ts';
import {
  COOP_CAPITAL_CALL_KIND,
  settleDueCoopCapitalCalls,
} from '../../../src/farmbench/engine/coop-system.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-coop-capital-calls]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-coop-capital-calls';

function memberState(): FarmState {
  const tool = findTool('join_coop');
  if (tool === undefined) throw new Error('missing join_coop');
  const joined = tool.invoke(
    buildStartingState(catalog),
    { shares: 1 },
    { seed: SEED, catalog },
  );
  if (joined.code !== 'OK') {
    throw new Error(`join_coop failed: ${joined.code}`);
  }
  return joined.state;
}

function nightClock(day: number, yearIndex = 0): SimClock {
  return { day, yearIndex, phase: 'night', ticks: yearIndex * 365 + day };
}

function withDueCalls(state: FarmState, amounts: readonly number[]): FarmState {
  return {
    ...state,
    scheduled: [
      ...state.scheduled,
      ...amounts.map((amountCents, index) => ({
        id: `COOPCALL-TEST-${index + 1}`,
        kind: COOP_CAPITAL_CALL_KIND,
        dueDay: 44,
        dueYearIndex: 0,
        amountCents,
      })),
    ],
  };
}

describe('co-op capital calls settle from current state', () => {
  test('two due calls in one pass post both amounts to equity', () => {
    const state = withDueCalls(memberState(), [1_000, 2_500]);
    const coopBefore = state.extendedSystems?.coop;
    if (coopBefore === undefined) throw new Error('missing co-op membership');
    const cashBefore = state.finance.cashCents;
    const settled = settleDueCoopCapitalCalls(state, nightClock(44));
    const coopAfter = settled.extendedSystems?.coop;
    if (coopAfter === undefined) throw new Error('missing co-op membership');
    expect(coopAfter.equityCents).toBe(coopBefore.equityCents + 3_500);
    expect(coopAfter.capitalCallCents ?? 0).toBe(
      (coopBefore.capitalCallCents ?? 0) + 3_500,
    );
    expect(coopAfter.equityCents).toBe(
      accountBalanceCents(settled.ledger, 'coop_equity'),
    );
    expect(settled.finance.cashCents).toBe(cashBefore - 3_500);
    expect(
      settled.scheduled.some((item) => item.id.startsWith('COOPCALL-TEST-')),
    ).toBe(false);
    expect(
      settled.notices.filter((notice) => notice.code === 'COOP_CAPITAL_CALL'),
    ).toHaveLength(2);
    expect(() => assertStateInvariants(settled)).not.toThrow();
    const replay = settleDueCoopCapitalCalls(settled, nightClock(44));
    expect(replay.ledger.postings).toHaveLength(settled.ledger.postings.length);
    expect(replay.extendedSystems?.coop?.equityCents).toBe(
      coopAfter.equityCents,
    );
  });

  test('a repeated call for the same call id posts nothing', () => {
    const tool = findTool('coop_capital_call');
    if (tool === undefined) throw new Error('missing coop_capital_call');
    const state = withDueCalls(memberState(), [1_000]);
    const first = tool.invoke(state, {}, { seed: SEED, catalog });
    expect(first.code).toBe('OK');
    const firstData = first.data as { callId?: string };
    expect(firstData.callId).toBe('COOPCALL-TEST-1');
    const postingsAfterFirst = first.state.ledger.postings.length;
    const second = tool.invoke(first.state, {}, { seed: SEED, catalog });
    expect(second.code).toBe('NO_OUTSTANDING_CALL');
    expect(second.state.ledger.postings).toHaveLength(postingsAfterFirst);
    expect(second.state.finance.cashCents).toBe(first.state.finance.cashCents);
    expect(second.state.extendedSystems?.coop?.equityCents).toBe(
      first.state.extendedSystems?.coop?.equityCents,
    );
  });

  test('an unpayable due call still defers without a ledger post', () => {
    const base = memberState();
    const state = withDueCalls(base, [base.finance.cashCents + 1]);
    const coopBefore = state.extendedSystems?.coop;
    if (coopBefore === undefined) throw new Error('missing co-op membership');
    const deferred = settleDueCoopCapitalCalls(state, nightClock(44));
    const item = deferred.scheduled.find((entry) =>
      entry.id.startsWith('COOPCALL-TEST-'),
    );
    expect(item?.dueDay).toBe(51);
    expect(deferred.ledger.postings).toHaveLength(state.ledger.postings.length);
    expect(deferred.finance.cashCents).toBe(state.finance.cashCents);
    expect(deferred.extendedSystems?.coop?.equityCents).toBe(
      coopBefore.equityCents,
    );
    expect(
      deferred.notices.some(
        (notice) => notice.code === 'COOP_CAPITAL_CALL_DEFERRED',
      ),
    ).toBe(true);
  });
});
