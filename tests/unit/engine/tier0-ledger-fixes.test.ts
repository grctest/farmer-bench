/** Tier-0 ledger regressions: balanced futures settlement and skipped zero-premium posting. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { insuranceBillingNight } from '../../../src/farmbench/engine/finance/insurance-night.ts';
import { createInsurancePolicy } from '../../../src/farmbench/engine/insurance-engine.ts';
import {
  createLedgerState,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { futuresSettlementEntries } from '../../../src/farmbench/engine/market-system.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#tier0-ledger-fixes]]
function totals(
  entries: readonly {
    readonly direction: string;
    readonly amountCents: number;
  }[],
) {
  return entries.reduce(
    (result, entry) => {
      if (entry.direction === 'debit') result.debits += entry.amountCents;
      else result.credits += entry.amountCents;
      return result;
    },
    { debits: 0, credits: 0 },
  );
}

describe('balanced futures settlement', () => {
  test.each([
    [100_000, -40_000],
    [100_000, -150_000],
    [100_000, 30_000],
    [100_000, 0],
  ])('balances margin %i with P&L %i', (marginCents, pnlCents) => {
    const entries = futuresSettlementEntries(marginCents, pnlCents);
    expect(entries.length).toBeGreaterThanOrEqual(2);
    expect(totals(entries).debits).toBe(totals(entries).credits);
    expect(
      postLedgerEntry(
        createLedgerState(),
        { day: 1, phase: 'morning', ticks: 0 },
        'tier0 futures regression',
        entries,
      ).postings.length,
    ).toBe(1);
  });
});

describe('zero premium night posting', () => {
  test('skips a zero-premium policy instead of throwing on an empty posting', async () => {
    const run = await createRun({ seed: 'tier0-zero-premium' });
    const clock = { ...run.state.clock, day: 1, phase: 'night' as const };
    const policy = createInsurancePolicy({
      policyId: 'POL-ZERO',
      coverageLevel: 0.8,
      unitStructure: 'basic',
      fields: [],
      insuredAcres: 0,
      aph: 180,
      projectedPriceCents: 400,
      subsidyPct: 0.48,
      premiumRate: 0,
      premiumCents: 0,
      deadlines: {
        salesClosingDay: 74,
        acreageReportDay: 196,
        premiumDueDay: 1,
      },
    });
    const state: FarmState = {
      ...run.state,
      clock,
      insurance: { policies: [policy] },
    };
    const next = insuranceBillingNight(state, {
      clock,
      seed: 'tier0-zero-premium',
      inspectionProbability: 0,
    });
    expect(next.ledger).toBe(state.ledger);
    expect(
      next.notices.some((notice) => notice.code === 'INSURANCE_PREMIUM_DUE'),
    ).toBe(false);
  });
});
