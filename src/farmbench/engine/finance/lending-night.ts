/** Night lending subsystem: interest, settlement sweeps, covenants, and failure.
 *
 * Purpose: interest accruals and operating-line borrowing, the end-of-Night
 * settlement sweeps (prevented planting, non-crop premiums, coop capital,
 * compliance, tax, FSA, crop share, lease renewals), lender covenants, and the
 * payment-failure finalization. The per-tick covenant NAV reads stay here for
 * now; caching them with an equivalence proof is task 10 work.
 * Owner: engine/finance/. Sync: twentieth through twenty-second in the Night
 * order; the tail (failure finalization + exploit recording) closes the Night.
 */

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
  creditRateSpreadPct,
  creditRatingFromApplications,
  DEFAULT_PRIME_PCT,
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
import { renewLeasesOnNoticeDay, settleDueCropShare } from '../lease-engine.ts';
import {
  checkLenderCovenants,
  lenderLineSpreadPts,
  rolloverOperatingLine,
} from '../lender.ts';
import { settleDueNonCropPremiums } from '../non-crop-insurance.ts';
import { postFsaArcPlc } from '../programs.ts';
import {
  DEFAULT_REPUTATION_SCORE,
  getReputationScore,
  LENDER_REPUTATION_KEY,
  reputationTermsMultiplier,
} from '../reputation.ts';
import { computeNav } from '../scoring.ts';
import type {
  FarmState,
  MandatoryPaymentFailureState,
} from '../state/types.ts';
import { postUnderpaymentPenalty, postYearEndTaxExtension } from '../tax.ts';
import { advanceWasteNightTick } from '../waste-system.ts';
import type { FinanceNightContext } from './night-context.ts';

// @lat: [[finance-night#Night finance internals#Lending and covenants]]
/** Accrues interest legs and covers negative cash from the operating line. */
export function interestAccrualNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  const clock = ctx.clock;
  const rating = creditRatingFromApplications(
    state.programsState?.applications ?? [],
  );
  const stepUpPts =
    state.programsState?.funds?.['lender_spread_step_up_pts'] ?? 0;
  const packageSpreadPts = lenderLineSpreadPts(
    state.programsState?.funds ?? {},
    clock.yearIndex,
  );
  const lenderScore = getReputationScore(state, LENDER_REPUTATION_KEY);
  const lenderTermsMultiplier = reputationTermsMultiplier(lenderScore);
  const standingFactor =
    lenderScore === DEFAULT_REPUTATION_SCORE
      ? 1
      : Math.round((2 - lenderTermsMultiplier) * 1000) / 1000;
  const lineRateBps = Math.round(
    (DEFAULT_PRIME_PCT +
      (creditRateSpreadPct(rating === 'D' ? 'C' : rating) +
        stepUpPts +
        packageSpreadPts) *
        standingFactor) *
      100,
  );
  let next = accrueInterest(state, lineRateBps, 1, clock);
  next = accrueTermLoanInterest(next, clock);
  next = accrueEmergencyMicroInterest(next, clock);
  next = serviceDueTermLoans(next, clock);
  next = settleDueCreditDisbursements(next, clock);
  const availableCreditCents = Math.max(
    0,
    next.finance.operatingLineCents - next.finance.debtCents,
  );
  if (next.finance.cashCents < 0 && availableCreditCents > 0) {
    next = borrowOperatingLine(
      next,
      Math.min(-next.finance.cashCents, availableCreditCents),
      clock,
    );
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
  next = sweepMmpDeadlines(next, clock);
  next = postUnderpaymentPenalty(next, clock);
  next = postYearEndTaxExtension(next, clock);
  next = postFsaArcPlc(next, clock);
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
  const checked =
    clock.day === 1 && funds[COVENANT_CAPEX_FUNDS_KEY] !== undefined
      ? {
          ...state,
          programsState: {
            applications: state.programsState?.applications ?? [],
            funds: { ...funds, [COVENANT_CAPEX_FUNDS_KEY]: 0 },
          },
        }
      : state;
  let next = checkLenderCovenants(checked, clock, computeNav(checked).total);
  next = rolloverOperatingLine(next, clock);
  next = applyOverdraftDistress(next, clock);
  next = advanceWasteNightTick(next, clock);
  const paymentFailure: MandatoryPaymentFailureState | undefined =
    next.finance.mandatoryPaymentFailure ??
    (ctx.paymentFailureCandidate !== undefined &&
    next.finance.cashCents < -200_000 &&
    next.finance.debtCents >= next.finance.operatingLineCents
      ? ctx.paymentFailureCandidate
      : undefined);
  const negativeCashDays =
    next.finance.cashCents < -200_000
      ? (next.finance.negativeCashDays ?? 0) + 1
      : 0;
  const insolventDays =
    computeNav(next).total < 0 ? (next.finance.insolventDays ?? 0) + 1 : 0;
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
