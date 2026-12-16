import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import type { SimClock } from '../src/farmbench/engine/clock.ts';
import {
  COOP_CALL_DEFERRAL_CAP,
  COOP_CALL_DEFERRALS_KEY_PREFIX,
  coopCallDeferrals,
} from '../src/farmbench/engine/coop.ts';
import {
  COOP_CAPITAL_CALL_KIND,
  coopCallDebtKey,
  scheduleEngineCoopCapitalCall,
  settleDueCoopCapitalCalls,
} from '../src/farmbench/engine/coop-system.ts';
import { noticeEnablingTool } from '../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';

// @lat: [[unit-root#Top-level tests#coop-call]]
const catalog = await loadCatalogBundle();

function memberState(): FarmState {
  const joined = findTool('join_coop')?.invoke(
    buildStartingState(catalog),
    {
      shares: 1,
    },
    { seed: 'coop-call-test', catalog },
  );
  if (joined === undefined || joined.code !== 'OK') {
    throw new Error('join_coop failed');
  }
  return {
    ...joined.state,
    finance: { ...joined.state.finance, cashCents: 0 },
  };
}

function nightClock(day: number, yearIndex = 0): SimClock {
  return { day, yearIndex, phase: 'night', ticks: yearIndex * 365 + day };
}

function issuedCall(state: FarmState): FarmState {
  return scheduleEngineCoopCapitalCall(state, nightClock(30));
}

function dueCall(state: FarmState): FarmState {
  const item = state.scheduled.find(
    (candidate) => candidate.kind === COOP_CAPITAL_CALL_KIND,
  );
  if (item === undefined) throw new Error('no scheduled co-op call');
  return {
    ...state,
    scheduled: state.scheduled.map((candidate) =>
      candidate.id === item.id
        ? { ...candidate, dueDay: 364, dueYearIndex: 0 }
        : candidate,
    ),
  };
}

describe('co-op capital-call deferral cap', () => {
  test('first three unpaid attempts defer non-destructively and publish a count', () => {
    let state = issuedCall(memberState());
    const equityBefore = state.extendedSystems?.coop?.equityCents ?? 0;
    const itemId = state.scheduled.find(
      (candidate) => candidate.kind === COOP_CAPITAL_CALL_KIND,
    )?.id;
    expect(itemId).toBeDefined();
    for (let attempt = 1; attempt <= COOP_CALL_DEFERRAL_CAP; attempt += 1) {
      state = settleDueCoopCapitalCalls(
        state,
        nightClock(30 + 14 + (attempt - 1) * 7),
      );
      expect(
        state.notices.filter(
          (notice) => notice.code === 'COOP_CAPITAL_CALL_DEFERRED',
        ),
      ).toHaveLength(attempt);
      expect(coopCallDeferrals(state, itemId ?? '')).toBe(attempt);
    }
    expect(state.extendedSystems?.coop?.equityCents).toBe(equityBefore);
    expect(state.finance.cashCents).toBe(0);
    expect(
      state.notices.filter((notice) => notice.code === 'DEFERRAL_CAP_REACHED'),
    ).toHaveLength(0);
    expect(
      state.notices.filter((notice) => notice.code === 'COOP_CALL_DEFAULT'),
    ).toHaveLength(0);
  });

  test('fourth attempt emits DEFERRAL_CAP_REACHED without defaulting', () => {
    let state = issuedCall(memberState());
    const equityBefore = state.extendedSystems?.coop?.equityCents ?? 0;
    const itemId = state.scheduled.find(
      (candidate) => candidate.kind === COOP_CAPITAL_CALL_KIND,
    )?.id;
    for (let attempt = 1; attempt <= COOP_CALL_DEFERRAL_CAP + 1; attempt += 1) {
      state = settleDueCoopCapitalCalls(
        state,
        nightClock(30 + 14 + (attempt - 1) * 7),
      );
    }
    const capNotice = state.notices.filter(
      (notice) => notice.code === 'DEFERRAL_CAP_REACHED',
    );
    expect(capNotice).toHaveLength(1);
    expect(capNotice[0]?.message).toContain('enablingTool coop_capital_call');
    expect(capNotice[0]?.message).toContain('after 3 deferral(s)');
    expect(
      state.notices.filter((notice) => notice.code === 'COOP_CALL_DEFAULT'),
    ).toHaveLength(0);
    expect(state.programsState?.funds?.[coopCallDebtKey(0)] ?? 0).toBe(0);
    expect(state.extendedSystems?.coop?.equityCents).toBe(equityBefore);
    expect(
      state.scheduled.some(
        (candidate) =>
          candidate.kind === COOP_CAPITAL_CALL_KIND && candidate.id === itemId,
      ),
    ).toBe(true);
    expect(coopCallDeferrals(state, itemId ?? '')).toBe(
      COOP_CALL_DEFERRAL_CAP + 1,
    );
    const replay = settleDueCoopCapitalCalls(
      state,
      nightClock(30 + 14 + COOP_CALL_DEFERRAL_CAP * 7),
    );
    expect(
      replay.notices.filter((notice) => notice.code === 'DEFERRAL_CAP_REACHED'),
    ).toHaveLength(1);
    expect(
      replay.notices.filter((notice) => notice.code === 'COOP_CALL_DEFAULT'),
    ).toHaveLength(0);
  });

  test('a capped unpaid call still settles through the agent tool', () => {
    let state = issuedCall(memberState());
    for (let attempt = 1; attempt <= COOP_CALL_DEFERRAL_CAP + 1; attempt += 1) {
      state = settleDueCoopCapitalCalls(
        state,
        nightClock(30 + 14 + (attempt - 1) * 7),
      );
    }
    const paid = findTool('coop_capital_call')?.invoke(
      { ...state, finance: { ...state.finance, cashCents: 1_000_000 } },
      { callPct: 1 },
      { seed: 'coop-call-test', catalog },
    );
    expect(paid?.code).toBe('OK');
    expect(
      paid?.state.scheduled.some(
        (candidate) => candidate.kind === COOP_CAPITAL_CALL_KIND,
      ),
    ).toBe(false);
  });

  test('deferral wraps a year-end due day into the next crop year', () => {
    const state = settleDueCoopCapitalCalls(
      dueCall(issuedCall(memberState())),
      nightClock(364),
    );
    const item = state.scheduled.find(
      (candidate) => candidate.kind === COOP_CAPITAL_CALL_KIND,
    );
    expect(item?.dueYearIndex).toBe(1);
    expect(item?.dueDay).toBe(6);
    expect(
      state.notices.some(
        (notice) => notice.code === 'COOP_CAPITAL_CALL_DEFERRED',
      ),
    ).toBe(true);
  });
});

describe('co-op notice observability', () => {
  test('deferral, default and cap codes resolve to registered enabling tools', () => {
    expect(noticeEnablingTool('COOP_CAPITAL_CALL_DEFERRED')).toBe(
      'coop_capital_call',
    );
    expect(noticeEnablingTool('COOP_CALL_DEFAULT')).toBe('pay_coop_call');
    expect(noticeEnablingTool('DEFERRAL_CAP_REACHED')).toBe(
      'coop_capital_call',
    );
  });

  test('deferral count is published on the state funds seam', () => {
    const state = issuedCall(memberState());
    const itemId = state.scheduled.find(
      (candidate) => candidate.kind === COOP_CAPITAL_CALL_KIND,
    )?.id;
    expect(coopCallDeferrals(state, itemId ?? '')).toBe(0);
    const deferred = settleDueCoopCapitalCalls(state, nightClock(44));
    const key = `${COOP_CALL_DEFERRALS_KEY_PREFIX}${itemId ?? ''}`;
    expect(deferred.programsState?.funds?.[key]).toBe(1);
    expect(deferred.notices[0]?.message).toContain('1/3');
  });
});
