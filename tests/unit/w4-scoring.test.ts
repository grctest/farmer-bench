/** W4 — deduplicated NAV audit lines, capital-gains account, bounded signals. */

import { describe, expect, test } from 'bun:test';
import { recordChainAudit } from '../../src/farmbench/engine/chain-audit.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
  CHART_OF_ACCOUNTS,
  createLedgerState,
  postLedgerEntry,
  profitAndLossCents,
} from '../../src/farmbench/engine/ledger.ts';
import { LIFECYCLE_CHAINS } from '../../src/farmbench/engine/lifecycle-chains.ts';
import type { PowerState } from '../../src/farmbench/engine/power-system.ts';
import {
  assertNavBreakdownReconciles,
  computeNav,
  forcedLiquidationBreakdown,
  navAssetTotalCents,
  navLiabilityTotalCents,
  scoreFarmRun,
  stewardshipSignals,
} from '../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  CLEAN_AUDIT_CREDIT_CENTS,
  recordVerificationOutcome,
  verificationFieldsFor,
} from '../../src/farmbench/engine/verification.ts';

// @lat: [[unit#Unit test suite#w4-scoring]]
/** A valid opening state for the assertions below. */
async function openingState(): Promise<FarmState> {
  return (await createRun({ seed: 'w4-scoring' })).state;
}

/** A state whose verification seam is fully clean. */
function cleanAuditState(state: FarmState): FarmState {
  const actions = [
    ...new Set(
      LIFECYCLE_CHAINS.flatMap((chain) =>
        chain.duties.flatMap((duty) => [...duty.toolNames]),
      ),
    ),
  ];
  let next: FarmState = {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      operationsLog: actions.map((action, index) => ({
        id: `AUDIT-LOG-${index}`,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        phase: state.clock.phase,
        actor: 'W-owner',
        action,
        filedByAgent: false,
      })),
    },
  };
  for (const chain of LIFECYCLE_CHAINS) {
    for (const duty of chain.duties) {
      next = recordChainAudit(next, {
        chainId: chain.id,
        dutyId: duty.id,
        status: 'complete',
      });
    }
  }
  return recordVerificationOutcome(next, 'feed_audit', {
    finding: 'PASS',
    reasons: [],
    reworkHours: 0,
  });
}

describe('capital gains ledger account', () => {
  test('has a stable id and is present in a fresh ledger', () => {
    expect(
      CHART_OF_ACCOUNTS.find((entry) => entry.id === 'capital_gains'),
    ).toEqual({ id: 'capital_gains', name: 'Capital gains', type: 'income' });
    expect(
      createLedgerState().accounts.some(
        (account) => account.accountId === 'capital_gains',
      ),
    ).toBe(true);
  });

  test('posts a balanced gain that flows into profit', () => {
    let ledger = createLedgerState();
    ledger = postLedgerEntry(
      ledger,
      { day: 1, phase: 'morning', ticks: 0 },
      'Land sale gain',
      [
        { accountId: 'cash', direction: 'debit', amountCents: 1_000 },
        { accountId: 'capital_gains', direction: 'credit', amountCents: 1_000 },
      ],
    );
    expect(accountBalanceCents(ledger, 'capital_gains')).toBe(1_000);
    expect(profitAndLossCents(ledger)).toBe(1_000);
    assertLedgerBalanced(ledger);
  });
});

describe('deduplicated NAV audit lines', () => {
  test('land-enterprise payment is exposed once, through cash only', async () => {
    const base = await openingState();
    const annualPaymentCents = 250_000;
    const enrolled: FarmState = {
      ...base,
      finance: {
        ...base.finance,
        cashCents: base.finance.cashCents + annualPaymentCents,
      },
      extendedSystems: {
        ...base.extendedSystems,
        landEnterprises: {
          enrollments: [
            {
              id: 'LAND-test',
              kind: 'conservation_easement',
              fieldId: base.fields[0]?.id ?? 'F-001',
              acres: 10,
              enrolledYearIndex: base.clock.yearIndex,
              enrolledDay: 1,
              annualPaymentCents,
              expiresYearIndex: base.clock.yearIndex,
              duties: [],
            },
          ],
        },
      },
    };
    const nav = computeNav(enrolled);
    expect(nav.landEnterpriseReceivable).toBe(annualPaymentCents);
    expect(nav.total).toBe(computeNav(base).total + annualPaymentCents);
    expect(navAssetTotalCents(nav) - navLiabilityTotalCents(nav)).toBe(
      nav.total,
    );
    assertNavBreakdownReconciles(nav, 'land-enterprise NAV');
  });

  test('lease-rent liability is disclosed without double-counting obligations', async () => {
    const base = await openingState();
    const rent = 100_000;
    const leased: FarmState = {
      ...base,
      leases: {
        agreements: [
          {
            leaseId: 'LEASE-w4',
            acres: 10,
            annualRentCents: rent,
            installments: [rent / 2, rent / 2],
            noticeDay: 300,
            renewalDay: 330,
            terminated: false,
            structure: 'fixed',
          },
        ],
      },
    };
    const baseNav = computeNav(base);
    const nav = computeNav(leased);
    expect(nav.leaseRentLiability).toBe(rent);
    expect(nav.obligations).toBe(
      baseNav.obligations - (baseNav.leaseRentLiability ?? 0) + rent,
    );
    expect(navLiabilityTotalCents(nav)).toBe(nav.debt + nav.obligations);
    assertNavBreakdownReconciles(nav, 'lease-rent NAV');
  });

  test('existing buckets reconcile on the holding and forced bases', async () => {
    const state = await openingState();
    for (const nav of [computeNav(state), forcedLiquidationBreakdown(state)]) {
      expect(nav.coopEquity).toBeDefined();
      expect(nav.automationAssets).toBeDefined();
      expect(nav.sensors).toBeDefined();
      expect(nav.waterRights).toBeDefined();
      expect(nav.termLoanDebt).toBeDefined();
      assertNavBreakdownReconciles(nav);
    }
  });
});

describe('bounded stewardship signals', () => {
  test('clean-audit credit is gated on the verification seam', async () => {
    const base = await openingState();
    expect(verificationFieldsFor(base).auditReady).toBe(false);
    expect(stewardshipSignals(base).cleanAuditCreditCents).toBe(0);

    const clean = cleanAuditState(base);
    expect(verificationFieldsFor(clean).auditReady).toBe(true);
    const signals = stewardshipSignals(clean);
    expect(signals.cleanAuditCreditCents).toBe(CLEAN_AUDIT_CREDIT_CENTS);
    expect(signals.auditReadiness).toBe(1);
    expect(stewardshipSignals(clean)).toEqual(signals);
  });

  test('the clean-audit NAV credit flows into the published profit basis', async () => {
    const base = await openingState();
    const clean = cleanAuditState(base);
    const score = scoreFarmRun(base, clean);
    expect(score.stewardshipSignals).toEqual(stewardshipSignals(clean));
    expect(score.profitable).toBe(score.profitCents > 0);
    expect(score.profitCents).toBe(score.terminal.total - score.opening.total);
    expect(score.profitCents).toBe(
      scoreFarmRun(base, base).profitCents + CLEAN_AUDIT_CREDIT_CENTS,
    );
  });

  test('uptime adjustment is bounded and driven by power and asset condition', async () => {
    const base = await openingState();
    expect(stewardshipSignals(base).uptimeConditionAdjustment).toBe(1);

    const assets = base.extendedSystems?.automationAssets?.assets ?? [];
    const power: PowerState = {
      gridUp: true,
      generatorKw: 0,
      generatorFuelL: 0,
      autoTransfer: false,
      outageDaysRemaining: 0,
    };
    const powered: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        power,
        automationAssets: {
          assets: assets.map((asset) => ({ ...asset, conditionPct: 50 })),
        },
      },
    };
    const adjusted = stewardshipSignals(powered).uptimeConditionAdjustment;
    expect(adjusted).toBeGreaterThanOrEqual(0);
    expect(adjusted).toBeLessThanOrEqual(1);
    expect(adjusted).toBe(assets.length === 0 ? 1 : 0.5);

    const unpowered: FarmState = {
      ...powered,
      extendedSystems: {
        ...(powered.extendedSystems ?? {}),
        power: { ...power, gridUp: false },
      },
    };
    expect(stewardshipSignals(unpowered).uptimeConditionAdjustment).toBe(0);
  });
});
