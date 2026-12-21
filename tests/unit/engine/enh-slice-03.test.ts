/** Slice-03 finance fixes: repayment allocation, lender reads, and standing reuse. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  creditRateSpreadPct,
  creditRatingFromApplications,
  DEFAULT_PRIME_PCT,
  lenderStandingTermFactor,
} from '../../../src/farmbench/engine/credit.ts';
import { applyEffects } from '../../../src/farmbench/engine/effects.ts';
import { interestAccrualNight } from '../../../src/farmbench/engine/finance/lending-night.ts';
import type { FinanceNightContext } from '../../../src/farmbench/engine/finance/night-context.ts';
import {
  accrueInterest,
  borrowOperatingLine,
  repayOperatingLine,
} from '../../../src/farmbench/engine/finance.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { lenderLineSpreadPts } from '../../../src/farmbench/engine/lender.ts';
import {
  adjustReputation,
  LENDER_REPUTATION_KEY,
} from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-03]]
const catalog = await loadCatalogBundle();

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool;
}

function nightContext(state: FarmState): FinanceNightContext {
  return {
    clock: { ...state.clock, phase: 'night' },
    seed: 'enh-slice-03',
    inspectionProbability: 0.1,
  };
}

function expectDebtReconciled(state: FarmState): void {
  expect(state.finance.debtCents).toBe(
    accountBalanceCents(state.ledger, 'operating_loan') +
      accountBalanceCents(state.ledger, 'accrued_interest'),
  );
}

describe('operating-line repayment allocation', () => {
  test('repayment clears accrued interest before principal', () => {
    const opening = buildStartingState(catalog);
    const borrowed = borrowOperatingLine(opening, 500_000);
    const accrued = accrueInterest(borrowed, 7300, 10);
    expect(accountBalanceCents(accrued.ledger, 'operating_loan')).toBe(500_000);
    expect(accountBalanceCents(accrued.ledger, 'accrued_interest')).toBe(
      10_000,
    );
    expect(accrued.finance.debtCents).toBe(510_000);
    expectDebtReconciled(accrued);

    const partial = repayOperatingLine(accrued, 4_000);
    expect(accountBalanceCents(partial.ledger, 'operating_loan')).toBe(500_000);
    expect(accountBalanceCents(partial.ledger, 'accrued_interest')).toBe(6_000);
    expect(partial.finance.debtCents).toBe(506_000);
    expectDebtReconciled(partial);

    const cleared = repayOperatingLine(partial, 506_000);
    expect(accountBalanceCents(cleared.ledger, 'operating_loan')).toBe(0);
    expect(accountBalanceCents(cleared.ledger, 'accrued_interest')).toBe(0);
    expect(cleared.finance.debtCents).toBe(0);
    expectDebtReconciled(cleared);
  });

  test('repay_operating_line reports the clamped payment, not the request', () => {
    const tool = requireTool('repay_operating_line');
    const opening = buildStartingState(catalog);
    const borrowed = borrowOperatingLine(opening, 1_000);
    const spendCents = borrowed.finance.cashCents - 100;
    const spent = applyEffects(borrowed, [
      {
        type: 'post',
        memo: 'slice-03 cash spend',
        entries: [
          { accountId: 'repairs', direction: 'debit', amountCents: spendCents },
          { accountId: 'cash', direction: 'credit', amountCents: spendCents },
        ],
      },
    ]);
    expect(spent.finance.cashCents).toBe(100);

    const clamped = tool.invoke(spent, { amountCents: 1_000 });
    expect(clamped.code).toBe('OK');
    const clampedData = clamped.data as Record<string, unknown>;
    expect(clampedData['requestedCents']).toBe(1_000);
    expect(clampedData['paidCents']).toBe(100);
    expect(clampedData['outstandingDebtCents']).toBe(900);

    const funded = borrowOperatingLine(opening, 1_000);
    const full = tool.invoke(funded, { amountCents: 1_000 });
    const fullData = full.data as Record<string, unknown>;
    expect(fullData['paidCents']).toBe(1_000);
    expect(fullData['outstandingDebtCents']).toBe(0);
  });
});

describe('credit and lender readouts', () => {
  test('get_credit_status publishes the line position and standing', () => {
    const opening = buildStartingState(catalog);
    const state: FarmState = {
      ...opening,
      finance: {
        ...opening.finance,
        operatingLineCents: 500_000,
        debtCents: 120_000,
      },
    };
    const tool = requireTool('get_credit_status');
    const result = tool.invoke(state, {});
    const data = result.data as Record<string, unknown>;
    expect(data['operatingLineCents']).toBe(500_000);
    expect(data['outstandingDebtCents']).toBe(120_000);
    expect(data['availableLineCents']).toBe(380_000);
    expect(typeof data['lenderStandingScore']).toBe('number');
    expect(typeof data['lenderStandingFactor']).toBe('number');

    const ignored = tool.invoke(state, { baseRateBps: 999, primePct: 12 });
    const ignoredData = ignored.data as Record<string, unknown>;
    expect(ignoredData['ignoredArgs']).toContain('baseRateBps');
    expect(ignoredData['ignoredArgs']).toContain('primePct');
    expect(ignoredData['primePct']).toBe(DEFAULT_PRIME_PCT);
  });

  test('get_lender_status echoes ignored what-if arguments', () => {
    const state = buildStartingState(catalog);
    const tool = requireTool('get_lender_status');
    const none = tool.invoke(state, {});
    expect((none.data as Record<string, unknown>)['ignoredArgs']).toEqual([]);

    const ignored = tool.invoke(state, { debtCents: 1, baseRateBps: 900 });
    const ignoredData = ignored.data as Record<string, unknown>;
    expect(ignoredData['ignoredArgs']).toContain('debtCents');
    expect(ignoredData['ignoredArgs']).toContain('baseRateBps');

    const whatIf = tool.invoke(state, { whatIf: true, debtCents: 1 });
    expect((whatIf.data as Record<string, unknown>)['ignoredArgs']).toEqual([]);
  });

  test('get_lender_status what-if keeps the recorded breach unless a covenant input changes', () => {
    const state = buildStartingState(catalog);
    const tool = requireTool('get_lender_status');
    const recorded = tool.invoke(state, {});
    const recordedData = recorded.data as Record<string, unknown>;
    const recordedBreached = recordedData['covenantBreached'];

    const baseOnly = tool.invoke(state, {
      whatIf: true,
      receivablesCents: 123_456,
    });
    const baseOnlyData = baseOnly.data as Record<string, unknown>;
    expect(baseOnlyData['covenantBreached']).toBe(recordedBreached);

    const overridden = tool.invoke(state, {
      whatIf: true,
      debtCents: 999_999_999,
    });
    const overriddenData = overridden.data as Record<string, unknown>;
    const hypothetical = overriddenData['hypothetical'] as Record<
      string,
      unknown
    >;
    const covenants = hypothetical['covenants'] as Array<{
      breached: boolean;
    }>;
    expect(covenants.some((result) => result.breached)).toBe(true);
    expect(overriddenData['covenantBreached']).toBe(true);
  });
});

describe('finance Night standing factor', () => {
  test('the line rate uses the shared lender standing helper', () => {
    const opening = buildStartingState(catalog);
    const raised = adjustReputation(
      opening,
      LENDER_REPUTATION_KEY,
      30,
      'slice-03 standing',
    );
    // A real draw keeps debt and the operating-line ledger consistent; a
    // fabricated debtCents alone fails the debt/ledger invariant.
    const state: FarmState = borrowOperatingLine(raised, 1_000_000);
    const result = interestAccrualNight(state, nightContext(state));
    const rating = creditRatingFromApplications(
      state.programsState?.applications ?? [],
    );
    const stepUpPts =
      state.programsState?.funds?.['lender_spread_step_up_pts'] ?? 0;
    const packageSpreadPts = lenderLineSpreadPts(
      state.programsState?.funds ?? {},
      state.clock.yearIndex,
    );
    const expectedBps = Math.round(
      (DEFAULT_PRIME_PCT +
        (creditRateSpreadPct(rating === 'D' ? 'C' : rating) +
          stepUpPts +
          packageSpreadPts) *
          lenderStandingTermFactor(state)) *
        100,
    );
    const posting = [...result.ledger.postings]
      .reverse()
      .find((entry) => entry.memo === 'Interest accrual');
    expect(posting).toBeDefined();
    const accrual = posting?.entries.find(
      (entry) =>
        entry.accountId === 'accrued_interest' && entry.direction === 'credit',
    );
    expect(accrual?.amountCents).toBe(
      Math.round((1_000_000 * expectedBps) / (10000 * 365)),
    );
  });
});
