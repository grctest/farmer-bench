/** Night insurance subsystem: premium billing and year-end settlement.
 *
 * Purpose: nightly premium billing notices plus the day-365 indemnity/fraud
 * settlement. Free will at enrollment, priced at settlement.
 * Owner: engine/finance/. Sync: premium billing runs fifth in the Night order;
 * settlement runs seventh (after payroll).
 */
import {
  RMA_CROP_PROFILES,
  type RmaCropId,
  rmaHarvestPriceCentsPerBu,
} from '../calibrated-finance.ts';
import type { SimClock } from '../clock.ts';
import { applyEffects } from '../effects.ts';
import type { InsurancePolicy } from '../insurance-engine.ts';
import {
  coverageVoidForFilings,
  cropClaimReadiness,
  indemnityCents,
  insuranceDenialNotice,
  insuranceSubsidyCents,
} from '../insurance-engine.ts';
import type { FarmState, NoticeState } from '../state/types.ts';
import type { FinanceNightContext } from './night-context.ts';

/**
 * Authoritative denial notice for a crop claim that has recorded claim fields.
 * Purpose: denials must be observable during interactive phases so an appeal
 * can be filed before the season ends. Owner: engine/finance. Sync: claimId
 * matches the filing notice id emitted by the report tool.
 */
function claimDenialNotice(
  policy: InsurancePolicy,
  deniedCents: number,
  reason: string,
  clock: SimClock,
): NoticeState | null {
  if (
    policy.claimLossDay === undefined ||
    policy.claimYearIndex !== clock.yearIndex
  ) {
    return null;
  }
  return insuranceDenialNotice(
    {
      policyId: policy.policyId,
      claimId: `NOTICE-INS-CLAIM-${policy.policyId}-${policy.claimYearIndex}-${policy.claimReportedDay ?? policy.claimLossDay}`,
      deniedCents,
      lossDay: policy.claimLossDay,
      yearIndex: clock.yearIndex,
      day: clock.day,
      reason,
    },
    clock,
  );
}

// @lat: [[finance-night#Night finance internals#Insurance and payroll]]
/** Bills insurance premiums due today, posting the farmer-paid share only. */
export function insuranceBillingNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  // Insurance premium billing notices and cash posting on the due day.
  // Subsidy split: the ledger prices only the farmer-paid share
  // (gross x (1 - subsidyPct)); the federal share never touches farm cash.
  const clock = ctx.clock;
  let next = state;
  const policies = next.insurance?.policies ?? [];
  for (const policy of policies) {
    if (policy.premiumDueDay === clock.day) {
      const farmerPaid = insuranceSubsidyCents(
        policy.premiumCents,
        policy.subsidyPct,
      );
      if (!Number.isSafeInteger(farmerPaid) || farmerPaid <= 0) {
        continue;
      }
      next = applyEffects(
        next,
        [
          {
            type: 'post',
            memo: `Insurance premium ${policy.policyId} (gross ${policy.premiumCents}c, farmer-paid ${farmerPaid}c)`,
            entries: [
              {
                accountId: 'insurance',
                direction: 'debit',
                amountCents: farmerPaid,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: farmerPaid,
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
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'INSURANCE_PREMIUM_DUE',
            message: `Insurance premium due for ${policy.policyId}`,
          },
        ],
      };
    }
  }
  return next;
}

/** Settles year-end crop insurance: indemnity on measured shortfall vs APH x coverage. */
export function insuranceSettlementNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  // Year-end insurance settlement (day 365 Night): indemnity on measured
  // shortfall vs APH x coverage, plus a fraud audit comparing insured
  // acres against actually planted acres. Free will at enrollment, priced
  // at settlement.
  const clock = ctx.clock;
  if (clock.day !== 365) {
    return state;
  }
  let next = state;
  const updatedPolicies = [...(next.insurance?.policies ?? [])];
  for (let pi = 0; pi < updatedPolicies.length; pi += 1) {
    const policy = updatedPolicies[pi];
    if (policy === undefined || policy.settledYear === clock.yearIndex) {
      continue;
    }
    const cropId = policy.cropId ?? 'corn';
    let plantedAcres = 0;
    let harvestedBu = 0;
    for (const entry of next.harvestLog ?? []) {
      if (entry.cropId === cropId && entry.yearIndex === clock.yearIndex) {
        plantedAcres += entry.acres;
        harvestedBu += entry.bushels;
      }
    }
    for (const field of next.fields) {
      if (field.cropStand !== undefined && field.cropStand.cropId === cropId) {
        plantedAcres += field.acres;
      }
    }
    const actualBuPerAcre = plantedAcres > 0 ? harvestedBu / plantedAcres : 0;
    const guaranteeBuPerAcre = policy.aph * policy.coverageLevel;
    const indemnityPriceCentsPerBu =
      policy.harvestPriceCentsPerBu ??
      (Object.hasOwn(RMA_CROP_PROFILES, cropId)
        ? rmaHarvestPriceCentsPerBu(cropId as RmaCropId)
        : policy.projectedPriceCents);
    if (plantedAcres <= 0 && policy.insuredAcres > 0) {
      // Nothing was planted, so there is no covered yield to indemnify.
      updatedPolicies[pi] = {
        ...policy,
        settledYear: clock.yearIndex,
        settledCents: 0,
      };
      next = {
        ...next,
        notices: [
          ...next.notices,
          {
            id: `NOTICE-INS-FRAUD-ZERO-${policy.policyId}-${clock.yearIndex}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'INSURANCE_FRAUD',
            message: `No acres planted on ${policy.policyId}; indemnity denied`,
          },
        ],
      };
      continue;
    }
    if (policy.insuredAcres > plantedAcres * 1.05 && policy.insuredAcres > 0) {
      // Fraud: insured acres exceed anything planted. No indemnity, a
      // 25%-of-premium fine, and a notice. The acres stay insured.
      const fine = Math.round(policy.premiumCents * 0.25);
      if (fine > 0 && next.finance.cashCents >= fine) {
        next = applyEffects(
          next,
          [
            {
              type: 'post',
              memo: `Insurance fraud penalty: ${policy.policyId}`,
              entries: [
                {
                  accountId: 'fines',
                  direction: 'debit',
                  amountCents: fine,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: fine,
                },
              ],
            },
          ],
          clock,
        );
      }
      updatedPolicies[pi] = {
        ...policy,
        settledYear: clock.yearIndex,
        settledCents: 0,
      };
      next = {
        ...next,
        notices: [
          ...next.notices,
          {
            id: `NOTICE-INS-FRAUD-${policy.policyId}-${clock.yearIndex}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'INSURANCE_FRAUD',
            message: `Insured acres exceed planted acres on ${policy.policyId}; indemnity denied`,
          },
        ],
      };
      continue;
    }
    const indemnity = indemnityCents(
      guaranteeBuPerAcre,
      actualBuPerAcre,
      indemnityPriceCentsPerBu,
      policy.insuredAcres,
    );
    if (indemnity <= 0) {
      updatedPolicies[pi] = {
        ...policy,
        settledYear: clock.yearIndex,
        settledCents: 0,
      };
      continue;
    }
    const coverageVoid = coverageVoidForFilings(
      next.programsState?.applications ?? [],
    );
    if (coverageVoid.voided) {
      updatedPolicies[pi] = {
        ...policy,
        settledYear: clock.yearIndex,
        settledCents: 0,
      };
      const denial = claimDenialNotice(
        policy,
        indemnity,
        `coverage void for ${coverageVoid.reasons.join(', ')}`,
        clock,
      );
      next = {
        ...next,
        notices: [
          ...next.notices,
          {
            id: `NOTICE-INS-VOID-${policy.policyId}-${clock.yearIndex}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'INSURANCE_COVERAGE_VOID',
            message: `Indemnity denied for ${policy.policyId}: coverage void for ${coverageVoid.reasons.join(', ')}`,
          },
          ...(denial === null ? [] : [denial]),
        ],
      };
      continue;
    }
    const claim = cropClaimReadiness(policy, clock.yearIndex, clock.day);
    if (!claim.ready) {
      updatedPolicies[pi] = {
        ...policy,
        settledYear: clock.yearIndex,
        settledCents: 0,
      };
      const denial = claimDenialNotice(policy, indemnity, claim.reason, clock);
      next = {
        ...next,
        notices: [
          ...next.notices,
          {
            id: `NOTICE-INS-CLAIM-${policy.policyId}-${clock.yearIndex}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'INSURANCE_CLAIM_BLOCKED',
            message: `Indemnity blocked for ${policy.policyId}: ${claim.reason}`,
          },
          ...(denial === null ? [] : [denial]),
        ],
      };
      continue;
    }
    updatedPolicies[pi] = {
      ...policy,
      settledYear: clock.yearIndex,
      settledCents: indemnity,
    };
    next = applyEffects(
      next,
      [
        {
          type: 'post',
          memo: `Insurance indemnity: ${policy.policyId}`,
          entries: [
            {
              accountId: 'cash',
              direction: 'debit',
              amountCents: indemnity,
            },
            {
              accountId: 'other_income',
              direction: 'credit',
              amountCents: indemnity,
            },
          ],
        },
      ],
      clock,
    );
  }
  next = {
    ...next,
    ...(next.insurance === undefined
      ? {}
      : {
          insurance: { ...next.insurance, policies: updatedPolicies },
        }),
  };
  return next;
}
