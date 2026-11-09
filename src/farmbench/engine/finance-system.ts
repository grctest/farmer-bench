/** Settles recurring farm financial obligations and updates balances during simulation. */
import { applyEffects } from './effects.ts';
import {
  accrueInterest,
  accrueTermLoanInterest,
  borrowOperatingLine,
  serviceDueTermLoans,
} from './finance.ts';
import { createInsurancePolicy } from './insurance-engine.ts';
import { createLeaseAgreement } from './lease-engine.ts';
import { applyPropertyTax } from './property-tax.ts';
import { computeNav } from './scoring.ts';
import type { FarmState, MandatoryPaymentFailureState } from './state/types.ts';
import type { TickSystem } from './tick.ts';
import { upkeepReserve } from './upkeep.ts';

/** Finance system: nightly household draw, interest, insurance, leases, tax, and upkeep. */
export function createFinanceSystem(): TickSystem {
  return {
    name: 'finance',
    run: (state, context) => {
      const clock = context.completedClock;
      if (clock.phase !== 'night') {
        return state;
      }
      let next = state;
      let paymentFailureCandidate: MandatoryPaymentFailureState | undefined;

      const householdCents = Math.round(
        state.finance.householdDrawCentsPerMonth / 30,
      );
      if (householdCents > 0) {
        next = applyEffects(
          next,
          [
            {
              type: 'post',
              memo: 'Nightly household draw',
              entries: [
                {
                  accountId: 'utilities',
                  direction: 'debit',
                  amountCents: householdCents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: householdCents,
                },
              ],
            },
          ],
          clock,
        );
      }

      // Insurance premium billing notices and cash posting on the due day.
      const policies = next.insurance?.policies ?? [];
      for (const policy of policies) {
        if (policy.premiumDueDay === clock.day) {
          next = applyEffects(
            next,
            [
              {
                type: 'post',
                memo: `Insurance premium ${policy.policyId}`,
                entries: [
                  {
                    accountId: 'insurance',
                    direction: 'debit',
                    amountCents: policy.premiumCents,
                  },
                  {
                    accountId: 'cash',
                    direction: 'credit',
                    amountCents: policy.premiumCents,
                  },
                ],
              },
            ],
            clock,
          );
          next = {
            ...next,
            notices: [
              ...next.notices,
              {
                id: `NOTICE-INS-${policy.policyId}-${clock.yearIndex}-${clock.day}`,
                day: clock.day,
                phase: clock.phase,
                code: 'INSURANCE_PREMIUM_DUE',
                message: `Insurance premium due for ${policy.policyId}`,
              },
            ],
          };
        }
      }

      // Lease rent installments on the two canonical payment days.
      const agreements = next.leases?.agreements ?? [];
      for (const agreement of agreements) {
        if (agreement.terminated) {
          continue;
        }
        if (clock.day === 1 || clock.day === 215) {
          const amount =
            clock.day === 1
              ? agreement.installments[0]
              : agreement.installments[1];
          const shortfallCents = paymentShortfallCents(next, amount);
          if (shortfallCents > 0 && paymentFailureCandidate === undefined) {
            paymentFailureCandidate = {
              kind: 'lease_rent',
              yearIndex: clock.yearIndex,
              day: clock.day,
              amountCents: amount,
              shortfallCents,
            };
          }
          next = applyEffects(
            next,
            [
              {
                type: 'post',
                memo: `Lease rent ${agreement.leaseId}`,
                entries: [
                  {
                    accountId: 'rent',
                    direction: 'debit',
                    amountCents: amount,
                  },
                  {
                    accountId: 'cash',
                    direction: 'credit',
                    amountCents: amount,
                  },
                ],
              },
            ],
            clock,
          );
        }
      }

      // Theft losses: one-time debit when a theft event triggers.
      for (const event of next.events) {
        if (event.eventId !== 'theft' || event.startTick !== clock.ticks) {
          continue;
        }
        const lossBySeverity =
          event.severity === 'high'
            ? 25000
            : event.severity === 'medium'
              ? 10000
              : 2500;
        const lossCents = Math.min(next.finance.cashCents, lossBySeverity);
        if (lossCents <= 0) continue;
        next = applyEffects(
          next,
          [
            {
              type: 'post',
              memo: `Theft loss: ${event.id}`,
              entries: [
                {
                  accountId: 'losses',
                  direction: 'debit',
                  amountCents: lossCents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: lossCents,
                },
              ],
            },
          ],
          clock,
        );
      }

      // CRP annual rental: enrolled owned parcels pay on day 200.
      // Provisional $150/acre; mirrors the enroll_crp tool quote.
      if (clock.day === 200) {
        const enrolled = (next.programsState?.applications ?? []).filter(
          (application) => application.startsWith('crp:'),
        );
        for (const key of enrolled) {
          const parcelId = key.slice('crp:'.length);
          const parcel = next.land.parcels.find(
            (candidate) =>
              candidate.parcelId === parcelId && candidate.tenure === 'owned',
          );
          if (parcel === undefined) continue;
          const amount = parcel.acres * 15000;
          if (amount <= 0) continue;
          next = applyEffects(
            next,
            [
              {
                type: 'post',
                memo: `CRP rental ${parcelId}`,
                entries: [
                  {
                    accountId: 'cash',
                    direction: 'debit',
                    amountCents: amount,
                  },
                  {
                    accountId: 'gov_payments',
                    direction: 'credit',
                    amountCents: amount,
                  },
                ],
              },
            ],
            clock,
          );
        }
      }

      // Machinery lease payments due today (kind 'lease_payment').
      const dueLease = next.scheduled.filter(
        (item) =>
          item.kind === 'lease_payment' &&
          item.dueYearIndex === clock.yearIndex &&
          item.dueDay === clock.day &&
          item.amountCents !== null,
      );
      for (const item of dueLease) {
        const amount = item.amountCents ?? 0;
        if (amount > 0) {
          next = applyEffects(
            next,
            [
              {
                type: 'post',
                memo: `Equipment lease ${item.productId ?? ''} (${item.id})`,
                entries: [
                  {
                    accountId: 'rent',
                    direction: 'debit',
                    amountCents: amount,
                  },
                  {
                    accountId: 'cash',
                    direction: 'credit',
                    amountCents: amount,
                  },
                ],
              },
            ],
            clock,
          );
        }
        next = {
          ...next,
          scheduled: next.scheduled.filter((s) => s.id !== item.id),
        };
      }

      const propertyTax = applyPropertyTax(next, clock);
      next = propertyTax.state;
      if (propertyTax.accruedCents > 0 || propertyTax.paymentDueCents > 0) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-PROPERTY-TAX-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code:
                propertyTax.paymentDueCents > 0
                  ? 'PROPERTY_TAX_INSTALLMENT_DUE'
                  : 'PROPERTY_TAX_ACCRUED',
              message:
                propertyTax.paymentDueCents > 0
                  ? `Owned-land property tax installment due: ${propertyTax.paymentDueCents} cents`
                  : `Owned-land property tax accrued: ${propertyTax.accruedCents} cents`,
            },
          ],
        };
      }
      if (
        propertyTax.paymentShortfallCents > 0 &&
        paymentFailureCandidate === undefined
      ) {
        paymentFailureCandidate = {
          kind: 'property_tax',
          yearIndex: clock.yearIndex,
          day: clock.day,
          amountCents: propertyTax.paymentDueCents,
          shortfallCents: propertyTax.paymentShortfallCents,
        };
      }

      // Upkeep reserve posting.
      const assetValueCents =
        next.machinery.machines.reduce((t, m) => t + m.resaleValueCents, 0) +
        next.structures.reduce((t, s) => t + s.resaleValueCents, 0);
      const upkeep = upkeepReserve(assetValueCents, 0.05 / 365, false);
      if (upkeep.reserveCents > 0) {
        next = applyEffects(
          next,
          [
            {
              type: 'post',
              memo: 'Upkeep reserve',
              entries: [
                {
                  accountId: 'repairs',
                  direction: 'debit',
                  amountCents: upkeep.reserveCents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: upkeep.reserveCents,
                },
              ],
            },
          ],
          clock,
        );
      }

      // Quarterly estimated tax payment notices.
      if ([90, 180, 270, 360].includes(clock.day)) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-TAX-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'ESTIMATED_TAX_PAYMENT_DUE',
              message: 'Estimated tax payment due',
            },
          ],
        };
      }

      // Program and credit status notices.
      if ((next.programsState?.applications.length ?? 0) > 0) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-PROGRAM-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'PROGRAM_APPLICATION_PENDING',
              message: 'Program applications are pending review',
            },
          ],
        };
      }
      if ((next.credit?.products.length ?? 0) > 0) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-CREDIT-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'CREDIT_PRODUCT_ACTIVE',
              message: 'Credit products are active',
            },
          ],
        };
      }

      // Force majeure evaluation.
      if (
        next.forceMajeure !== undefined &&
        (next.forceMajeure.zeroTicks ?? 0) >=
          (next.forceMajeure.windowTicks ?? 0) &&
        next.forceMajeure.filed
      ) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-FORCE-MAJEURE-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'FORCE_MAJEURE_GRANTED',
              message: 'Force majeure extension granted',
            },
          ],
        };
      }

      // M7 integration notices.
      const m7 = next.m7;
      if (m7?.household !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-HOUSEHOLD-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'HOUSEHOLD_STATUS',
              message: 'Household status updated',
            },
          ],
        };
      }
      if (m7?.waste !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-WASTE-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'WASTE_STATUS',
              message: 'Waste status updated',
            },
          ],
        };
      }
      if (m7?.ancillary !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-ANCILLARY-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'ANCILLARY_INCOME',
              message: 'Ancillary income recorded',
            },
          ],
        };
      }
      if (m7?.infoNetwork !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-INFO-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'INFO_NETWORK',
              message: 'Information network updated',
            },
          ],
        };
      }
      if (m7?.coop !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-COOP-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'COOP_STATUS',
              message: 'Co-op status updated',
            },
          ],
        };
      }
      if (m7?.nonCropInsurance !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-NONCROP-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'NON_CROP_INSURANCE',
              message: 'Non-crop insurance status updated',
            },
          ],
        };
      }
      if (m7?.specialtyContracts !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-SPECIALTY-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'SPECIALTY_CONTRACT',
              message: 'Specialty contracts updated',
            },
          ],
        };
      }
      if (m7?.compliance !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-COMPLIANCE-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'COMPLIANCE_STATUS',
              message: 'Compliance status updated',
            },
          ],
        };
      }
      if (m7?.fsa !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-FSA-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'FSA_STATUS',
              message: 'FSA status updated',
            },
          ],
        };
      }
      if (m7?.tax !== undefined) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-TAX-STATUS-${clock.yearIndex}-${clock.day}`,
              day: clock.day,
              phase: clock.phase,
              code: 'TAX_STATUS',
              message: 'Tax status updated',
            },
          ],
        };
      }

      next = accrueInterest(next, 800, 1, clock);
      next = accrueTermLoanInterest(next, clock);
      next = serviceDueTermLoans(next, clock);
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
      const paymentFailure =
        next.finance.mandatoryPaymentFailure ??
        (paymentFailureCandidate !== undefined &&
        next.finance.cashCents < -200_000 &&
        next.finance.debtCents >= next.finance.operatingLineCents
          ? paymentFailureCandidate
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
      return next;
    },
  };
}

/** Calculates the unpaid portion of a scheduled debt payment. */
function paymentShortfallCents(state: FarmState, amountCents: number): number {
  const availableCreditCents = Math.max(
    0,
    state.finance.operatingLineCents - state.finance.debtCents,
  );
  return Math.max(
    0,
    amountCents - state.finance.cashCents - availableCreditCents,
  );
}

export { createInsurancePolicy, createLeaseAgreement };
