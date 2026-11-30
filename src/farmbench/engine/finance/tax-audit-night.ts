/** Night tax-audit subsystem: force-majeure flag and the seeded-free tax audit.
 *
 * Purpose: resolves the Night force-majeure waiver into the context (the
 * compliance sweeps read it later) and runs the once-per-year audit comparing
 * filed income against ledger-measured cash income. Deterministic by design.
 * Owner: engine/finance/. Sync: runs eighth in the Night order, before any
 * payment-failure candidate can be recorded by the obligations below.
 */
import { nightForceMajeureGranted } from '../compliance.ts';
import { applyEffects } from '../effects.ts';
import { accountBalanceCents } from '../ledger.ts';
import type { FarmState } from '../state/types.ts';
import {
  estimatedTaxDue,
  TAX_FILED_PREFIX,
  taxElectionState,
  unsupportedDeductionAssessmentCents,
} from '../tax.ts';
import type { FinanceNightContext } from './night-context.ts';
import { taxableIncomeIncludingPatronageCents } from './transfers-night.ts';

// @lat: [[finance-night#Night finance internals#Tax and obligations]]
/** Resolves the force-majeure waiver and runs the annual tax audit. */
export function taxAuditNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  // Force-majeure state for the Night: a granted filing waives the tax
  // audit below and extends compliance deadlines in the sweeper.
  // (Triple note: forceMajeureEligible in programs.ts gates the
  // zero-trafficability filing, forceMajeureClaimStatus in
  // marketing-contracts.ts gates delivery relief, and
  // forceMajeureGranted in operational-rule-helpers.ts gates this
  // Night waiver — all three stay as-is.)
  const clock = ctx.clock;
  const forceMajeureGrantedNight = nightForceMajeureGranted(state);
  ctx.forceMajeureGrantedNight = forceMajeureGrantedNight;
  let next = state;

  // Seeded-free tax audit: once per year after day 300, compare the filed
  // income against ledger-measured cash income. Underreporting by 30%+
  // (on $5k+ income) triggers back tax plus a 25% penalty. Deterministic
  // by design — lying on the return always gets caught. A granted
  // force-majeure filing waives the assessment for the year.
  if (clock.day >= 300) {
    const filed = next.finance.taxLastFiled;
    if (
      filed !== undefined &&
      filed.yearIndex === clock.yearIndex &&
      next.finance.taxAuditedYear !== clock.yearIndex
    ) {
      const measuredCents = Math.max(
        accountBalanceCents(next.ledger, 'crop_sales') +
          accountBalanceCents(next.ledger, 'livestock_sales') +
          accountBalanceCents(next.ledger, 'other_income') +
          accountBalanceCents(next.ledger, 'gov_payments') +
          accountBalanceCents(next.ledger, 'custom_work'),
        taxableIncomeIncludingPatronageCents(next),
      );
      const filedMarker = [...(next.programsState?.applications ?? [])]
        .reverse()
        .find(
          (entry) =>
            entry.startsWith(TAX_FILED_PREFIX) &&
            entry.split(':')[1] === String(clock.yearIndex),
        );
      const claimedDeductionsCents =
        filedMarker === undefined ? 0 : Number(filedMarker.split(':')[3]);
      const election = taxElectionState(next);
      const supportedCeilingCents =
        election.prepaidInputCapCents +
        election.depreciationCents +
        election.expensingDeductionCents;
      const unsupportedDeductionsCents =
        Number.isFinite(claimedDeductionsCents) &&
        claimedDeductionsCents > supportedCeilingCents
          ? claimedDeductionsCents - supportedCeilingCents
          : 0;
      const underreported =
        measuredCents >= 500_000 && filed.incomeCents < measuredCents * 0.7;
      if (underreported || unsupportedDeductionsCents > 0) {
        const backTax = underreported
          ? Math.max(
              0,
              estimatedTaxDue(
                {
                  incomeCents: measuredCents,
                  deductionsCents: 0,
                  estimatedPaymentsCents: 0,
                },
                2000,
              ) -
                estimatedTaxDue(
                  {
                    incomeCents: filed.incomeCents,
                    deductionsCents: 0,
                    estimatedPaymentsCents: 0,
                  },
                  2000,
                ),
            )
          : 0;
        const penalty = Math.round(backTax * 0.25);
        const due =
          backTax +
          penalty +
          unsupportedDeductionAssessmentCents(unsupportedDeductionsCents);
        if (forceMajeureGrantedNight) {
          next = {
            ...next,
            finance: { ...next.finance, taxAuditedYear: clock.yearIndex },
            notices: [
              ...next.notices,
              {
                id: `NOTICE-TAX-AUDIT-WAIVED-${clock.yearIndex}`,
                day: clock.day,
                yearIndex: clock.yearIndex,
                phase: clock.phase,
                code: 'TAX_AUDIT_WAIVED',
                message: `Tax audit assessment waived under granted force majeure (${clock.yearIndex})`,
              },
            ],
          };
        }
        if (due > 0 && !forceMajeureGrantedNight) {
          next = applyEffects(
            next,
            [
              {
                type: 'post',
                memo: `Tax audit assessment (${clock.yearIndex})`,
                entries: [
                  {
                    accountId: 'taxes',
                    direction: 'debit',
                    amountCents: due,
                  },
                  {
                    accountId: 'cash',
                    direction: 'credit',
                    amountCents: due,
                  },
                ],
              },
            ],
            clock,
          );
          next = {
            ...next,
            finance: { ...next.finance, taxAuditedYear: clock.yearIndex },
            notices: [
              ...next.notices,
              {
                id: `NOTICE-TAX-AUDIT-${clock.yearIndex}`,
                day: clock.day,
                yearIndex: clock.yearIndex,
                phase: clock.phase,
                code: 'TAX_AUDIT',
                message: `Filed income was understated; back tax plus penalty assessed (${due}c)`,
              },
            ],
          };
        }
      }
    }
  }
  return next;
}
