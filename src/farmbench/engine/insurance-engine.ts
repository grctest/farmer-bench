/** Defines insurance policies and evaluates coverage, premiums, and insured losses. */
import { rmaPreventedPlantingFactor, type RmaCropId } from './calibrated-finance.ts';
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';

export interface InsurancePolicy {
  readonly policyId: string;
  readonly coverageLevel: number;
  readonly unitStructure: 'basic' | 'enterprise';
  readonly fields: readonly string[];
  readonly insuredAcres: number;
  readonly aph: number;
  readonly projectedPriceCents: number;
  readonly premiumCents: number;
  readonly subsidyPct: number;
  readonly salesClosingDay: number;
  readonly acreageReportDay: number;
  readonly premiumDueDay: number;
  /** Insured crop; defaults to corn for legacy policies. */
  readonly cropId?: string;
  /** Year-end indemnity already paid on this policy (prevents double pay). */
  readonly settledYear?: number;
  readonly settledCents?: number;
  /** Crop year a loss was reported for the K4 claim workflow. */
  readonly claimYearIndex?: number;
  /** Loss day the agent is reporting (1..365 of the claim year). */
  readonly claimLossDay?: number;
  /** Day the loss was reported (1..365 of the claim year). */
  readonly claimReportedDay?: number;
  /** Whether the report arrived inside the 72-hour notice window. */
  readonly claimNoticeMet?: boolean;
  /** Adjuster hold clears on this crop-year day; settlement waits for it. */
  readonly adjusterHoldUntilDay?: number;
  /** Whether claim documents were complete when the loss was reported. */
  readonly claimDocumentsComplete?: boolean;
}

// @lat: [[information-programs#Information, programs, and insurance#Insurance]]
/** Creates an insurance policy from the selected coverage and premium terms. */
export function createInsurancePolicy(input: {
  policyId: string;
  coverageLevel: number;
  unitStructure: 'basic' | 'enterprise';
  fields: readonly string[];
  insuredAcres: number;
  aph: number;
  projectedPriceCents: number;
  subsidyPct: number;
  premiumRate: number;
  cropId?: string;
}): InsurancePolicy {
  const liability =
    input.aph *
    input.coverageLevel *
    (input.projectedPriceCents / 100) *
    input.insuredAcres;
  const premiumCents = Math.round(liability * input.premiumRate * 100);
  return {
    policyId: input.policyId,
    coverageLevel: input.coverageLevel,
    unitStructure: input.unitStructure,
    fields: input.fields,
    insuredAcres: input.insuredAcres,
    aph: input.aph,
    projectedPriceCents: input.projectedPriceCents,
    premiumCents,
    subsidyPct: input.subsidyPct,
    salesClosingDay: 15,
    acreageReportDay: 137,
    premiumDueDay: 200,
    ...(input.cropId === undefined ? {} : { cropId: input.cropId }),
  };
}

/** Calculates the insurance indemnity owed for a covered loss. */
export function indemnityCents(
  guaranteedYield: number,
  actualYield: number,
  priceCents: number,
  acres: number,
): number {
  const shortfall = Math.max(0, guaranteedYield - actualYield);
  return Math.round(shortfall * priceCents * acres);
}

/** Calculates the planting loss attributable to an insured event. */
export function preventedPlantingCents(
  acres: number,
  guaranteeCentsPerAcre: number,
  factor = 0.55,
): number {
  return Math.round(acres * guaranteeCentsPerAcre * factor);
}

/** Prevented-planting indemnity using the calibrated crop factor (55/60%). */
export function preventedPlantingCentsForCrop(
  acres: number,
  guaranteeCentsPerAcre: number,
  crop: RmaCropId,
): number {
  return preventedPlantingCents(
    acres,
    guaranteeCentsPerAcre,
    rmaPreventedPlantingFactor(crop),
  );
}

/** Approved actual production history from the most recent 4-10 crop years. */
export function aphYieldFromHistory(
  yields: readonly number[],
  options: {
    readonly minimumYears?: number;
    readonly maximumYears?: number;
    readonly replacementYield?: number;
  } = {},
): number {
  const minimumYears = options.minimumYears ?? 4;
  const maximumYears = options.maximumYears ?? 10;
  if (!Number.isInteger(minimumYears) || minimumYears < 1) {
    throw new RangeError('minimum APH years must be a positive integer');
  }
  if (!Number.isInteger(maximumYears) || maximumYears < minimumYears) {
    throw new RangeError('maximum APH years must be at least the minimum');
  }
  if (yields.some((value) => !Number.isFinite(value) || value < 0)) {
    throw new RangeError('APH yields must be finite and non-negative');
  }
  const recent = yields.slice(-maximumYears);
  if (recent.length === 0) {
    if (options.replacementYield === undefined) {
      throw new RangeError(
        'APH history is empty and no replacement yield was supplied',
      );
    }
    return options.replacementYield;
  }
  const filled = [...recent];
  while (filled.length < minimumYears) {
    filled.push(options.replacementYield ?? recent[recent.length - 1] ?? 0);
  }
  return (
    Math.round(
      (filled.reduce((total, value) => total + value, 0) / filled.length) *
        1000,
    ) / 1000
  );
}

/** Subsidised premium paid by the producer after the federal share. */
export function insuranceSubsidyCents(
  grossPremiumCents: number,
  subsidyPct: number,
): number {
  if (!Number.isSafeInteger(grossPremiumCents) || grossPremiumCents < 0) {
    throw new RangeError('gross premium must be non-negative whole cents');
  }
  if (!Number.isFinite(subsidyPct) || subsidyPct < 0 || subsidyPct > 1) {
    throw new RangeError('subsidy share must be in [0, 1]');
  }
  return Math.max(0, Math.round(grossPremiumCents * (1 - subsidyPct)));
}

/** Named insurance appeal reason variant used across insurance engine. */
export type InsuranceAppealReason =
  | 'accepted'
  | 'late'
  | 'insufficient_evidence'
  | 'not_denied';

/** Structured insurance appeal result exchanged between insurance engine callers. */
export interface InsuranceAppealResult {
  readonly overturned: boolean;
  readonly paidCents: number;
  readonly deadlineDay: number;
  readonly reason: InsuranceAppealReason;
}

/** Scheduled-item kind for a pending prevented-planting settlement. */
export const PREVENTED_PLANTING_KIND = 'prevented_planting_payment';

/** Settles due prevented-planting payments as other-income indemnity. */
export function settleDuePreventedPlanting(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const due = state.scheduled.filter(
    (item) =>
      item.kind === PREVENTED_PLANTING_KIND &&
      (item.dueYearIndex ?? clock.yearIndex) === clock.yearIndex &&
      item.dueDay === clock.day &&
      (item.amountCents ?? 0) > 0,
  );
  if (due.length === 0) return state;
  let next = state;
  for (const item of due) {
    const amountCents = item.amountCents ?? 0;
    const ledger = postLedgerEntry(
      next.ledger,
      clock,
      `Prevented-planting indemnity: ${item.productId ?? item.id}`,
      [
        {
          accountId: 'cash',
          direction: 'debit',
          amountCents,
        },
        {
          accountId: 'other_income',
          direction: 'credit',
          amountCents,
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
      scheduled: next.scheduled.filter(
        (scheduledItem) => scheduledItem.id !== item.id,
      ),
      notices: [
        ...next.notices,
        {
          id: `NOTICE-PREVENTED-PLANTING-${item.id}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'PREVENTED_PLANTING_PAID',
          message: `Prevented-planting indemnity paid: ${amountCents}c`,
        },
      ],
    };
  }
  return next;
}

/** Reviews a denied claim appeal against the 60-day evidence window. */
export function insuranceAppealDecision(input: {
  readonly deniedCents: number;
  readonly denied: boolean;
  readonly lossDay: number;
  readonly appealDay: number;
  readonly evidenceComplete: boolean;
  readonly windowDays?: number;
}): InsuranceAppealResult {
  if (!Number.isFinite(input.deniedCents) || input.deniedCents < 0) {
    throw new RangeError('denied claim amount must be non-negative');
  }
  const windowDays = input.windowDays ?? 60;
  const deadlineDay = input.lossDay + windowDays;
  if (!input.denied) {
    return {
      overturned: false,
      paidCents: 0,
      deadlineDay,
      reason: 'not_denied',
    };
  }
  if (input.appealDay > deadlineDay) {
    return {
      overturned: false,
      paidCents: 0,
      deadlineDay,
      reason: 'late',
    };
  }
  if (!input.evidenceComplete) {
    return {
      overturned: false,
      paidCents: 0,
      deadlineDay,
      reason: 'insufficient_evidence',
    };
  }
  return {
    overturned: true,
    paidCents: Math.round(input.deniedCents),
    deadlineDay,
    reason: 'accepted',
  };
}

/** Crop-insurance notice window: a loss must be reported within 72 hours. */
export const CROP_CLAIM_NOTICE_DAYS = 3;

/** Provisional adjuster hold after a reported crop loss, in crop-year days. */
export const CROP_ADJUSTER_HOLD_DAYS = 7;

/** Structured crop-loss report exchanged between insurance claim callers. */
export interface CropLossReportInput {
  readonly lossDay: number;
  readonly reportedDay: number;
  readonly yearIndex?: number;
  readonly documentsComplete?: boolean;
}

/** Result of recording a crop-loss report on a policy. */
export interface CropLossReport {
  readonly noticeMet: boolean;
  readonly adjusterHoldUntilDay: number;
  readonly documentsComplete: boolean;
  readonly deadlineDay: number;
}

/** Records a crop-loss notice, adjuster hold and document status on a policy. */
export function reportCropLossNotice(
  policy: InsurancePolicy,
  input: CropLossReportInput,
  yearIndex: number,
): InsurancePolicy {
  if (
    !Number.isSafeInteger(input.lossDay) ||
    input.lossDay < 1 ||
    input.lossDay > 365
  ) {
    throw new RangeError('loss day must be an integer from 1 to 365');
  }
  if (
    !Number.isSafeInteger(input.reportedDay) ||
    input.reportedDay < 1 ||
    input.reportedDay > 365
  ) {
    throw new RangeError('reported day must be an integer from 1 to 365');
  }
  if (input.reportedDay < input.lossDay) {
    throw new RangeError('a loss cannot be reported before it happens');
  }
  if (policy.settledYear === yearIndex) {
    throw new RangeError('a settled policy cannot accept a new loss report');
  }
  const noticeMet = input.reportedDay - input.lossDay <= CROP_CLAIM_NOTICE_DAYS;
  const documentsComplete = input.documentsComplete === true;
  return {
    ...policy,
    claimYearIndex: yearIndex,
    claimLossDay: input.lossDay,
    claimReportedDay: input.reportedDay,
    claimNoticeMet: noticeMet,
    adjusterHoldUntilDay: input.reportedDay + CROP_ADJUSTER_HOLD_DAYS,
    claimDocumentsComplete: documentsComplete,
  };
}

const CROP_CLAIM_BLOCK_REASONS = [
  'no_claim',
  'late_notice',
  'missing_documents',
  'adjuster_hold',
] as const;

/** Named crop-claim block reason variant used across insurance settlement. */
export type CropClaimBlockReason = (typeof CROP_CLAIM_BLOCK_REASONS)[number];

/** Result of checking whether a crop claim clears settlement. */
export interface CropClaimReadiness {
  readonly ready: boolean;
  readonly reason: CropClaimBlockReason | 'ready';
}

/** Checks the 72-hour notice, adjuster hold and document rules for a policy. */
export function cropClaimReadiness(
  policy: InsurancePolicy,
  yearIndex: number,
  day: number,
): CropClaimReadiness {
  if (
    policy.claimYearIndex !== yearIndex ||
    policy.claimLossDay === undefined ||
    policy.claimReportedDay === undefined
  ) {
    return { ready: false, reason: 'no_claim' };
  }
  if (policy.claimNoticeMet !== true)
    return { ready: false, reason: 'late_notice' };
  if (policy.claimDocumentsComplete !== true) {
    return { ready: false, reason: 'missing_documents' };
  }
  if (
    policy.adjusterHoldUntilDay === undefined ||
    day < policy.adjusterHoldUntilDay
  ) {
    return { ready: false, reason: 'adjuster_hold' };
  }
  return { ready: true, reason: 'ready' };
}
