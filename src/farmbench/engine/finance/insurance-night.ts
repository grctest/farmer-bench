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
  plantedAcresForCrop,
  preventedPlantingEncumbranceAcresForCrop,
} from '../insurance-engine.ts';
import {
  CROP_INSURER_REPUTATION_KEY,
  recordDefaultReputation,
} from '../reputation.ts';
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
  // `premiumCents` is already the producer-paid share from the calibrated
  // rate table, so the federal share never touches farm cash.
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
 * reported loss, or null when no active qualifying disaster event covers it.
 * Purpose: the shared ceiling binds every recovery source, so an
 * insurance-only settlement is capped even when no disaster-aid filing exists.
 * Owner: engine/finance. Sync: same cap helper the aid and prevented-planting
 * paths use.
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
    // A disaster-aid filing owns the ceiling when one exists (its recorded
    // acres set the bound); an insurance-only settlement still gets the
    // policy's insured acres as the ceiling instead of escaping the cap.
    const capAcres =
      aidFilingFor(state, eventId, yearIndex)?.acres ?? policy.insuredAcres;
    const remaining = Math.max(
      0,
      disasterRecoveryCapCents(capAcres) -
        disasterRecoveryPaidCents(state, eventId, undefined, yearIndex),
    );
    room = room === null ? remaining : Math.min(room, remaining);
  }
  return room;
}

/**
 * Adjudicates reported crop claims once the adjuster hold has cleared.
 * Purpose: a recorded claim must be admitted or denied inside the season so
 * `appeal_insurance_denial` can actually be exercised before the horizon ends
 * (F-RF-01). Only decisive claim-window denials are decided here; payable
 * indemnity and fraud checks stay with the day-365 settlement.
 * Owner: engine/finance. Sync: writes the same INSURANCE_CLAIM_BLOCKED /
 * INSURANCE_CLAIM_DENIED notices and `settledYear` marker as day 365.
 */
function adjudicateReportedCropClaimsNight(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const policies = state.insurance?.policies ?? [];
  const updates = new Map<string, InsurancePolicy>();
  const notices: NoticeState[] = [];
  for (const policy of policies) {
    if (
      policy.settledYear === clock.yearIndex ||
      policy.claimYearIndex !== clock.yearIndex ||
      policy.claimLossDay === undefined ||
      policy.claimReportedDay === undefined
    ) {
      continue;
    }
    if (
      policy.coverageYearIndex !== undefined &&
      policy.coverageYearIndex !== clock.yearIndex
    ) {
      continue;
    }
    if (
      policy.adjusterHoldUntilDay === undefined ||
      clock.day < policy.adjusterHoldUntilDay
    ) {
      continue;
    }
    const cropId = policy.cropId ?? 'corn';
    const claim = cropClaimReadiness(
      policy,
      clock.yearIndex,
      clock.day,
      claimDocumentsFiledForCrop(state, clock.yearIndex, cropId),
    );
    if (claim.ready || claim.reason === 'no_claim') continue;
    if (
      claim.reason !== 'late_notice' &&
      claim.reason !== 'missing_documents' &&
      claim.reason !== 'late_notice_and_missing_documents'
    ) {
      continue;
    }
    const coverageVoid = coverageVoidForFilings(
      state.programsState?.applications ?? [],
      clock.yearIndex,
    );
    const reason = coverageVoid.voided
      ? `coverage void for ${coverageVoid.reasons.join(', ')}`
      : claim.reason;
    const deniedCents = indemnityCentsFromPolicy(
      state,
      policy,
      clock.yearIndex,
    );
    updates.set(policy.policyId, {
      ...policy,
      settledYear: clock.yearIndex,
      settledCents: 0,
    });
    notices.push({
      id: coverageVoid.voided
        ? `NOTICE-INS-VOID-${policy.policyId}-${clock.yearIndex}`
        : `NOTICE-INS-CLAIM-${policy.policyId}-${clock.yearIndex}`,
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code: coverageVoid.voided
        ? 'INSURANCE_COVERAGE_VOID'
        : 'INSURANCE_CLAIM_BLOCKED',
      message: `Indemnity blocked for ${policy.policyId}: ${reason}`,
    });
    const denial = claimDenialNotice(policy, deniedCents, reason, clock);
    if (denial !== null) notices.push(denial);
  }
  if (updates.size === 0) return state;
  return {
    ...state,
    insurance: {
      ...(state.insurance ?? { policies: [] }),
      policies: policies.map(
        (policy) => updates.get(policy.policyId) ?? policy,
      ),
    },
    notices: [...state.notices, ...notices],
  };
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
    return adjudicateReportedCropClaimsNight(state, clock);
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
    const policyFields =
      policy.fields !== undefined && policy.fields.length > 0
        ? new Set(policy.fields)
        : undefined;
    // Planted acres come from persisted planting evidence, not surviving
    // crop state: a failed stand terminated before harvest cleared
    // `field.cropStand` but was still planted and insured.
    const plantedAcres = plantedAcresForCrop(
      next,
      cropId,
      clock.yearIndex,
      policyFields,
    );
    const preventedAcres = preventedPlantingEncumbranceAcresForCrop(
      next,
      cropId,
      clock.yearIndex,
    );
    if (plantedAcres <= 0 && policy.insuredAcres > 0) {
      // Nothing was planted, so there is no covered yield to indemnify.
      // A lawful prevented-planting year leaves the crop unplanted by
      // contract: the encumbrance marker is the engine's proof, and the
      // claim already settled as other income. Only the absence of any
      // prevented-planting marker is a fraud finding.
      updatedPolicies[pi] = {
        ...policy,
        settledYear: clock.yearIndex,
        settledCents: 0,
      };
      if (preventedAcres <= 0) {
        next = recordDefaultReputation(
          next,
          CROP_INSURER_REPUTATION_KEY,
          policy.premiumCents,
          'crop insurance fraud default',
        );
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
      }
      continue;
    }
    // Prevented-planting acres were lawfully left unplanted and are already
    // covered by the prevented-planting indemnity; only the acres beyond both
    // the planted and the prevented-planting ground are a fraud finding. The
    // prevented acres are subtracted from the insured acreage so they cannot
    // double-count against the same planted ground (CIE-04).
    const cropInsuredAcres = Math.max(0, policy.insuredAcres - preventedAcres);
    if (cropInsuredAcres > plantedAcres * 1.05 && cropInsuredAcres > 0) {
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
      // A fraud finding is a remembered standing consequence: the adjuster's
      // counterparty score drops and the default count increments, so the
      // next insurance readout shows the persisted hit.
      next = recordDefaultReputation(
        next,
        CROP_INSURER_REPUTATION_KEY,
        fine,
        'crop insurance fraud default',
      );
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
    const indemnity = indemnityCentsFromPolicy(next, policy, clock.yearIndex);
    if (indemnity <= 0) {
      updatedPolicies[pi] = {
        ...policy,
        settledYear: clock.yearIndex,
        settledCents: 0,
      };
      // A filed claim that measures no shortfall is still a recorded denial
      // with a zero amount, so the appeal surface can report `not_denied`
      // from real settlement state instead of an unreachable branch.
      const denial = claimDenialNotice(policy, 0, 'no_indemnity', clock);
      if (denial !== null) {
        next = { ...next, notices: [...next.notices, denial] };
      }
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
      const denial = claimDenialNotice(
        policy,
        indemnity,
        'recovery_cap_exhausted',
        clock,
      );
      next = {
        ...next,
        notices: [
          ...next.notices,
          {
            id: `NOTICE-INS-RECOVERY-CAP-${policy.policyId}-${clock.yearIndex}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'INSURANCE_CLAIM_BLOCKED',
            message: `Indemnity blocked for ${policy.policyId}: shared disaster recovery cap exhausted`,
          },
          ...(denial === null ? [] : [denial]),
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
