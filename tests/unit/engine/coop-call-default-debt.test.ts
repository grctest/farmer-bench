/** Defaulted co-op call debt survives the year boundary and restores only the write-down. */
import { describe, expect, test } from 'bun:test';
import '../../../src/farmbench/runner/tool-validation.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { SimClock } from '../../../src/farmbench/engine/clock.ts';
import {
  COOP_CALL_DEFAULT_EQUITY_PCT,
  capitalCallCents,
} from '../../../src/farmbench/engine/coop.ts';
import {
  applyCoopCallDefault,
  COOP_CALL_DEFAULT_PREFIX,
  COOP_CALL_PAYABLE_PREFIX,
  COOP_CAPITAL_CALL_KIND,
  coopCallDebtKey,
  coopDefaultExposure,
  settleOverdueCoopCalls,
} from '../../../src/farmbench/engine/coop-system.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-coop-capital-calls]]
const catalog = await loadCatalogBundle();
const SEED = 'coop-call-default-debt';

function memberState(): FarmState {
  const tool = findTool('join_coop');
  if (tool === undefined) throw new Error('missing join_coop');
  const joined = tool.invoke(
    buildStartingState(catalog),
    { shares: 1 },
    { seed: SEED, catalog },
  );
  if (joined.code !== 'OK') throw new Error(`join_coop failed: ${joined.code}`);
  return joined.state;
}

function nightClock(day: number, yearIndex = 0): SimClock {
  return {
    day,
    yearIndex,
    phase: 'night',
    ticks: (yearIndex * 365 + day - 1) * 4 + 3,
  };
}

describe('defaulted co-op call debt', () => {
  test('a paid default marker no longer points the observation at pay_coop_call', () => {
    const base = memberState();
    const paid: FarmState = {
      ...base,
      // The marker survives payment; the live exposure is what decides hint.
      programsState: {
        applications: [
          ...(base.programsState?.applications ?? []),
          `${COOP_CALL_DEFAULT_PREFIX}0:CALL-1`,
        ],
        funds: base.programsState?.funds ?? {},
      },
    };
    expect(coopDefaultExposure(paid).debtCents).toBe(0);
    const observation = buildObservation(paid) as {
      coop?: { prerequisite?: string; enablingTool?: string };
    };
    expect(observation.coop?.prerequisite ?? '').not.toContain('defaulted');
    expect(observation.coop?.enablingTool).not.toBe('pay_coop_call');
  });

  test('a default carries its unpaid call, survives the year and restores only the write-down', () => {
    const base = memberState();
    const equityBefore = base.extendedSystems?.coop?.equityCents ?? 0;
    const writeDown = capitalCallCents(
      equityBefore,
      COOP_CALL_DEFAULT_EQUITY_PCT,
    );
    const callCents = writeDown + 5_000;
    const navBefore = computeNav(base).total;
    const clock = nightClock(300, 0);
    const defaulted = applyCoopCallDefault(
      base,
      {
        id: 'COOPCALL-LATE-0',
        kind: COOP_CAPITAL_CALL_KIND,
        dueDay: 300,
        dueYearIndex: 0,
        amountCents: callCents,
      },
      clock,
    );

    expect(defaulted.extendedSystems?.coop?.equityCents).toBe(
      equityBefore - writeDown,
    );
    expect(defaulted.programsState?.funds?.[coopCallDebtKey(0)]).toBe(
      writeDown,
    );
    expect(accountBalanceCents(defaulted.ledger, 'accounts_payable')).toBe(
      callCents - writeDown,
    );
    expect(computeNav(defaulted).total).toBeLessThan(navBefore);
    expect(coopDefaultExposure(defaulted).debtCents).toBe(callCents);

    const nextYear: FarmState = {
      ...defaulted,
      clock: { ...defaulted.clock, yearIndex: 1, day: 1 },
    };
    expect(coopCallDebtKey(1)).toBe(coopCallDebtKey(0));
    expect(coopDefaultExposure(nextYear).debtCents).toBe(callCents);
    expect(coopDefaultExposure(nextYear).callIds).toContain('COOPCALL-LATE-0');

    const pay = findTool('pay_coop_call');
    if (pay === undefined) throw new Error('missing pay_coop_call');
    const withCash: FarmState = {
      ...nextYear,
      finance: { ...nextYear.finance, cashCents: callCents * 4 },
    };
    const paid = pay.invoke(withCash, {}, { seed: SEED, catalog });
    expect(paid.code).toBe('OK');
    expect(paid.state.programsState?.funds?.[coopCallDebtKey(1)] ?? 0).toBe(0);
    expect(paid.state.extendedSystems?.coop?.equityCents).toBe(equityBefore);
    expect(paid.state.extendedSystems?.coop?.equityCents).toBeLessThan(
      equityBefore + callCents,
    );
    expect(accountBalanceCents(paid.state.ledger, 'accounts_payable')).toBe(0);
    expect(
      (paid.state.programsState?.applications ?? []).some((entry) =>
        entry.startsWith(COOP_CALL_PAYABLE_PREFIX),
      ),
    ).toBe(false);
    expect(coopDefaultExposure(paid.state).debtCents).toBe(0);

    const navPaid = computeNav(paid.state).total;
    const settled = settleOverdueCoopCalls(paid.state, nightClock(1, 1));
    expect(settled.ledger.postings).toHaveLength(
      paid.state.ledger.postings.length,
    );
    expect(computeNav(settled).total).toBe(navPaid);
    expect(computeNav(settled).total).toBeLessThan(navBefore);
  });

  test('pay in a later year settles every year-keyed balance and clears the payable', () => {
    const base = memberState();
    const equityBefore = base.extendedSystems?.coop?.equityCents ?? 0;
    const firstWriteDown = capitalCallCents(
      equityBefore,
      COOP_CALL_DEFAULT_EQUITY_PCT,
    );
    const firstCall = firstWriteDown + 2_000;
    const firstDefault = applyCoopCallDefault(
      base,
      {
        id: 'COOPCALL-LEGACY-0',
        kind: COOP_CAPITAL_CALL_KIND,
        dueDay: 300,
        dueYearIndex: 0,
        amountCents: firstCall,
      },
      nightClock(300, 0),
    );
    const sharedKey = coopCallDebtKey(0);
    const legacyFunds: Record<string, number> = {
      ...(firstDefault.programsState?.funds ?? {}),
    };
    delete legacyFunds[sharedKey];
    legacyFunds[`${sharedKey}:0`] = firstWriteDown;
    const legacy: FarmState = {
      ...firstDefault,
      clock: nightClock(300, 1),
      programsState: {
        applications: firstDefault.programsState?.applications ?? [],
        funds: legacyFunds,
      },
    };
    const equityAfterFirst = legacy.extendedSystems?.coop?.equityCents ?? 0;
    const secondWriteDown = capitalCallCents(
      equityAfterFirst,
      COOP_CALL_DEFAULT_EQUITY_PCT,
    );
    const secondCall = secondWriteDown + 3_000;
    const secondDefault = applyCoopCallDefault(
      legacy,
      {
        id: 'COOPCALL-LATER-1',
        kind: COOP_CAPITAL_CALL_KIND,
        dueDay: 300,
        dueYearIndex: 1,
        amountCents: secondCall,
      },
      nightClock(300, 1),
    );
    expect(secondDefault.programsState?.funds?.[`${sharedKey}:0`]).toBe(
      firstWriteDown,
    );
    expect(secondDefault.programsState?.funds?.[sharedKey]).toBe(
      secondWriteDown,
    );
    const totalWriteDown = firstWriteDown + secondWriteDown;
    expect(secondDefault.extendedSystems?.coop?.equityCents).toBe(
      equityBefore - totalWriteDown,
    );

    const pay = findTool('pay_coop_call');
    if (pay === undefined) throw new Error('missing pay_coop_call');
    const withCash: FarmState = {
      ...secondDefault,
      finance: { ...secondDefault.finance, cashCents: totalWriteDown * 4 },
    };
    const paid = pay.invoke(withCash, {}, { seed: SEED, catalog });
    expect(paid.code).toBe('OK');
    expect((paid.data as { paidCents: number }).paidCents).toBe(totalWriteDown);
    for (const [key, value] of Object.entries(
      paid.state.programsState?.funds ?? {},
    )) {
      if (key === sharedKey || key.startsWith(`${sharedKey}:`)) {
        expect(value).toBe(0);
      }
    }
    expect(paid.state.extendedSystems?.coop?.equityCents).toBe(equityBefore);
    expect(paid.state.extendedSystems?.coop?.equityCents).toBeLessThan(
      equityBefore + firstCall + secondCall,
    );
    expect(accountBalanceCents(paid.state.ledger, 'accounts_payable')).toBe(0);
    expect(
      (paid.state.programsState?.applications ?? []).some((entry) =>
        entry.startsWith(COOP_CALL_PAYABLE_PREFIX),
      ),
    ).toBe(false);
    expect(coopDefaultExposure(paid.state).debtCents).toBe(0);
    expect(() => assertStateInvariants(paid.state)).not.toThrow();

    const replay = pay.invoke(paid.state, {}, { seed: SEED, catalog });
    expect(replay.code).toBe('NO_DEFAULT');
    expect(replay.state.ledger.postings).toHaveLength(
      paid.state.ledger.postings.length,
    );
  });
});
