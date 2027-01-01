/** Sales-readiness v2 — 28-nav-forced-liquidation-farmer regressions. */
import { describe, expect, test } from 'bun:test';
import { absoluteRunDay } from '../../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import { forcedLiquidationRealization } from '../../../src/farmbench/engine/liquidation-haircuts.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  computeNav,
  FORCED_LIQUIDATION_HAIRCUTS,
  forcedLiquidationBreakdown,
  isRankableOutcome,
  MIN_RANKED_ATTEMPTS,
  RANKABLE_OUTCOME_LIST,
  terminalSettlementPayout,
} from '../../../src/farmbench/engine/scoring.ts';
import { navSnapshot } from '../../../src/farmbench/engine/state/nav.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { RANKABLE_OUTCOMES } from '../../../src/farmbench/runner/rankability.ts';
import {
  applyTerminalSettlement,
  attemptTerminalSettlementConfig,
  terminalSettlementPosting,
} from '../../../src/farmbench/season/attempt.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool;
}

function loose(result: unknown): {
  readonly code: string;
  readonly data: Record<string, unknown>;
} {
  return result as unknown as {
    readonly code: string;
    readonly data: Record<string, unknown>;
  };
}

const base = (await createRun({ seed: '1' })).state;

function withCornLot(state: FarmState): FarmState {
  return {
    ...state,
    clock: clockAtTick(2),
    inventory: [
      ...state.inventory,
      {
        id: 'PROBE-CORN',
        productId: 'corn',
        quantity: 100,
        unit: 'bu',
        valueCents: 50_000,
        grade: 'US No. 1',
        moisturePct: 15,
        storageStructureId: 'elevator',
      },
    ],
  };
}

describe('forced liquidation applies to sale proceeds', () => {
  test('the shared realization caps the quote at the forced bucket mark', () => {
    const realization = forcedLiquidationRealization({
      bookCents: 50_000,
      quoteCents: 45_885,
    });
    expect(realization.forcedMarkCents).toBe(42_500);
    expect(realization.realizedCents).toBe(42_500);
    expect(realization.haircutCents).toBe(3_385);
  });

  test('sell_spot liquidation mode realizes exactly the forced bucket mark', () => {
    const state = withCornLot(base);
    const sellSpot = requireTool('sell_spot');
    const normal = loose(
      sellSpot.invoke(state, {
        crop: 'corn',
        quantity: 100,
        lotId: 'PROBE-CORN',
      }),
    );
    expect(normal.code).toBe('OK');
    expect(Number(normal.data['revenueCents'])).toBeGreaterThan(42_500);

    const liquidated = loose(
      sellSpot.invoke(state, {
        crop: 'corn',
        quantity: 100,
        lotId: 'PROBE-CORN',
        liquidation: true,
      }),
    );
    expect(liquidated.code).toBe('OK');
    expect(liquidated.data['revenueCents']).toBe(42_500);
    const record = liquidated.data['liquidation'] as {
      readonly forcedMarkCents: number;
      readonly realizedCents: number;
    };
    expect(record.forcedMarkCents).toBe(42_500);
    expect(record.realizedCents).toBe(42_500);
  });
});

describe('one canonical NAV snapshot across public surfaces', () => {
  test('get_nav_breakdown, get_insolvency_status and observation agree', () => {
    const snapshot = navSnapshot(base);
    const breakdown = loose(requireTool('get_nav_breakdown').invoke(base, {}));
    const insolvency = loose(
      requireTool('get_insolvency_status').invoke(base, {}),
    );
    const observation = buildObservation(base);
    expect(
      (breakdown.data['holding'] as { totalCents: number }).totalCents,
    ).toBe(snapshot.holdingCents);
    expect(insolvency.data['navCents']).toBe(snapshot.totalCents);
    expect(observation.finance.navCents).toBe(snapshot.totalCents);
  });

  test('observation publishes both NAV bases, haircut gap and rankability', () => {
    const snapshot = navSnapshot(base);
    const observation = buildObservation(base);
    expect(observation.nav).toEqual({
      basis: snapshot.basis,
      holdingCents: snapshot.holdingCents,
      forcedCents: snapshot.forcedCents,
      haircutGapCents: snapshot.haircutGapCents,
    });
    expect(observation.rankability).toEqual({
      outcome: 'completed',
      rankable: true,
      minRankedAttempts: MIN_RANKED_ATTEMPTS,
    });
  });

  test('get_insolvency_status reports the terminal payout and not advisory when bankrupt', () => {
    const status = loose(requireTool('get_insolvency_status').invoke(base, {}));
    const payout = terminalSettlementPayout(
      base,
      undefined,
      absoluteRunDay(base.clock.yearIndex, base.clock.day),
    );
    expect(status.data['projectedPayoutCents']).toBe(payout.payoutCents);
    expect(status.data['payoutCents']).toBe(0);
    expect(status.data['settled']).toBe(false);
    expect(status.data['advisoryOnly']).toBe(true);

    const bankrupt: FarmState = {
      ...base,
      finance: { ...base.finance, defaultedLoanId: 'LOAN-TERMINAL' },
    };
    const bankruptStatus = loose(
      requireTool('get_insolvency_status').invoke(bankrupt, {}),
    );
    expect(bankruptStatus.data['advisoryOnly']).toBe(false);
    expect(bankruptStatus.data['navCents']).toBe(
      navSnapshot(bankrupt).forcedCents,
    );
  });
});

describe('terminal settlement reaches ledger and cash', () => {
  test('a forced posting increases cash by the payout and posts a balanced entry', () => {
    const bankrupt: FarmState = {
      ...base,
      finance: { ...base.finance, defaultedLoanId: 'LOAN-TERMINAL' },
    };
    const posting = terminalSettlementPosting(
      bankrupt,
      'forced',
      attemptTerminalSettlementConfig(bankrupt),
    );
    if (posting === undefined) {
      throw new TypeError('missing forced terminal posting');
    }
    expect(posting.settlement.payoutCents).toBeGreaterThan(0);
    const settled = applyTerminalSettlement(bankrupt, posting);
    expect(settled.finance.cashCents).toBe(
      bankrupt.finance.cashCents + posting.settlement.payoutCents,
    );
    expect(settled.ledger.postings.length).toBe(
      bankrupt.ledger.postings.length + 1,
    );
    expect(() => assertLedgerBalanced(settled.ledger)).not.toThrow();
    // Replaying the same terminal tick cannot post the payout twice.
    expect(applyTerminalSettlement(settled, posting)).toBe(settled);
  });
});

describe('forced ecosystem credits settle at par', () => {
  test('the forced haircut equals the settlement realization', () => {
    expect(FORCED_LIQUIDATION_HAIRCUTS.ecosystemCredits).toBe(1);
    const withRecord: FarmState = {
      ...base,
      ecosystemMarkets: {
        ...base.ecosystemMarkets,
        records: [
          {
            id: 'ECO-PROBE',
            programId: 'eco-probe',
            practice: 'cover_crop',
            status: 'verified',
            acres: 10,
            startedYearIndex: 0,
            startedDay: 1,
            creditsIssued: 10,
            settlementQuoteCents: 100_000,
          },
        ],
      },
    };
    expect(computeNav(withRecord).ecosystemCredits).toBe(100_000);
    expect(forcedLiquidationBreakdown(withRecord).ecosystemCredits).toBe(
      100_000,
    );
  });
});

describe('rankable outcome policy has one engine authority', () => {
  test('the public compatibility view matches the engine predicate', () => {
    expect([...RANKABLE_OUTCOMES].sort()).toEqual(
      [...RANKABLE_OUTCOME_LIST].sort(),
    );
    for (const outcome of ['completed', 'bankrupt', 'agent_failure']) {
      expect(RANKABLE_OUTCOMES.has(outcome)).toBe(isRankableOutcome(outcome));
    }
  });
});
