/** Night insurance subsystem: premium billing and year-end settlement.
 *
 * Purpose: nightly premium billing notices plus the day-365 indemnity/fraud
 * settlement. Free will at enrollment, priced at settlement.
 * Owner: engine/finance/. Sync: premium billing runs fifth in the Night order;
 * settlement runs seventh (after payroll).
 */
import type { SimClock } from '../clock.ts';
import {
  aidFilingFor,
  disasterEventActiveOnDay,
  disasterRecoveryCapCents,
  disasterRecoveryKey,
  disasterRecoveryPaidCents,
} from '../disaster-aid.ts';
import { applyEffects } from '../effects.ts';
import type { InsurancePolicy } from '../insurance-engine.ts';
import {
  claimDocumentsFiledForCrop,
  coverageVoidForFilings,
  cropClaimReadiness,
  indemnityCentsFromPolicy,
  insuranceDenialNotice,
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
    if (
      policy.premiumDueDay !== clock.day ||
      (policy.coverageYearIndex !== undefined &&
        policy.coverageYearIndex !== clock.yearIndex) ||
      policy.premiumBilledYearIndex === clock.yearIndex
    ) {
      continue;
    }
    // `premiumCents` is already the producer-paid premium
    // (`rmaInsurancePremiumCents` = producer premium per acre x acres), so
    // applying the subsidy share again would subsidise it twice (F16-13).
    const farmerPaid = policy.premiumCents;
    if (!Number.isSafeInteger(farmerPaid) || farmerPaid <= 0) continue;
    next = applyEffects(
      next,
      [
        {
          type: 'post',
          memo: `Insurance premium ${policy.policyId} (farmer-paid ${farmerPaid}c)`,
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
      insurance: {
        policies: (next.insurance?.policies ?? []).map((candidate) =>
          candidate.policyId === policy.policyId
            ? {
                ...candidate,
                premiumBilledYearIndex: clock.yearIndex,
              }
            : candidate,
        ),
      },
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
  return next;
}

/**
 * Room left under the shared per-event recovery ceiling for this policy's
 * reported loss, or null when no filed disaster event applies.
 */
function disasterRecoveryRoomCents(
  state: FarmState,
  policy: InsurancePolicy,
  yearIndex: number,
): number | null {
  const lossDay = policy.claimLossDay;
  if (lossDay === undefined) return null;
  const eventIds = new Set(
    state.events
      .filter((event) => event.yearIndex === yearIndex)
      .map((event) => event.eventId),
  );
  let room: number | null = null;
  for (const eventId of eventIds) {
    if (!disasterEventActiveOnDay(state, eventId, lossDay)) continue;
    const filing = aidFilingFor(state, eventId, yearIndex);
    // claim_prevented_planting posts its indemnity cents into this same
    // per-event recovery marker at filing, so a PP payment consumes room here
    // instead of stacking on top of the event's crop indemnity / disaster aid.
    const aidPosted =
      state.programsState?.funds?.[
        disasterRecoveryKey(eventId, undefined, yearIndex)
      ] ?? 0;
    if (
      filing === undefined &&
      !(Number.isFinite(aidPosted) && aidPosted > 0)
    ) {
      continue;
    }
    const remaining = Math.max(
      0,
      disasterRecoveryCapCents(filing?.acres ?? policy.insuredAcres) -
        disasterRecoveryPaidCents(state, eventId, undefined, yearIndex),
    );
    room = room === null ? remaining : Math.min(room, remaining);
  }
  return room;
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
  // F16-04 / PP-03 / F70-2: the measured shortfall is one farm-level quantity
  // per crop-year. Even if duplicate crop policies were enrolled before the
  // one-per-crop-year gate existed, only the first in-year policy may settle;
  // later ones are consumed with a notice instead of re-paying the shortfall.
  const settledCropYears = new Set<string>();
  for (let pi = 0; pi < updatedPolicies.length; pi += 1) {
    const policy = updatedPolicies[pi];
    if (
      policy === undefined ||
      policy.settledYear === clock.yearIndex ||
      (policy.coverageYearIndex !== undefined &&
        policy.coverageYearIndex !== clock.yearIndex)
    ) {
      continue;
    }
    const cropId = policy.cropId ?? 'corn';
    let plantedAcres = 0;
    for (const entry of next.harvestLog ?? []) {
      if (entry.cropId === cropId && entry.yearIndex === clock.yearIndex) {
        plantedAcres += entry.acres;
      }
    }
    for (const field of next.fields) {
      if (
        field.cropStand !== undefined &&
        field.cropStand.cropId === cropId &&
        field.cropStand.plantingYear === clock.yearIndex
      ) {
        plantedAcres += field.acres;
      }
    }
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
      if (fine > 0) {
        const cashPortion = Math.min(fine, Math.max(0, next.finance.cashCents));
        const payablePortion = fine - cashPortion;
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
                ...(cashPortion > 0
                  ? [
                      {
                        accountId: 'cash',
                        direction: 'credit' as const,
                        amountCents: cashPortion,
                      },
                    ]
                  : []),
                ...(payablePortion > 0
                  ? [
                      {
                        accountId: 'accounts_payable',
                        direction: 'credit' as const,
                        amountCents: payablePortion,
                      },
                    ]
                  : []),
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
            message:
              `Insured acres exceed planted acres on ${policy.policyId}; indemnity denied` +
              (fine > Math.min(fine, Math.max(0, state.finance.cashCents))
                ? `; ${fine - Math.min(fine, Math.max(0, state.finance.cashCents))}c fine posted to accounts_payable`
                : ''),
          },
        ],
      };
      continue;
    }
    if (policy.status === 'cancelled') {
      updatedPolicies[pi] = {
        ...policy,
        settledYear: clock.yearIndex,
        settledCents: 0,
      };
      continue;
    }
    const cropYearKey = `${cropId}:${clock.yearIndex}`;
    if (settledCropYears.has(cropYearKey)) {
      // The crop-year shortfall was already allocated to the first eligible
      // policy. Paying a second policy on the same acres would mint the
      // guarantee a second time; consume it with an observable notice.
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
            id: `NOTICE-INS-CROP-YEAR-ONCE-${policy.policyId}-${clock.yearIndex}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'INSURANCE_CROP_YEAR_ONCE',
            message: `Duplicate ${cropId} policy ${policy.policyId}: crop-year indemnity already settled`,
          },
        ],
      };
      continue;
    }
    // The first in-year policy owns this crop-year's one settlement, even if
    // its own indemnity later resolves to zero.
    settledCropYears.add(cropYearKey);
    const indemnity = indemnityCentsFromPolicy(next, policy);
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
      clock.yearIndex,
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
    const claim = cropClaimReadiness(
      policy,
      clock.yearIndex,
      clock.day,
      claimDocumentsFiledForCrop(next, clock.yearIndex, cropId),
    );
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
    const recoveryRoom = disasterRecoveryRoomCents(
      { ...next, insurance: { policies: updatedPolicies } },
      policy,
      clock.yearIndex,
    );
    const payableIndemnity =
      recoveryRoom === null ? indemnity : Math.min(indemnity, recoveryRoom);
    if (payableIndemnity <= 0) {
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
            id: `NOTICE-INS-RECOVERY-CAP-${clock.yearIndex}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'INSURANCE_CLAIM_BLOCKED',
            message: `Indemnity blocked for ${policy.policyId}: shared disaster recovery cap exhausted`,
          },
        ],
      };
      continue;
    }
    updatedPolicies[pi] = {
      ...policy,
      settledYear: clock.yearIndex,
      settledCents: payableIndemnity,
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
              amountCents: payableIndemnity,
            },
            {
              accountId: 'other_income',
              direction: 'credit',
              amountCents: payableIndemnity,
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
