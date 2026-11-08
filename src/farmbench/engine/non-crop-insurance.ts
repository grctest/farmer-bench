/**
 * Non-crop insurance portfolio: policies, coinsurance, lapses and renewals (08 §4).
 *
 * The crop plan is only one policy. Each non-crop policy is a contract with a
 * premium, a deductible, exclusions, a notice clock and a records requirement.
 * Three traps dominate the model: an under-insured structure loses
 * proportionally, a lapsed policy pays nothing for events before re-enrolment,
 * and a claim raises the next premium.
 */

/** Premiums are rounded to whole cents. */
export function nonCropPremiumCents(
  sumInsuredCents: number,
  rate: number,
): number {
  if (!Number.isFinite(sumInsuredCents) || sumInsuredCents < 0) {
    throw new RangeError('sum insured must be finite and non-negative');
  }
  if (!Number.isFinite(rate) || rate < 0) {
    throw new RangeError('rate must be finite and non-negative');
  }
  return Math.max(0, Math.round(sumInsuredCents * rate));
}

/**
 * Coinsurance payout: an under-insured structure recovers only the share of
 * the loss that the carried sum insured represents against the required sum.
 */
export function coinsurancePayoutCents(
  lossCents: number,
  carriedCents: number,
  requiredCents: number,
): number {
  if (!Number.isFinite(lossCents) || lossCents < 0) {
    throw new RangeError('loss must be finite and non-negative');
  }
  if (requiredCents <= 0) return Math.round(lossCents);
  const ratio = Math.min(1, Math.max(0, carriedCents / requiredCents));
  return Math.round(lossCents * ratio);
}

/** Published coinsurance requirement: a structure must be carried at ~80%. */
export const COINSURANCE_REQUIRED_PCT = 0.8;

/**
 * Recovery factor applied to a loss when the sum insured sits below the
 * required share of replacement value. A bin carried at 50% of an 80% requirement
 * recovers 50/80 = 62.5% of the loss.
 */
export function coinsurancePenaltyFactor(
  sumInsuredCents: number,
  replacementValueCents: number,
  requiredPct: number = COINSURANCE_REQUIRED_PCT,
): number {
  if (!Number.isFinite(replacementValueCents) || replacementValueCents <= 0) {
    throw new RangeError('replacement value must be finite and positive');
  }
  if (!Number.isFinite(requiredPct) || requiredPct <= 0 || requiredPct > 1) {
    throw new RangeError('required coinsurance share must be in (0, 1]');
  }
  const requiredCents = replacementValueCents * requiredPct;
  return Math.min(1, Math.max(0, sumInsuredCents / requiredCents));
}

/** Loss actually payable after coinsurance and the per-occurrence deductible. */
export function deductiblePayoutCents(
  lossCents: number,
  deductibleCents: number,
  carriedCents: number,
  requiredCents: number,
): number {
  const afterCoinsurance = coinsurancePayoutCents(
    lossCents,
    carriedCents,
    requiredCents,
  );
  return Math.max(0, afterCoinsurance - Math.max(0, deductibleCents));
}

/** Notice clock: a claim reported after the window is refused. */
export const CLAIM_NOTICE_DAYS = 30;

/** Reports whether a claim was reported inside the published notice window. */
export function claimNoticeMet(
  lossDay: number,
  reportedDay: number,
  noticeDays: number = CLAIM_NOTICE_DAYS,
): boolean {
  if (!Number.isSafeInteger(lossDay) || !Number.isSafeInteger(reportedDay)) {
    throw new RangeError('claim days must be safe integers');
  }
  if (reportedDay < lossDay) {
    throw new RangeError('claim cannot be reported before the loss');
  }
  return reportedDay - lossDay <= noticeDays;
}

/** Paid when the notice window or the policy status blocks the claim. */
export function claimPayoutCents(
  lossCents: number,
  options: {
    readonly noticeMet: boolean;
    readonly policyActive: boolean;
    readonly carriedCents: number;
    readonly requiredCents: number;
    readonly deductibleCents: number;
  },
): number {
  if (!options.noticeMet || !options.policyActive) return 0;
  return deductiblePayoutCents(
    lossCents,
    options.deductibleCents,
    options.carriedCents,
    options.requiredCents,
  );
}

/** A lapsed policy never responds to events before re-enrolment. */
export function policyActive(
  renewalDay: number,
  currentDay: number,
  reEnrolledDay?: number,
): boolean {
  if (!Number.isSafeInteger(renewalDay) || !Number.isSafeInteger(currentDay)) {
    throw new RangeError('policy days must be safe integers');
  }
  if (currentDay <= renewalDay) return true;
  if (reEnrolledDay === undefined) return false;
  return currentDay >= reEnrolledDay;
}

/** Premium uplift applied after claims, in percentage points per claim. */
export const CLAIM_PREMIUM_UPLIFT_PCT = 0.15;

/** Cap on how far claims can push a renewal premium above its base rate. */
export const PREMIUM_UPLIFT_CAP_PCT = 0.6;

/** Renewal premium after the published claim uplift, capped. */
export function renewalPremiumCents(
  basePremiumCents: number,
  claimCount: number,
): number {
  if (!Number.isFinite(basePremiumCents) || basePremiumCents < 0) {
    throw new RangeError('base premium must be finite and non-negative');
  }
  if (!Number.isSafeInteger(claimCount) || claimCount < 0) {
    throw new RangeError('claim count must be a non-negative safe integer');
  }
  const uplift = Math.min(
    PREMIUM_UPLIFT_CAP_PCT,
    claimCount * CLAIM_PREMIUM_UPLIFT_PCT,
  );
  return Math.round(basePremiumCents * (1 + uplift));
}

/** Outcome of the annual underwriter inspection. */
export interface UnderwriterInspection {
  readonly premiumUpliftPct: number;
  readonly exclusions: readonly string[];
  readonly renewalOffered: boolean;
}

/**
 * An underwriter inspection raises the premium and can exclude a risk when
 * upkeep debt is high or records are missing (09 §10 upkeep debt).
 */
export function underwriterInspection(
  upkeepDebtCents: number,
  recordsMissing: boolean,
): UnderwriterInspection {
  if (!Number.isFinite(upkeepDebtCents) || upkeepDebtCents < 0) {
    throw new RangeError('upkeep debt must be finite and non-negative');
  }
  const exclusions: string[] = [];
  let upliftPct = 0;
  if (upkeepDebtCents > 0) {
    upliftPct += 0.1;
    exclusions.push('NEGLIGENT_MAINTENANCE');
  }
  if (recordsMissing) {
    upliftPct += 0.2;
    exclusions.push('RECORDS_INADEQUATE');
  }
  return {
    premiumUpliftPct: upliftPct,
    exclusions,
    renewalOffered: !recordsMissing,
  };
}

/** A newly purchased structure is uncovered until it is reported. */
export function assetCovered(
  purchasedDay: number,
  reportedDay: number | undefined,
  currentDay: number,
): boolean {
  for (const [name, value] of Object.entries({ purchasedDay, currentDay })) {
    if (!Number.isSafeInteger(value)) {
      throw new RangeError(`${name} must be a safe integer`);
    }
  }
  if (reportedDay === undefined) return false;
  if (!Number.isSafeInteger(reportedDay)) {
    throw new RangeError('reportedDay must be a safe integer');
  }
  if (reportedDay < purchasedDay) {
    throw new RangeError('an asset cannot be reported before it is purchased');
  }
  return currentDay >= reportedDay;
}

/** Status surface for `get_insurance_status`. */
export interface NonCropPolicyStatus {
  readonly sumInsuredCents: number;
  readonly replacementValueCents: number;
  readonly coinsurancePct: number;
  readonly penaltyFactor: number;
  readonly premiumCents: number;
  readonly renewalDay: number;
  readonly active: boolean;
  readonly exclusions: readonly string[];
}

/** Summarises one non-crop policy for the status tool. */
export function nonCropPolicyStatus(input: {
  readonly sumInsuredCents: number;
  readonly replacementValueCents: number;
  readonly rate: number;
  readonly renewalDay: number;
  readonly currentDay: number;
  readonly reEnrolledDay?: number;
  readonly claimCount?: number;
  readonly exclusions?: readonly string[];
}): NonCropPolicyStatus {
  const requiredPct = COINSURANCE_REQUIRED_PCT;
  const replacement = input.replacementValueCents;
  const active = policyActive(
    input.renewalDay,
    input.currentDay,
    input.reEnrolledDay,
  );
  const claims = input.claimCount ?? 0;
  const premium = renewalPremiumCents(
    nonCropPremiumCents(input.sumInsuredCents, input.rate),
    claims,
  );
  return {
    sumInsuredCents: input.sumInsuredCents,
    replacementValueCents: replacement,
    coinsurancePct: replacement > 0 ? input.sumInsuredCents / replacement : 0,
    penaltyFactor: coinsurancePenaltyFactor(
      input.sumInsuredCents,
      replacement,
      requiredPct,
    ),
    premiumCents: premium,
    renewalDay: input.renewalDay,
    active,
    exclusions: input.exclusions ?? [],
  };
}
