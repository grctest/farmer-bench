/** Night tax-audit subsystem: resolves the force-majeure waiver into the
 * context and runs the once-per-year audit comparing filed income against
 * ledger-measured cash income. Deterministic by design. */
import { PHASES_PER_DAY, TICKS_PER_CROP_YEAR } from '../../core/calendar.ts';
import { nightForceMajeureGranted } from '../compliance.ts';
import { applyEffects } from '../effects.ts';
import type { FarmState } from '../state/types.ts';
import {
  estimatedTaxDue,
  TAX_FILED_PREFIX,
  taxElectionState,
  taxYearIncomeCents,
  unsupportedDeductionAssessmentCents,
} from '../tax.ts';
import type { FinanceNightContext } from './night-context.ts';

// @lat: [[finance-night#Night finance internals#Tax and obligations]]
/** Resolves the force-majeure waiver and runs the annual tax audit. */
export function taxAuditNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  // Force-majeure for the Night: a granted filing waives the tax audit below
  // and extends compliance deadlines in the sweeper. Distinct from
  // forceMajeureEligible (programs.ts, zero-trafficability filing) and
  // forceMajeureClaimStatus (marketing-contracts.ts, delivery relief).
  const clock = ctx.clock;
  const forceMajeureGrantedNight = nightForceMajeureGranted(state);
  ctx.forceMajeureGrantedNight = forceMajeureGrantedNight;
  let next = state;

  // Seeded-free tax audit: once per year after day 300, compare filed income
  // against ledger-measured cash income. Underreporting by 30%+ (on $5k+
  // income) triggers back tax plus a 25% penalty; deterministic by design. A
  // granted force-majeure filing waives the assessment for the year.
  if (clock.day >= 300) {
    const filed = next.finance.taxLastFiled;
    if (
      filed !== undefined &&
      filed.yearIndex === clock.yearIndex &&
      next.finance.taxAuditedYear !== clock.yearIndex
    ) {
      // Compare against income as of the filing day: sales booked after the
      // return was filed are not under-reporting.
      const filingTick = Math.min(
        clock.ticks,
        clock.yearIndex * TICKS_PER_CROP_YEAR +
          (filed.day - 1) * PHASES_PER_DAY,
      );
      const measuredCents = taxYearIncomeCents({ ...next, clock }, filingTick);
      const filedMarker = [...(next.programsState?.applications ?? [])]
        .reverse()
        .find(
          (entry) =>
            entry.startsWith(TAX_FILED_PREFIX) &&
            entry.split(':')[1] === String(clock.yearIndex),
        );
      const filedParts = filedMarker?.split(':') ?? [];
      // The filing marker stores the supported deduction at index 3 and, on
      // newer returns, the caller's claimed deduction at index 5. Fall back to
      // the supported figure for legacy markers.
      const claimedDeductionsCents =
        filedMarker === undefined ? 0 : Number(filedParts[5] ?? filedParts[3]);
      const election = taxElectionState(next);
      const supportedCeilingCents =
        election.prepaidInputCapCents +
        election.depreciationCents +
        election.expensingDeductionCents;
      const claimedUnsupportedCents =
        Number.isFinite(claimedDeductionsCents) &&
        claimedDeductionsCents > supportedCeilingCents
          ? claimedDeductionsCents - supportedCeilingCents
          : 0;
      const alreadyAssessedUnsupportedCents = (
        next.programsState?.applications ?? []
      ).reduce((total, entry) => {
        if (!entry.startsWith('tax_unsupported_deduction:')) return total;
        const parts = entry.split(':');
        if (parts[1] !== String(clock.yearIndex)) return total;
        const amount = Number(parts[3]);
        return Number.isSafeInteger(amount) && amount > 0
          ? total + amount
          : total;
      }, 0);
      const unsupportedDeductionsCents = Math.max(
        0,
        claimedUnsupportedCents - alreadyAssessedUnsupportedCents,
      );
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
