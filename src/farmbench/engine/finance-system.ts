import { applyEffects } from './effects.ts';
import { accrueInterest } from './finance.ts';
import { createInsurancePolicy } from './insurance-engine.ts';
import { createLeaseAgreement } from './lease-engine.ts';
import type { FarmState } from './state/types.ts';
import type { TickSystem } from './tick.ts';
import { upkeepReserve } from './upkeep.ts';

/** Finance system: nightly household draw, interest, insurance, leases, tax, and upkeep. */
export function createFinanceSystem(): TickSystem {
  return {
    name: 'finance',
    run: (state) => {
      if (state.clock.phase !== 'night') {
        return state;
      }
      let next = state;

      const householdCents = Math.round(
        state.finance.householdDrawCentsPerMonth / 30,
      );
      if (householdCents > 0) {
        next = applyEffects(next, [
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
        ]);
      }

      // Insurance premium billing notices and cash posting on the due day.
      const policies = next.insurance?.policies ?? [];
      for (const policy of policies) {
        if (policy.premiumDueDay === next.clock.day) {
          next = applyEffects(next, [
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
          ]);
          next = {
            ...next,
            notices: [
              ...next.notices,
              {
                id: `NOTICE-INS-${policy.policyId}-${next.clock.day}`,
                day: next.clock.day,
                phase: next.clock.phase,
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
        if (next.clock.day === 1 || next.clock.day === 215) {
          const amount =
            next.clock.day === 1
              ? agreement.installments[0]
              : agreement.installments[1];
          next = applyEffects(next, [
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
          ]);
        }
      }

      // Upkeep reserve posting.
      const assetValueCents =
        next.machinery.machines.reduce((t, m) => t + m.resaleValueCents, 0) +
        next.structures.reduce((t, s) => t + s.resaleValueCents, 0);
      const upkeep = upkeepReserve(assetValueCents, 0.05 / 365, false);
      if (upkeep.reserveCents > 0) {
        next = applyEffects(next, [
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
        ]);
      }

      // Quarterly estimated tax payment notices.
      if ([90, 180, 270, 360].includes(next.clock.day)) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-TAX-${next.clock.day}`,
              day: next.clock.day,
              phase: next.clock.phase,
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
              id: `NOTICE-PROGRAM-${next.clock.day}`,
              day: next.clock.day,
              phase: next.clock.phase,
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
              id: `NOTICE-CREDIT-${next.clock.day}`,
              day: next.clock.day,
              phase: next.clock.phase,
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
              id: `NOTICE-FORCE-MAJEURE-${next.clock.day}`,
              day: next.clock.day,
              phase: next.clock.phase,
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
              id: `NOTICE-HOUSEHOLD-${next.clock.day}`,
              day: next.clock.day,
              phase: next.clock.phase,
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
              id: `NOTICE-WASTE-${next.clock.day}`,
              day: next.clock.day,
              phase: next.clock.phase,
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
              id: `NOTICE-ANCILLARY-${next.clock.day}`,
              day: next.clock.day,
              phase: next.clock.phase,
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
              id: `NOTICE-INFO-${next.clock.day}`,
              day: next.clock.day,
              phase: next.clock.phase,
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
              id: `NOTICE-COOP-${next.clock.day}`,
              day: next.clock.day,
              phase: next.clock.phase,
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
              id: `NOTICE-NONCROP-${next.clock.day}`,
              day: next.clock.day,
              phase: next.clock.phase,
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
              id: `NOTICE-SPECIALTY-${next.clock.day}`,
              day: next.clock.day,
              phase: next.clock.phase,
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
              id: `NOTICE-COMPLIANCE-${next.clock.day}`,
              day: next.clock.day,
              phase: next.clock.phase,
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
              id: `NOTICE-FSA-${next.clock.day}`,
              day: next.clock.day,
              phase: next.clock.phase,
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
              id: `NOTICE-TAX-STATUS-${next.clock.day}`,
              day: next.clock.day,
              phase: next.clock.phase,
              code: 'TAX_STATUS',
              message: 'Tax status updated',
            },
          ],
        };
      }

      next = accrueInterest(next, 800, 1);
      return next;
    },
  };
}

export { createInsurancePolicy, createLeaseAgreement };
