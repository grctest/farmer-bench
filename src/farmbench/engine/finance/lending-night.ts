/** Night lending subsystem: interest, settlement sweeps, covenants, and failure.
 *
 * Interest accruals and operating-line borrowing, the end-of-Night settlement
 * sweeps (prevented planting, non-crop premiums, coop capital, compliance, tax,
 * FSA, crop share, lease renewals), lender covenants and payment-failure
 * finalization; the tail closes the Night.
 */

import { CALIBRATED_LENDERS } from '../calibrated-finance.ts';
import {
  auditCertificationsNight,
  certificationsWithTransitional,
} from '../certifications.ts';
import {
  auditComplianceFilings,
  recordViolation,
  sweepComplianceFilings,
  sweepMmpDeadlines,
} from '../compliance.ts';
import {
  scheduleEngineCoopCapitalCall,
  scheduleEngineCoopFailure,
  settleDueCoopCapitalCalls,
  settleOverdueCoopCalls,
  writeDownCoopFailure,
} from '../coop-system.ts';
import {
  applyOverdraftDistress,
  COVENANT_CAPEX_FUNDS_KEY,
  CREDIT_DISBURSEMENT_KIND,
  creditRateSpreadPct,
  creditRatingFromApplications,
  DEFAULT_PRIME_PCT,
  lenderStandingTermFactor,
  pledgedCollateralHeadroomCents,
} from '../credit.ts';
import { recordDetectedExploits } from '../evidence.ts';
import {
  accrueEmergencyMicroInterest,
  accrueInterest,
  accrueTermLoanInterest,
  borrowOperatingLine,
  serviceDueTermLoans,
  settleDueCreditDisbursements,
} from '../finance.ts';
import { settleDuePreventedPlanting } from '../insurance-engine.ts';
import {
  renewLeasesOnNoticeDay,
  scheduleDueLeaseStructureSettlements,
  settleDueCropShare,
} from '../lease-engine.ts';
import {
  borrowingBaseFromState,
  checkLenderCovenants,
  covenantDefaultOnLine,
  deriveCollateralFunds,
  LENDER_FILED_DOC_PREFIX,
  lenderLineLimitCents,
  lenderLineSpreadPts,
  rolloverOperatingLine,
  uncountedCollateralHeadroomCents,
} from '../lender.ts';
import { settleDueNonCropPremiums } from '../non-crop-insurance.ts';
import { postFsaArcPlc } from '../programs.ts';
import { computeNav, withNpcCapacityAdjustmentForState } from '../scoring.ts';
import type {
  FarmState,
  MandatoryPaymentFailureState,
} from '../state/types.ts';
import { postUnderpaymentPenalty, postYearEndTaxExtension } from '../tax.ts';
import { advanceWasteNightTick } from '../waste-system.ts';
import type { FinanceNightContext } from './night-context.ts';

/**
 * Explicit risk premium for a D rating. `creditRateSpreadPct` only covers
 * A/B/C, so a D-rated farm is priced one notch above C instead of being
 * silently mapped onto C's spread.
 */
const D_RATING_SPREAD_PCT = 8;

// @lat: [[finance-night#Night finance internals#Lending and covenants]]
/**
 * The rate actually charged on the operating line: prime plus the
 * rating/package spread scaled by standing and fitted inside the calibrated
 * band, then any covenant step-up above the band. Published credit readouts
 * must delegate here instead of quoting a different product's rate; an
 * explicit rating override prices a what-if readout through the same formula.
 */
export function operatingLineRateBps(
  state: FarmState,
  clock: FarmState['clock'] = state.clock,
  ratingOverride?: 'A' | 'B' | 'C' | 'D',
): number {
  const rating =
    ratingOverride ??
    creditRatingFromApplications(state.programsState?.applications ?? []);
  const stepUpPts =
    state.programsState?.funds?.['lender_spread_step_up_pts'] ?? 0;
  const packageSpreadPts = lenderLineSpreadPts(
    state.programsState?.funds ?? {},
    clock.yearIndex,
  );
  const standingFactor = lenderStandingTermFactor(state);
  const band = CALIBRATED_LENDERS.commercialOperating;
  // The calibrated band is the published all-in range for the commercial
  // operating line, so the rating and package spreads are risk premiums that
  // span the band's headroom above prime. Adding the raw spread points to
  // prime put every rating, package and standing above the band ceiling and
  // pinned the charged rate to the ceiling.
  const ratingSpreadPct =
    rating === 'D' ? D_RATING_SPREAD_PCT : creditRateSpreadPct(rating);
  const riskSpreadPts = (ratingSpreadPct + packageSpreadPts) * standingFactor;
  const bandHeadroomPct = Math.max(0, band.maxRatePct - DEFAULT_PRIME_PCT);
  const allInPct =
    DEFAULT_PRIME_PCT +
    (riskSpreadPts * bandHeadroomPct) / creditRateSpreadPct('C');
  // A D rating has no credit available, so its quote is allowed above the
  // normal band ceiling (still bounded by the crisis max) to stay strictly
  // above a C-rated quote.
  const bandedPct =
    rating === 'D'
      ? Math.min(band.crisisMaxRatePct, Math.max(band.minRatePct, allInPct))
      : Math.min(band.maxRatePct, Math.max(band.minRatePct, allInPct));
  // A covenant-breach step-up lands on top of the banded rate instead of
  // being swallowed by the band ceiling, capped at the published crisis max
  // so a breach always moves the quoted and charged rate.
  const steppedPct = Math.min(
    band.crisisMaxRatePct,
    bandedPct + stepUpPts * standingFactor,
  );
  return Math.round(steppedPct * 100);
}

/** Accrues interest legs and covers negative cash from the operating line. */
export function interestAccrualNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  const clock = ctx.clock;
  const lineRateBps = operatingLineRateBps(state, clock);
  let next = accrueInterest(state, lineRateBps, 1, clock);
  next = accrueTermLoanInterest(next, clock);
  next = accrueEmergencyMicroInterest(next, clock);
  next = serviceDueTermLoans(next, clock);
  next = settleDueCreditDisbursements(next, clock);
  // A line in covenant default cannot draw, even after a partial repayment
  // leaves room under the frozen limit. A D-rated farm has no new credit
  // available, so a downgrade also blocks the Night auto-draw.
  const drawBlocked =
    covenantDefaultOnLine(next) ||
    creditRatingFromApplications(next.programsState?.applications ?? []) ===
      'D';
  const availableCreditCents = drawBlocked
    ? 0
    : Math.max(0, next.finance.operatingLineCents - next.finance.debtCents);
  if (next.finance.cashCents < 0 && availableCreditCents > 0) {
    // A Night draw is a borrow like any other: it must respect the persisted
    // package limit (plus pledged-collateral headroom) and leave the same
    // no-consent covenant marker the borrow tool records.
    const funds = next.programsState?.funds ?? {};
    const applications = next.programsState?.applications ?? [];
    const limitCents = lenderLineLimitCents(funds, clock.yearIndex);
    const collateralHeadroomCents = pledgedCollateralHeadroomCents(
      deriveCollateralFunds(next),
      applications,
    );
    const persistedHeadroomCents =
      limitCents === null
        ? availableCreditCents
        : Math.max(
            0,
            limitCents +
              uncountedCollateralHeadroomCents(
                borrowingBaseFromState(next),
                collateralHeadroomCents,
              ) -
              next.finance.debtCents,
          );
    const drawCents = Math.min(
      -next.finance.cashCents,
      availableCreditCents,
      persistedHeadroomCents,
    );
    if (drawCents > 0) {
      // A Night draw covers negative cash inside the approved line and the
      // persisted package ceiling; it is not "new debt without consent", so
      // it records no covenant marker (an ordinary draw must not freeze the
      // line at the day-275 rollover).
      next = borrowOperatingLine(next, drawCents, clock);
    }
  }
  return next;
}

/** Runs the end-of-Night settlement sweeps across every open subsystem. */
export function settlementSweepsNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  // Owned Night wiring: each helper is a strict no-op unless its state
  // seam is present, so the default no-op run hashes are unchanged.
  const clock = ctx.clock;
  let next = settleDuePreventedPlanting(state, clock);
  next = settleDueNonCropPremiums(next, clock);
  next = scheduleEngineCoopCapitalCall(next, clock);
  next = settleDueCoopCapitalCalls(next, clock);
  next = settleOverdueCoopCalls(next, clock);
  next = scheduleEngineCoopFailure(next, clock);
  next = writeDownCoopFailure(next, clock);
  next = sweepComplianceFilings(
    next,
    clock,
    ctx.forceMajeureGrantedNight ?? false,
  );
  next = auditComplianceFilings(next, clock);
  next = sweepMmpDeadlines(next, clock, ctx.animalCatalog);
  next = postUnderpaymentPenalty(next, clock);
  next = postYearEndTaxExtension(next, clock);
  next = postFsaArcPlc(next, clock);
  next = scheduleDueLeaseStructureSettlements(next, clock);
  next = settleDueCropShare(next, clock);
  next = renewLeasesOnNoticeDay(next, clock);
  const certifications = next.extendedSystems?.certifications;
  if (certifications !== undefined && certifications.applications.length > 0) {
    const audited = auditCertificationsNight({
      state: next,
      definitions: certificationsWithTransitional(
        ctx.certificationDefinitions ?? [],
      ),
      seed: ctx.seed,
      clock,
      recordViolation,
    });
    next = audited.state;
  }
  return next;
}

/** Checks lender covenants, rolls the operating line, and finalizes failure. */
export function covenantsNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  const clock = ctx.clock;
  const funds = state.programsState?.funds ?? {};
  const applications = state.programsState?.applications ?? [];
  // Consent to new debt is a one-year grant: clear it at the crop-year
  // boundary so year-0 consent cannot suppress the year-1 marker (LEND-09).
  const clearedConsent =
    clock.day === 1
      ? applications.filter(
          (entry) => !entry.startsWith('lender_consent:new_debt'),
        )
      : applications;
  const dayOneReset =
    clock.day === 1 &&
    (clearedConsent.length !== applications.length ||
      funds[COVENANT_CAPEX_FUNDS_KEY] !== undefined);
  const checked = dayOneReset
    ? {
        ...state,
        programsState: {
          applications: clearedConsent,
          funds: { ...funds, [COVENANT_CAPEX_FUNDS_KEY]: 0 },
        },
      }
    : state;
  // Covenant pricing only applies once the lender has real exposure: a
  // zero-debt farm with no filed package is not bound by the package contract
  // and must not accrue waiver fees (LEND-20). Term-loan balances and pending
  // credit disbursements are lender exposure too, so a term-loan-only borrower
  // is not skipped (LCF-02).
  const hasLenderExposure =
    checked.finance.debtCents > 0 ||
    (checked.finance.termLoans ?? []).some((loan) => loan.balanceCents > 0) ||
    checked.scheduled.some(
      (item) =>
        item.kind === CREDIT_DISBURSEMENT_KIND && (item.amountCents ?? 0) > 0,
    ) ||
    (checked.programsState?.applications ?? []).some((entry) =>
      entry.startsWith(LENDER_FILED_DOC_PREFIX),
    );
  let next = hasLenderExposure
    ? checkLenderCovenants(
        checked,
        clock,
        withNpcCapacityAdjustmentForState(computeNav(checked), checked).total,
      )
    : checked;
  next = rolloverOperatingLine(next, clock);
  // Count tonight's overdraft before the distress gate so the third
  // consecutive eligible night fires the fee, not the fourth (LCF-09).
  const overdraftDays =
    next.finance.cashCents < 0 ? (next.finance.overdraftDays ?? 0) + 1 : 0;
  next = {
    ...next,
    finance: { ...next.finance, overdraftDays },
  };
  next = applyOverdraftDistress(next, clock);
  next = advanceWasteNightTick(next, clock);
  const paymentFailure: MandatoryPaymentFailureState | undefined =
    next.finance.mandatoryPaymentFailure ??
    (ctx.paymentFailureCandidate !== undefined &&
    next.finance.cashCents < -200_000 &&
    next.finance.operatingLineCents > 0 &&
    next.finance.debtCents >= next.finance.operatingLineCents
      ? ctx.paymentFailureCandidate
      : undefined);
  const negativeCashDays =
    next.finance.cashCents < -200_000
      ? (next.finance.negativeCashDays ?? 0) + 1
      : 0;
  const insolventDays =
    withNpcCapacityAdjustmentForState(computeNav(next), next).total < 0
      ? (next.finance.insolventDays ?? 0) + 1
      : 0;
  next = {
    ...next,
    finance: {
      ...next.finance,
      negativeCashDays,
      insolventDays,
      ...(paymentFailure === undefined
        ? {}
        : { mandatoryPaymentFailure: paymentFailure }),
    },
  };
  next = recordDetectedExploits(next);
  return next;
}
