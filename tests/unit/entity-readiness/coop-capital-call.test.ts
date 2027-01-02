/** Co-op capital call entity-readiness regressions (COOP-01..COOP-06). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { SimClock } from '../../../src/farmbench/engine/clock.ts';
import {
  COOP_CALL_DEFAULT_EQUITY_PCT,
  COOP_CALL_DEFERRAL_CAP,
} from '../../../src/farmbench/engine/coop.ts';
import {
  COOP_CAPITAL_CALL_KIND,
  coopCallDebtKey,
  coopDefaultExposure,
  scheduleEngineCoopCapitalCall,
} from '../../../src/farmbench/engine/coop-system.ts';
import { settlementSweepsNight } from '../../../src/farmbench/engine/finance/lending-night.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'entity-readiness-coop-capital-call';

function nightClock(day: number, yearIndex = 0): SimClock {
  return {
    day,
    yearIndex,
    phase: 'night',
    ticks: (yearIndex * 365 + day - 1) * 4 + 3,
  };
}

function nightContext(day: number, yearIndex = 0) {
  return {
    clock: nightClock(day, yearIndex),
    seed: SEED,
    inspectionProbability: 0,
  };
}

function memberState(cashCents = 0): FarmState {
  const joined = findTool('join_coop')?.invoke(
    buildStartingState(catalog),
    { shares: 1 },
    { seed: SEED, catalog },
  );
  if (joined === undefined || joined.code !== 'OK') {
    throw new Error('join_coop failed');
  }
  return {
    ...joined.state,
    finance: { ...joined.state.finance, cashCents },
  };
}

function scheduledCall(state: FarmState) {
  return state.scheduled.find((item) => item.kind === COOP_CAPITAL_CALL_KIND);
}

function deferredState(state: FarmState, times: number): FarmState {
  let next = state;
  for (let index = 0; index < times; index += 1) {
    const result = findTool('coop_capital_call')?.invoke(
      next,
      { defer: true },
      { seed: SEED, catalog },
    );
    if (result === undefined || result.code !== 'OK') {
      throw new Error(`defer failed: ${result?.code}`);
    }
    next = result.state;
  }
  return next;
}

describe('COOP-01: the Night chain reaches the default write-down', () => {
  test('an unpaid call defaults exactly once after the published deferral cap', () => {
    let state = scheduleEngineCoopCapitalCall(memberState(0), nightClock(30));
    const equityBefore = state.extendedSystems?.coop?.equityCents ?? 0;
    const standingBefore = (
      buildObservation(state) as { coop?: { standing: number } }
    ).coop?.standing;
    for (let night = 0; night <= COOP_CALL_DEFERRAL_CAP; night += 1) {
      state = settlementSweepsNight(
        state,
        nightContext(30 + 14 + night * 7) as never,
      );
    }
    const defaults = state.notices.filter(
      (notice) => notice.code === 'COOP_CALL_DEFAULT',
    );
    expect(defaults).toHaveLength(1);
    expect(state.extendedSystems?.coop?.equityCents).toBe(
      equityBefore - Math.round(equityBefore * COOP_CALL_DEFAULT_EQUITY_PCT),
    );
    expect(
      state.programsState?.funds?.[coopCallDebtKey(0)] ?? 0,
    ).toBeGreaterThan(0);
    expect(scheduledCall(state)).toBeUndefined();
    const standingAfter = (
      buildObservation(state) as { coop?: { standing: number } }
    ).coop?.standing;
    expect(standingAfter).toBe((standingBefore ?? 0) - 10);
  });

  test('a solvent member pays at the due date and never defaults', () => {
    const issued = scheduleEngineCoopCapitalCall(
      memberState(0),
      nightClock(30),
    );
    const call = scheduledCall(issued);
    if (call === undefined) throw new Error('call not scheduled');
    const solvent: FarmState = {
      ...issued,
      finance: { ...issued.finance, cashCents: (call.amountCents ?? 0) * 4 },
    };
    const standingBefore = (
      buildObservation(solvent) as { coop?: { standing: number } }
    ).coop?.standing;
    let state = settlementSweepsNight(solvent, nightContext(30 + 14) as never);
    expect(
      state.notices.filter((notice) => notice.code === 'COOP_CAPITAL_CALL'),
    ).toHaveLength(1);
    expect(scheduledCall(state)).toBeUndefined();
    state = settlementSweepsNight(state, nightContext(30 + 14) as never);
    expect(
      state.notices.filter((notice) => notice.code === 'COOP_CALL_DEFAULT'),
    ).toHaveLength(0);
    const standingAfter = (
      buildObservation(state) as { coop?: { standing: number } }
    ).coop?.standing;
    expect(standingAfter).toBe(standingBefore);
  });
});

describe('COOP-02: observation names the tool that can actually act', () => {
  test('an outstanding non-defaulted call points at coop_capital_call', () => {
    const state = scheduleEngineCoopCapitalCall(memberState(0), nightClock(30));
    const observation = buildObservation(state) as {
      coop?: { enablingTool?: string; prerequisite?: string };
    };
    expect(observation.coop?.enablingTool).toBe('coop_capital_call');
    expect(observation.coop?.prerequisite ?? '').toContain('coop_capital_call');
  });

  test('a defaulted call still points at pay_coop_call and none at deliver_to_coop', () => {
    let defaulted = scheduleEngineCoopCapitalCall(
      memberState(0),
      nightClock(30),
    );
    for (let night = 0; night <= COOP_CALL_DEFERRAL_CAP; night += 1) {
      defaulted = settlementSweepsNight(
        defaulted,
        nightContext(30 + 14 + night * 7) as never,
      );
    }
    const defaultedObservation = buildObservation(defaulted) as {
      coop?: { enablingTool?: string };
    };
    expect(defaultedObservation.coop?.enablingTool).toBe('pay_coop_call');
    const quiet = buildObservation(memberState(0)) as {
      coop?: { enablingTool?: string };
    };
    expect(quiet.coop?.enablingTool).toBe('deliver_to_coop');
  });
});

describe('COOP-03: outstanding call visibility', () => {
  test('observation and get_coop_status publish deferral count, cap and due date', () => {
    const issued = scheduleEngineCoopCapitalCall(
      memberState(0),
      nightClock(30),
    );
    const deferred = deferredState(issued, 2);
    const observation = buildObservation(deferred) as {
      coop?: {
        outstandingCall?: {
          deferrals: number;
          deferralCap: number;
          dueDay: number;
          dueYearIndex: number;
          amountCents: number;
          callId: string;
        };
      };
    };
    const view = observation.coop?.outstandingCall;
    expect(view?.deferrals).toBe(2);
    expect(view?.deferralCap).toBe(COOP_CALL_DEFERRAL_CAP);
    expect(view?.dueDay).toBe(30 + 14 + 14);
    expect(view?.dueYearIndex).toBe(0);
    expect(view?.amountCents).toBeGreaterThan(0);
    expect(view?.callId).toBeTruthy();
    const status = findTool('get_coop_status')?.invoke(
      deferred,
      {},
      {
        seed: SEED,
        catalog,
      },
    );
    expect(status?.code).toBe('OK');
    if (status === undefined) throw new Error('get_coop_status is missing');
    const statusCall = (
      status.data as {
        outstandingCall?: { deferrals: number; deferralCap: number };
      }
    ).outstandingCall;
    expect(statusCall?.deferrals).toBe(2);
    expect(statusCall?.deferralCap).toBe(COOP_CALL_DEFERRAL_CAP);
  });

  test('a member with no scheduled call omits the outstanding call view', () => {
    const observation = buildObservation(memberState(0)) as {
      coop?: { outstandingCall?: unknown };
    };
    expect(observation.coop?.outstandingCall).toBeUndefined();
  });
});

describe('COOP-04: an early paid call is not re-issued by the engine', () => {
  test('schedule on day 30, pay, then the engine pass schedules nothing', () => {
    const start: FarmState = {
      ...memberState(20_000),
      clock: nightClock(30),
    };
    const scheduled = findTool('schedule_coop_capital_call')?.invoke(
      start,
      {},
      { seed: SEED, catalog },
    );
    expect(scheduled?.code).toBe('OK');
    const paid = findTool('coop_capital_call')?.invoke(
      scheduled?.state ?? start,
      {},
      { seed: SEED, catalog },
    );
    expect(paid?.code).toBe('OK');
    expect(scheduledCall(paid?.state ?? start)).toBeUndefined();
    const after = scheduleEngineCoopCapitalCall(
      paid?.state ?? start,
      nightClock(30),
    );
    expect(scheduledCall(after)).toBeUndefined();
  });

  test('the engine still issues one call when the member never scheduled one', () => {
    const issued = scheduleEngineCoopCapitalCall(
      memberState(0),
      nightClock(30),
    );
    expect(scheduledCall(issued)).toBeDefined();
  });
});

describe('COOP-05: an inactive membership cannot settle or keep a call', () => {
  test('leave_coop cancels the scheduled call and blocks coop_capital_call', () => {
    const issued = scheduleEngineCoopCapitalCall(
      memberState(0),
      nightClock(30),
    );
    const left = findTool('leave_coop')?.invoke(
      issued,
      {},
      {
        seed: SEED,
        catalog,
      },
    );
    expect(left?.code).toBe('OK');
    expect(scheduledCall(left?.state ?? issued)).toBeUndefined();
    const retry = findTool('coop_capital_call')?.invoke(
      left?.state ?? issued,
      {},
      { seed: SEED, catalog },
    );
    expect(retry?.code).not.toBe('OK');
    expect(
      (retry?.data as { enablingTool?: string } | undefined)?.enablingTool,
    ).toBe('join_coop');
  });
});

describe('COOP-06: recovery demand and exposure stay in step', () => {
  test('the wall publishes the recoverable balance that pay_coop_call demands', () => {
    let defaulted = scheduleEngineCoopCapitalCall(
      memberState(0),
      nightClock(30),
    );
    for (let night = 0; night <= COOP_CALL_DEFERRAL_CAP; night += 1) {
      defaulted = settlementSweepsNight(
        defaulted,
        nightContext(30 + 14 + night * 7) as never,
      );
    }
    const exposure = coopDefaultExposure(defaulted);
    expect(exposure.recoverableCents).toBeGreaterThan(0);
    const wall = findTool('get_upcoming_obligations')?.invoke(
      defaulted,
      { horizonDays: 30 },
      { seed: SEED, catalog },
    );
    expect(wall?.code).toBe('OK');
    if (wall === undefined) {
      throw new Error('get_upcoming_obligations is missing');
    }
    const wallItems = (
      wall.data as {
        items: readonly {
          id: string;
          kind: string;
          amountCents: number;
          enablingTool?: string;
        }[];
      }
    ).items.filter((item) => item.kind === COOP_CAPITAL_CALL_KIND);
    expect(wallItems.length).toBe(1);
    expect(wallItems[0]?.amountCents).toBe(exposure.recoverableCents);
    expect(wallItems[0]?.enablingTool).toBe('pay_coop_call');
    const published = (
      wall.data as {
        coopDefaultExposure?: {
          recoverableCents: number;
          payableCents: number;
          debtCents: number;
        };
      }
    ).coopDefaultExposure;
    expect(published?.recoverableCents).toBe(exposure.recoverableCents);
    expect(published?.payableCents).toBe(exposure.payableCents);
    expect(published?.debtCents).toBe(
      published?.recoverableCents + (published?.payableCents ?? 0),
    );
    // Cash equal to the recoverable balance (less than the combined debt) is
    // enough for pay_coop_call.
    const withCash: FarmState = {
      ...defaulted,
      finance: {
        ...defaulted.finance,
        cashCents: exposure.recoverableCents,
      },
    };
    const paid = findTool('pay_coop_call')?.invoke(
      withCash,
      {},
      {
        seed: SEED,
        catalog,
      },
    );
    expect(paid?.code).toBe('OK');
  });
});
