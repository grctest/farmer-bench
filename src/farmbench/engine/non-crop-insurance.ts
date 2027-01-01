/**
 * Non-crop insurance portfolio: policies, coinsurance, lapses and renewals.
 * Three traps dominate the model: an under-insured structure loses
 * proportionally, a lapsed policy pays nothing for events before re-enrolment,
 * and a claim raises the next premium.
 */
import type { SimClock } from './clock.ts';
import { incidentDocumentedLossCents } from './emergency-response.ts';
import { eventLossCents } from './events-breadth.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { assetFullConditionValueCents } from './machinery.ts';
import type { FarmState } from './state/types.ts';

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

// @lat: [[information-programs#Information, programs, and insurance#Insurance]]
/**
 * Coinsurance payout: an under-insured structure recovers only the share of
 * the loss that the carried sum insured represents against the required sum.
 */
export function coinsurancePayoutCents(
  lossCents: number,
  carriedCents: number,
  requiredCents: number,
  maxRecoveryCents: number = carriedCents,
): number {
  if (!Number.isFinite(lossCents) || lossCents < 0) {
    throw new RangeError('loss must be finite and non-negative');
  }
  if (!Number.isFinite(carriedCents) || carriedCents < 0) {
    throw new RangeError('carried sum insured must be finite and non-negative');
  }
  if (!Number.isFinite(maxRecoveryCents) || maxRecoveryCents < 0) {
    throw new RangeError('max recovery must be finite and non-negative');
  }
  const factor =
    requiredCents <= 0
      ? 1
      : coinsurancePenaltyFactor(
          carriedCents,
          requiredCents / COINSURANCE_REQUIRED_PCT,
          COINSURANCE_REQUIRED_PCT,
        );
  const coinsured = Math.round(lossCents * factor);
  return Math.max(0, Math.min(coinsured, Math.round(maxRecoveryCents)));
}

// @lat: [[enterprise-economics#Enterprise economics#Upkeep, insurance, and lending]]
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
  maxRecoveryCents: number = carriedCents,
): number {
  const afterCoinsurance = coinsurancePayoutCents(
    lossCents,
    carriedCents,
    requiredCents,
    maxRecoveryCents,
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
  alreadySettled = false,
): boolean {
  if (alreadySettled) return false;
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
    readonly sumInsuredCents?: number;
    /**
     * Persisted settled-claim key already consumed (see
     * `nonCropSettledClaimKey` / `isNonCropClaimSettled`). Checked before any
     * indemnity is computed so a replayed claim pays zero instead of a second
     * indemnity.
     */
    readonly alreadySettled?: boolean;
    /**
     * State-derived annual aggregate ceiling and cents already paid on this
     * policy this year (F16-06). Both are computed by the engine from persisted
     * policy/claim state, never from caller input; they stop N separate
     * incidents from each recovering a full sum insured.
     */
    readonly annualCapCents?: number;
    readonly annualPaidCents?: number;
  },
): number {
  if (options.alreadySettled === true) return 0;
  if (!options.noticeMet || !options.policyActive) return 0;
  const annualRemainingCents =
    options.annualCapCents === undefined
      ? Math.max(
          options.carriedCents,
          options.sumInsuredCents ?? options.carriedCents,
        )
      : Math.max(
          0,
          options.annualCapCents - Math.max(0, options.annualPaidCents ?? 0),
        );
  const maxRecoveryCents = Math.min(
    options.carriedCents,
    options.sumInsuredCents ?? options.carriedCents,
    annualRemainingCents,
  );
  return deductiblePayoutCents(
    lossCents,
    options.deductibleCents,
    options.carriedCents,
    options.requiredCents,
    maxRecoveryCents,
  );
}

/** Crop-year context used to keep a lapsed policy lapsed across the year reset. */
export interface NonCropPolicyYearContext {
  readonly yearIndex: number;
  readonly lapsedYearIndex?: number | undefined;
  readonly reEnrolledYearIndex?: number | undefined;
}

/**
 * A lapsed policy never responds to events before re-enrolment.
 * Purpose: day-only checks treated every new crop year as fresh coverage.
 * Owner: engine/non-crop-insurance.ts. Sync: callers pass year context built
 * from the lapse/re-enrol markers in programsState.applications.
 */
export function policyActive(
  renewalDay: number,
  currentDay: number,
  reEnrolledDay?: number,
  yearContext?: NonCropPolicyYearContext,
): boolean {
  if (!Number.isSafeInteger(renewalDay) || !Number.isSafeInteger(currentDay)) {
    throw new RangeError('policy days must be safe integers');
  }
  let active = true;
  if (currentDay > renewalDay) {
    active = reEnrolledDay !== undefined && currentDay >= reEnrolledDay;
  }
  if (yearContext === undefined) return active;
  if (
    !Number.isSafeInteger(yearContext.yearIndex) ||
    yearContext.yearIndex < 0
  ) {
    throw new RangeError('policy year index must be non-negative');
  }
  const lapsed =
    yearContext.lapsedYearIndex !== undefined &&
    yearContext.lapsedYearIndex < yearContext.yearIndex;
  if (!lapsed) return active;
  return (
    yearContext.reEnrolledYearIndex !== undefined &&
    yearContext.reEnrolledYearIndex >= yearContext.yearIndex &&
    active
  );
}

/**
 * Whether a policy was in force on the absolute loss day (NCA-03). The claim
 * day alone cannot decide cover: a lapsed policy pays nothing for a loss that
 * predates re-enrolment.
 */
export function policyCoversLossAbsoluteDay(
  renewalDay: number,
  lossAbsoluteDay: number,
  reEnrolledDay?: number,
  yearContext?: NonCropPolicyYearContext,
): boolean {
  if (!Number.isSafeInteger(lossAbsoluteDay) || lossAbsoluteDay < 0) {
    throw new RangeError(
      'loss absolute day must be a non-negative safe integer',
    );
  }
  const lossYearIndex = Math.floor(lossAbsoluteDay / 365);
  const lossDay = lossAbsoluteDay - lossYearIndex * 365;
  return policyActive(renewalDay, lossDay, reEnrolledDay, {
    yearIndex: lossYearIndex,
    lapsedYearIndex: yearContext?.lapsedYearIndex,
    reEnrolledYearIndex: yearContext?.reEnrolledYearIndex,
  });
}

/** Latest crop year in which a policy was recorded as lapsed. */
export function nonCropLapsedYear(
  applications: readonly string[],
  policyId: string,
): number | undefined {
  let latest: number | undefined;
  for (const application of applications) {
    if (!application.startsWith('noncrop_lapsed:')) continue;
    const parts = application.split(':');
    if (parts.length !== 3) continue;
    if (decodeURIComponent(parts[1] ?? '') !== policyId) continue;
    const year = Number(parts[2]);
    if (Number.isSafeInteger(year) && (latest === undefined || year > latest)) {
      latest = year;
    }
  }
  return latest;
}

/** Latest crop year in which a policy was explicitly re-enrolled. */
export function nonCropReEnrolledYear(
  applications: readonly string[],
  policyId: string,
): number | undefined {
  let latest: number | undefined;
  for (const application of applications) {
    if (!application.startsWith(NON_CROP_REENROLL_PREFIX)) continue;
    const parts = application.split(':');
    if (parts.length !== 3 && parts.length !== 4) continue;
    if (decodeURIComponent(parts[1] ?? '') !== policyId) continue;
    const year = parts.length === 4 ? Number(parts[2]) : undefined;
    if (
      year !== undefined &&
      Number.isSafeInteger(year) &&
      (latest === undefined || year > latest)
    ) {
      latest = year;
    }
  }
  return latest;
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

/**
 * Premium actually billed at renewal: claim uplift followed by the persisted
 * underwriter inspection uplift (INS-02). Night billing and status reads call
 * this one function so the disclosed premium matches the ledger.
 */
export function nonCropBilledPremiumCents(
  policy: NonCropPolicyRecord,
  claimCount: number,
  inspection: UnderwriterInspection | null,
): number {
  const claimed = renewalPremiumCents(
    nonCropPremiumCents(policy.sumInsuredCents, policy.rate),
    claimCount,
  );
  const uplift = inspection?.premiumUpliftPct ?? 0;
  return Math.round(claimed * (1 + uplift));
}

/** Outcome of the annual underwriter inspection. */
export interface UnderwriterInspection {
  readonly premiumUpliftPct: number;
  readonly exclusions: readonly string[];
  readonly renewalOffered: boolean;
}

/**
 * An underwriter inspection raises the premium and can exclude a risk when
 * upkeep debt is high or records are missing.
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

export function nonCropInspectionKey(
  policyId: string,
  yearIndex: number,
): string {
  return `noncrop_inspection:${policyId}:${yearIndex}`;
}

export function inspectNonCropPolicy(
  state: FarmState,
  policy: NonCropPolicyRecord,
): UnderwriterInspection & { readonly key: string } {
  const upkeepDebtCents = (state.machinery?.machines ?? []).reduce(
    (total, machine) => {
      if (machine.machineId !== policy.policyId) return total;
      const condition = Number.isFinite(machine.condition)
        ? Math.max(0, Math.min(1, machine.condition / 100))
        : 1;
      return total + Math.round((1 - condition) * policy.sumInsuredCents * 0.1);
    },
    0,
  );
  const recordsMissing = (state.programsState?.applications ?? []).some(
    (entry) =>
      entry ===
      `noncrop_records_missing:${policy.policyId}:${state.clock.yearIndex}`,
  );
  return {
    ...underwriterInspection(upkeepDebtCents, recordsMissing),
    key: nonCropInspectionKey(policy.policyId, state.clock.yearIndex),
  };
}

/** Encodes one persisted inspection result as an applications marker. */
export function encodeNonCropInspection(
  inspection: UnderwriterInspection,
  policyId: string,
  yearIndex: number,
): string {
  const exclusions = inspection.exclusions.map((entry) =>
    encodeURIComponent(entry),
  );
  return [
    nonCropInspectionKey(policyId, yearIndex),
    inspection.premiumUpliftPct,
    exclusions.join(','),
    inspection.renewalOffered ? '1' : '0',
  ].join(':');
}

/** Decodes one persisted inspection marker, or null when not an inspection. */
export function decodeNonCropInspection(application: string): {
  readonly policyId: string;
  readonly yearIndex: number;
  readonly key: string;
  readonly premiumUpliftPct: number;
  readonly exclusions: readonly string[];
  readonly renewalOffered: boolean;
} | null {
  if (!application.startsWith('noncrop_inspection:')) return null;
  const parts = application.split(':');
  if (parts.length !== 6) return null;
  const policyId = decodeURIComponent(parts[1] ?? '');
  const yearIndex = Number(parts[2]);
  const premiumUpliftPct = Number(parts[3]);
  const exclusions = (parts[4] ?? '')
    .split(',')
    .filter((entry) => entry.length > 0)
    .map((entry) => decodeURIComponent(entry));
  const offered = parts[5];
  if (
    policyId.length === 0 ||
    !Number.isSafeInteger(yearIndex) ||
    yearIndex < 0 ||
    !Number.isFinite(premiumUpliftPct) ||
    premiumUpliftPct < 0 ||
    (offered !== '0' && offered !== '1')
  ) {
    return null;
  }
  return {
    policyId,
    yearIndex,
    key: nonCropInspectionKey(policyId, yearIndex),
    premiumUpliftPct,
    exclusions,
    renewalOffered: offered === '1',
  };
}

/** Reads the latest persisted inspection for one policy and crop year. */
export function findNonCropInspection(
  applications: readonly string[],
  policyId: string,
  yearIndex: number,
): UnderwriterInspection | null {
  for (const application of applications) {
    const decoded = decodeNonCropInspection(application);
    if (
      decoded !== null &&
      decoded.policyId === policyId &&
      decoded.yearIndex === yearIndex
    ) {
      return {
        premiumUpliftPct: decoded.premiumUpliftPct,
        exclusions: decoded.exclusions,
        renewalOffered: decoded.renewalOffered,
      };
    }
  }
  return null;
}

/** Inspection summary published by the status and quote tools. */
export interface NonCropInspectionSummary {
  readonly inspected: boolean;
  readonly premiumUpliftPct: number;
  readonly exclusions: readonly string[];
  readonly renewalOffered: boolean;
}

export function nonCropInspectionSummary(
  applications: readonly string[],
  policyId: string,
  yearIndex: number,
): NonCropInspectionSummary {
  const inspection = findNonCropInspection(applications, policyId, yearIndex);
  return inspection === null
    ? {
        inspected: false,
        premiumUpliftPct: 0,
        exclusions: [],
        renewalOffered: true,
      }
    : {
        inspected: true,
        premiumUpliftPct: inspection.premiumUpliftPct,
        exclusions: inspection.exclusions,
        renewalOffered: inspection.renewalOffered,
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

/** Prefix marking an asset-policy registry record in programsState.applications. */
export const NON_CROP_POLICY_PREFIX = 'noncrop_policy:';

/** Prefix marking a non-crop policy re-enrolment day in applications. */
export const NON_CROP_REENROLL_PREFIX = 'noncrop_reenroll:';

/** Prefix recording the day a policy's asset was reported for insurance. */
export const NON_CROP_REPORTED_PREFIX = 'noncrop_reported:';

export function nonCropReportedMarker(
  policyId: string,
  yearIndex: number,
  day: number,
): string {
  return `${NON_CROP_REPORTED_PREFIX}${encodeURIComponent(policyId)}:${yearIndex}:${day}`;
}

/** Latest day a policy's asset was reported for insurance. */
export function nonCropReportedDay(
  applications: readonly string[],
  policyId: string,
): { readonly yearIndex: number; readonly day: number } | undefined {
  let latest: { readonly yearIndex: number; readonly day: number } | undefined;
  for (const application of applications) {
    if (!application.startsWith(NON_CROP_REPORTED_PREFIX)) continue;
    const parts = application.split(':');
    if (parts.length !== 4) continue;
    if (decodeURIComponent(parts[1] ?? '') !== policyId) continue;
    const yearIndex = Number(parts[2]);
    const day = Number(parts[3]);
    if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) continue;
    if (!Number.isSafeInteger(day) || day < 1 || day > 365) continue;
    const better =
      latest === undefined ||
      yearIndex > latest.yearIndex ||
      (yearIndex === latest.yearIndex && day > latest.day);
    if (better) latest = { yearIndex, day };
  }
  return latest;
}

/** Prefix recording the last recorded loss day for a policy. */
export const NON_CROP_LAST_LOSS_PREFIX = 'noncrop_last_loss:';

export function nonCropLastLossMarker(
  policyId: string,
  yearIndex: number,
  day: number,
): string {
  return `${NON_CROP_LAST_LOSS_PREFIX}${encodeURIComponent(policyId)}:${yearIndex}:${day}`;
}

/** Latest recorded loss day for a policy, if any. */
export function nonCropLastLossDay(
  applications: readonly string[],
  policyId: string,
): { readonly yearIndex: number; readonly day: number } | undefined {
  let latest: { readonly yearIndex: number; readonly day: number } | undefined;
  for (const application of applications) {
    if (!application.startsWith(NON_CROP_LAST_LOSS_PREFIX)) continue;
    const parts = application.split(':');
    if (parts.length !== 4) continue;
    if (decodeURIComponent(parts[1] ?? '') !== policyId) continue;
    const yearIndex = Number(parts[2]);
    const day = Number(parts[3]);
    if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) continue;
    if (!Number.isSafeInteger(day) || day < 1 || day > 365) continue;
    const better =
      latest === undefined ||
      yearIndex > latest.yearIndex ||
      (yearIndex === latest.yearIndex && day > latest.day);
    if (better) latest = { yearIndex, day };
  }
  return latest;
}

/** Marker recording a paid non-crop premium for a policy and crop year. */
export function nonCropPremiumPaidKey(
  policyId: string,
  yearIndex: number,
): string {
  return `noncrop_premium_paid:${policyId}:${yearIndex}`;
}

/** Marker recording a settled non-crop claim count key in programsState.funds. */
export function nonCropClaimCountKey(policyId: string): string {
  return `noncrop_claims_${policyId}`;
}

/**
 * Funds marker key for one settled loss per policy, evidence record and year.
 * Purpose: a single incident or active event may only pay one non-crop claim.
 * Owner: engine/non-crop-insurance.ts. Sync: the reference must come from
 * deriveNonCropLossCents so it cannot be chosen by the caller.
 */
export function nonCropSettledClaimKey(
  policyId: string,
  reference: string,
  yearIndex: number,
): string {
  return `noncrop_claim_settled:${encodeURIComponent(policyId)}:${encodeURIComponent(reference)}:${yearIndex}`;
}

/**
 * Reads the persisted settled-claim marker for one loss reference and year.
 * Purpose: the double-claim guard at the indemnity boundary. Callers pass the
 * result as `alreadySettled` to `claimPayoutCents` (and `claimNoticeMet`)
 * before any indemnity is computed, so a replayed claim pays zero.
 */
export function isNonCropClaimSettled(
  funds: Readonly<Record<string, number>> | undefined,
  policyId: string,
  reference: string,
  yearIndex: number,
): boolean {
  return (
    (funds?.[nonCropSettledClaimKey(policyId, reference, yearIndex)] ?? 0) > 0
  );
}

/**
 * Funds marker for the cents a non-crop policy has recovered this crop year.
 * F16-06: an annual aggregate ceiling on top of the per-incident once-key, so
 * twelve separate contained incidents cannot each recover a full sum insured.
 */
export function nonCropAnnualPaidKey(
  policyId: string,
  yearIndex: number,
): string {
  return `noncrop_annual_paid:${encodeURIComponent(policyId)}:${yearIndex}`;
}

/** Cents already recovered on one policy in one crop year. */
export function nonCropAnnualPaidCents(
  funds: Readonly<Record<string, number>> | undefined,
  policyId: string,
  yearIndex: number,
): number {
  const paid = funds?.[nonCropAnnualPaidKey(policyId, yearIndex)];
  return typeof paid === 'number' && Number.isSafeInteger(paid) && paid > 0
    ? paid
    : 0;
}

/**
 * State-derived annual aggregate ceiling: a policy can never recover more
 * than the insured asset's carried value in one crop year. No caller input
 * reaches this ceiling.
 */
export function nonCropAnnualCapCents(policy: NonCropPolicyRecord): number {
  return Math.max(
    0,
    Math.round(Math.min(policy.carriedCents, policy.sumInsuredCents)),
  );
}

/** A registered non-crop asset policy (additive state seam, read-only to status). */
export interface NonCropPolicyRecord {
  readonly policyId: string;
  readonly sumInsuredCents: number;
  readonly rate: number;
  readonly renewalDay: number;
  readonly deductibleCents: number;
  readonly carriedCents: number;
  readonly requiredCents: number;
}

/** Encodes one asset policy as an applications string. */
export function encodeNonCropPolicy(record: NonCropPolicyRecord): string {
  if (record.policyId.length === 0) {
    throw new RangeError('non-crop policy id must not be empty');
  }
  for (const [name, value] of [
    ['sum insured', record.sumInsuredCents],
    ['deductible', record.deductibleCents],
    ['carried', record.carriedCents],
    ['required', record.requiredCents],
  ] as const) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(
        `non-crop policy ${name} must be non-negative whole cents`,
      );
    }
  }
  if (!Number.isFinite(record.rate) || record.rate < 0) {
    throw new RangeError(
      'non-crop policy rate must be finite and non-negative',
    );
  }
  if (
    !Number.isSafeInteger(record.renewalDay) ||
    record.renewalDay < 1 ||
    record.renewalDay > 365
  ) {
    throw new RangeError('non-crop policy renewal day must be 1..365');
  }
  return [
    NON_CROP_POLICY_PREFIX.slice(0, -1),
    encodeURIComponent(record.policyId),
    record.sumInsuredCents,
    record.rate,
    record.renewalDay,
    record.deductibleCents,
    record.carriedCents,
    record.requiredCents,
  ].join(':');
}

/** Decodes one asset-policy applications string, or null when not a policy. */
export function decodeNonCropPolicy(
  application: string,
): NonCropPolicyRecord | null {
  if (!application.startsWith(NON_CROP_POLICY_PREFIX)) return null;
  const parts = application.split(':');
  if (parts.length !== 8) return null;
  const policyId = decodeURIComponent(parts[1] ?? '');
  const numeric = parts.slice(2).map(Number);
  if (
    policyId.length === 0 ||
    numeric.some((value) => !Number.isFinite(value))
  ) {
    return null;
  }
  const [
    sumInsuredCents,
    rate,
    renewalDay,
    deductibleCents,
    carriedCents,
    requiredCents,
  ] = numeric as [number, number, number, number, number, number];
  if (
    !Number.isSafeInteger(sumInsuredCents) ||
    !Number.isSafeInteger(renewalDay) ||
    !Number.isSafeInteger(deductibleCents) ||
    !Number.isSafeInteger(carriedCents) ||
    !Number.isSafeInteger(requiredCents)
  ) {
    return null;
  }
  return {
    policyId,
    sumInsuredCents,
    rate,
    renewalDay,
    deductibleCents,
    carriedCents,
    requiredCents,
  };
}

/** Finds one registered asset policy by id, or null when absent. */
export function findNonCropPolicy(
  applications: readonly string[],
  policyId: string,
): NonCropPolicyRecord | null {
  for (const application of applications) {
    const record = decodeNonCropPolicy(application);
    if (record !== null && record.policyId === policyId) return record;
  }
  return null;
}

/**
 * Every registered non-crop asset policy, decoded from the applications seam.
 * Purpose: the record walker only stores a count under `nonCropInsurance`, so
 * this is the structured authority a status/records surface should read.
 */
export function listNonCropPolicies(
  applications: readonly string[],
): readonly NonCropPolicyRecord[] {
  const policies: NonCropPolicyRecord[] = [];
  for (const application of applications) {
    const record = decodeNonCropPolicy(application);
    if (record !== null) policies.push(record);
  }
  return policies;
}

/** Where a non-crop loss amount was derived from. */
export type NonCropLossSource = 'incident' | 'event' | 'asset';

/** A loss amount derived from recorded state rather than caller input. */
export interface NonCropLossEvidence {
  readonly lossCents: number;
  readonly source: NonCropLossSource;
  readonly reference: string;
}

/** Outcome of validating a caller loss hint against recorded evidence. */
export type NonCropLossResolution =
  | {
      readonly ok: true;
      readonly lossCents: number;
      readonly clamped: boolean;
      readonly evidence: NonCropLossEvidence;
    }
  | {
      readonly ok: false;
      readonly code: 'NO_LOSS_RECORD' | 'VALIDATION_ERROR' | 'INVALID_AMOUNT';
    };

/** Asset classes the non-crop policy registry can price. */
export type NonCropAssetClass = 'equipment' | 'structure' | 'other';

/**
 * Published base annual premium rates for insurable asset classes. The
 * `'other'` class is not insurable (`hasInsuredAsset` rejects it), so no dead
 * rate is advertised for it.
 */
export const NON_CROP_BASE_RATE_PCT: Readonly<
  Record<Exclude<NonCropAssetClass, 'other'>, number>
> = {
  equipment: 2,
  structure: 1.5,
};

/** Asset class resolved from a real machine, equipment or structure id. */
export function nonCropAssetClass(
  state: FarmState,
  policyId: string,
): NonCropAssetClass {
  const machine = (state.machinery?.machines ?? []).find(
    (candidate) =>
      candidate.machineId === policyId || candidate.equipmentId === policyId,
  );
  if (machine !== undefined) return 'equipment';
  if ((state.structures ?? []).some((structure) => structure.id === policyId)) {
    return 'structure';
  }
  return 'other';
}

/** State-derived premium rate for a policy's insured asset. */
export function nonCropRateForAsset(
  state: FarmState,
  policyId: string,
): number {
  const assetClass = nonCropAssetClass(state, policyId);
  if (assetClass === 'other') {
    throw new RangeError('asset is not insurable');
  }
  return NON_CROP_BASE_RATE_PCT[assetClass] / 100;
}

/**
 * Returns whether a policy id names a real machine, equipment item or
 * structure. The `'other'` class is only a resolution failure and is not a
 * valid asset to insure.
 */
export function hasInsuredAsset(state: FarmState, policyId: string): boolean {
  return nonCropAssetClass(state, policyId) !== 'other';
}

/** Book value of the asset a policy insures, matched by asset id. */
function insuredAssetValueCents(
  state: FarmState,
  policyId: string,
): { readonly valueCents: number; readonly reference: string } | null {
  for (const machine of state.machinery?.machines ?? []) {
    if (machine.machineId !== policyId && machine.equipmentId !== policyId) {
      continue;
    }
    const value = Math.round(assetFullConditionValueCents(machine));
    if (Number.isSafeInteger(value) && value > 0) {
      return { valueCents: value, reference: machine.machineId };
    }
  }
  for (const structure of state.structures ?? []) {
    if (structure.id !== policyId) continue;
    // NCA-07: coinsurance and the sum-insured cap price the replacement
    // (full-condition) basis, not the storm-reduced resale value.
    const value = Math.round(assetFullConditionValueCents(structure));
    if (Number.isSafeInteger(value) && value > 0) {
      return { valueCents: value, reference: structure.id };
    }
  }
  return null;
}

/** Replacement book value of the asset a policy insures, or null when unknown. */
export function nonCropAssetValueCents(
  state: FarmState,
  policyId: string,
): number | null {
  return insuredAssetValueCents(state, policyId)?.valueCents ?? null;
}

/**
 * Coinsurance requirement for a policy: the published share of the insured
 * asset's replacement value. The stored `requiredCents` can equal
 * `sumInsured × 80%`, which never penalises under-insurance against the real
 * asset. `perilBacked: false` and unknown asset value keep the persisted requirement.
 */
export function nonCropRequiredCents(
  state: FarmState,
  policy: NonCropPolicyRecord,
  options: { readonly perilBacked?: boolean } = {},
): number {
  if (options.perilBacked === false) {
    return policy.requiredCents > 0
      ? policy.requiredCents
      : Math.round(policy.sumInsuredCents * COINSURANCE_REQUIRED_PCT);
  }
  const assetValueCents = nonCropAssetValueCents(state, policy.policyId);
  if (assetValueCents !== null && assetValueCents > 0) {
    return Math.max(1, Math.round(assetValueCents * COINSURANCE_REQUIRED_PCT));
  }
  if (policy.requiredCents > 0) return policy.requiredCents;
  return Math.round(policy.sumInsuredCents * COINSURANCE_REQUIRED_PCT);
}

/** Derives the documented loss for a policy from an incident, event or asset. */
export function deriveNonCropLossCents(
  state: FarmState,
  policy: NonCropPolicyRecord,
  recordIds: {
    readonly incidentId?: string;
    readonly eventId?: string;
  } = {},
): NonCropLossEvidence | null {
  const asset = insuredAssetValueCents(state, policy.policyId);
  const assetIds = new Set<string>(
    asset === null ? [policy.policyId] : [policy.policyId, asset.reference],
  );
  const incidentId = recordIds.incidentId ?? '';
  if (incidentId.length > 0) {
    const incident = (state.extendedSystems?.incidents ?? []).find(
      (candidate) => candidate.id === incidentId,
    );
    if (incident !== undefined) {
      // F16-06: a contained incident stops accruing Night loss. Paying it
      // again here (or falling through to the bare-asset full-value fallback)
      // lets a completed playbook mint an indemnity for a loss that no longer
      // exists. Fail closed: the only state-derived incident loss responds
      // while the incident is still open or escalated.
      if (incident.status === 'contained') return null;
      // NCA-01: an incident is evidence only when it is bound to the insured
      // asset and records an actual asset write-down. A self-reported incident
      // with no damaged asset can never mint an indemnity.
      const boundAssets = incident.assetIds ?? [];
      const boundToPolicy = boundAssets.some((id) => assetIds.has(id));
      const recordedDamageCents = incident.damageWriteDownCents ?? 0;
      if (
        !boundToPolicy ||
        !Number.isSafeInteger(recordedDamageCents) ||
        recordedDamageCents <= 0
      ) {
        return null;
      }
      const documentedLossCents = incidentDocumentedLossCents(
        incident,
        incident.kind,
        state.clock.yearIndex * 365 + state.clock.day,
      );
      const lossCents = Math.min(
        documentedLossCents,
        recordedDamageCents,
        asset?.valueCents ?? policy.sumInsuredCents,
        policy.sumInsuredCents,
      );
      if (lossCents > 0) {
        return {
          lossCents,
          source: 'incident',
          reference: incident.id,
        };
      }
    }
  }
  const eventId = recordIds.eventId ?? '';
  if (eventId.length > 0 && asset !== null) {
    // Match either the visible event `id` (EV-...) or the catalog `eventId`
    // (breakdown). When several active events share a catalog id, prefer the
    // one actually bound to this policy's asset.
    const eventMatches = (state.events ?? []).filter(
      (candidate) =>
        (candidate.id === eventId || candidate.eventId === eventId) &&
        candidate.yearIndex === state.clock.yearIndex &&
        state.clock.ticks >= candidate.startTick &&
        state.clock.ticks <= candidate.expiresAtTick,
    );
    const event =
      eventMatches.find((candidate) => {
        if (candidate.targetMachineId === policy.policyId) return true;
        return (candidate.damagedAssetIds ?? []).some((id) => assetIds.has(id));
      }) ?? eventMatches[0];
    if (event !== undefined) {
      const damagedAssetIds = event.damagedAssetIds ?? [];
      const damagedPolicyAsset = damagedAssetIds.some((id) => assetIds.has(id));
      const targetMatches = event.targetMachineId === policy.policyId;
      if (targetMatches || damagedPolicyAsset) {
        const recordedDamageCents = event.damageWriteDownCents;
        // NCA-04: a structure damaged by an event pays only when the event
        // recorded the asset id and the write-down; a bound asset with no
        // recorded damage fails closed.
        if (
          damagedPolicyAsset &&
          (recordedDamageCents === undefined || recordedDamageCents <= 0)
        ) {
          return null;
        }
        const derived = eventLossCents({
          eventId: event.eventId,
          severity: event.severity,
          rawSeverity: event.rawSeverity,
          exposureCents: asset.valueCents,
          compoundFactor: event.compoundFactor,
        });
        const lossCents = Math.min(
          derived,
          recordedDamageCents !== undefined && recordedDamageCents > 0
            ? recordedDamageCents
            : derived,
          asset.valueCents,
          policy.sumInsuredCents,
        );
        if (lossCents > 0) {
          return { lossCents, source: 'event', reference: event.id };
        }
      }
    }
  }
  if (asset !== null) {
    const lossCents = Math.min(asset.valueCents, policy.sumInsuredCents);
    if (lossCents > 0) {
      return { lossCents, source: 'asset', reference: asset.reference };
    }
  }
  return null;
}

/** Resolves a caller loss hint against the state-derived loss for a policy. */
export function resolveNonCropLoss(
  state: FarmState,
  policy: NonCropPolicyRecord,
  hint: number | undefined,
  recordIds: {
    readonly incidentId?: string;
    readonly eventId?: string;
  } = {},
): NonCropLossResolution {
  if (hint !== undefined) {
    if (!Number.isSafeInteger(hint) || hint <= 0) {
      return { ok: false, code: 'VALIDATION_ERROR' };
    }
    if (hint > policy.sumInsuredCents) {
      return { ok: false, code: 'INVALID_AMOUNT' };
    }
  }
  const evidence = deriveNonCropLossCents(state, policy, recordIds);
  if (evidence === null) return { ok: false, code: 'NO_LOSS_RECORD' };
  const lossCents =
    hint === undefined
      ? evidence.lossCents
      : Math.min(hint, evidence.lossCents);
  return {
    ok: true,
    lossCents,
    clamped: lossCents !== (hint ?? evidence.lossCents),
    evidence,
  };
}

/** Latest re-enrolment day recorded for a policy, if any. */
export function nonCropReEnrolledDay(
  applications: readonly string[],
  policyId: string,
): number | undefined {
  let latest: number | undefined;
  for (const application of applications) {
    if (!application.startsWith(NON_CROP_REENROLL_PREFIX)) continue;
    const parts = application.split(':');
    if (parts.length !== 3 && parts.length !== 4) continue;
    if (decodeURIComponent(parts[1] ?? '') !== policyId) continue;
    const day = Number(parts[parts.length - 1]);
    if (Number.isSafeInteger(day) && (latest === undefined || day > latest)) {
      latest = day;
    }
  }
  return latest;
}

/** Replaces the applications list while preserving the funds seam. */
function withApplications(
  state: FarmState,
  applications: readonly string[],
): FarmState {
  return {
    ...state,
    programsState: {
      applications: [...applications],
      funds: state.programsState?.funds ?? {},
    },
  };
}

/** Posts the annual non-crop premium on each active policy's renewal day. */
export function settleDueNonCropPremiums(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const applications = state.programsState?.applications ?? [];
  const policies = applications
    .map((entry) => decodeNonCropPolicy(entry))
    .filter((record) => record !== null);
  if (policies.length === 0) return state;
  let next = state;
  const apps = [...applications];
  let appsChanged = false;
  for (const policy of policies) {
    if (policy === null) continue;
    const paidKey = nonCropPremiumPaidKey(policy.policyId, clock.yearIndex);
    if (apps.includes(paidKey)) continue;
    const reEnrolled = nonCropReEnrolledDay(apps, policy.policyId);
    if (
      !policyActive(policy.renewalDay, clock.day, reEnrolled, {
        yearIndex: clock.yearIndex,
        lapsedYearIndex: nonCropLapsedYear(apps, policy.policyId),
        reEnrolledYearIndex: nonCropReEnrolledYear(apps, policy.policyId),
      })
    ) {
      const lapseKey = `noncrop_lapsed:${policy.policyId}:${clock.yearIndex}`;
      if (!apps.includes(lapseKey)) {
        apps.push(lapseKey);
        appsChanged = true;
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-NONCROP-LAPSED-${policy.policyId}-${clock.yearIndex}`,
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'NON_CROP_LAPSED',
              message: `Non-crop policy ${policy.policyId} lapsed; re-enrol before claiming`,
            },
          ],
        };
      }
      continue;
    }
    if (policy.renewalDay !== clock.day) continue;
    const inspection = findNonCropInspection(
      apps,
      policy.policyId,
      clock.yearIndex,
    );
    if (inspection !== null && !inspection.renewalOffered) {
      const lapseKey = `noncrop_lapsed:${policy.policyId}:${clock.yearIndex}`;
      if (!apps.includes(lapseKey)) {
        apps.push(lapseKey);
        appsChanged = true;
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-NONCROP-LAPSED-${policy.policyId}-${clock.yearIndex}`,
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'NON_CROP_LAPSED',
              message: `Non-crop policy ${policy.policyId} renewal refused by the underwriter (${inspection.exclusions.join(', ')})`,
            },
          ],
        };
      }
      continue;
    }
    const claimCount =
      next.programsState?.funds?.[nonCropClaimCountKey(policy.policyId)] ?? 0;
    const premium = nonCropBilledPremiumCents(policy, claimCount, inspection);
    if (premium > 0) {
      const ledger = postLedgerEntry(
        next.ledger,
        clock,
        `Non-crop premium ${policy.policyId}`,
        [
          {
            accountId: 'insurance',
            direction: 'debit',
            amountCents: premium,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: premium,
          },
        ],
      );
      next = {
        ...next,
        ledger,
        finance: {
          ...next.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
      };
    }
    apps.push(paidKey);
    appsChanged = true;
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: `NOTICE-NONCROP-PREMIUM-${policy.policyId}-${clock.yearIndex}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'NON_CROP_PREMIUM_DUE',
          message: `Non-crop premium posted for ${policy.policyId} (${premium}c)`,
        },
      ],
    };
  }
  return appsChanged ? withApplications(next, apps) : next;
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
  readonly carriedCents?: number;
  readonly replacementValueCents: number;
  readonly rate: number;
  readonly renewalDay: number;
  readonly currentDay: number;
  readonly reEnrolledDay?: number;
  readonly claimCount?: number;
  readonly exclusions?: readonly string[];
  readonly inspection?: UnderwriterInspection | null;
  readonly yearContext?: NonCropPolicyYearContext;
}): NonCropPolicyStatus {
  const requiredPct = COINSURANCE_REQUIRED_PCT;
  const replacement = input.replacementValueCents;
  const carried = input.carriedCents ?? input.sumInsuredCents;
  const active = policyActive(
    input.renewalDay,
    input.currentDay,
    input.reEnrolledDay,
    input.yearContext,
  );
  const claims = input.claimCount ?? 0;
  const inspectionUplift = input.inspection?.premiumUpliftPct ?? 0;
  const premium = Math.round(
    renewalPremiumCents(
      nonCropPremiumCents(input.sumInsuredCents, input.rate),
      claims,
    ) *
      (1 + inspectionUplift),
  );
  const requiredCents = replacement > 0 ? replacement * requiredPct : 0;
  return {
    sumInsuredCents: input.sumInsuredCents,
    replacementValueCents: replacement,
    coinsurancePct:
      requiredCents > 0 ? Math.min(1, carried / requiredCents) : 1,
    penaltyFactor:
      replacement > 0
        ? coinsurancePenaltyFactor(carried, replacement, requiredPct)
        : 1,
    premiumCents: premium,
    renewalDay: input.renewalDay,
    active,
    exclusions: input.exclusions ?? input.inspection?.exclusions ?? [],
  };
}
