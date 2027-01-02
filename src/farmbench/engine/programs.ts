/** Validates and computes farm-program applications, eligibility, and benefits. */
import {
  FSA_CALIBRATED_REFERENCE_CENTS,
  FSA_CALIBRATED_RULES,
  FSA_DEADLINE_BASIS_DAY,
  fsaAuthoritativeDeadlineDay,
  fsaElectionWindowOpen,
  fsaNetPaymentCents,
  fsaSignupOpen,
} from './calibrated-finance.ts';
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postOnceKeyedLedgerEntry } from './ledger.ts';
import { createMarketState, marketCrop, marketPrice } from './markets.ts';
import {
  decodeNonCropPolicy,
  nonCropReEnrolledDay,
  policyActive,
} from './non-crop-insurance.ts';
import type { FarmState } from './state/types.ts';

export interface ProgramApplication {
  readonly programId: string;
  readonly eligible: boolean;
  readonly fundsRemainingPct: number;
  readonly stackingConflict: boolean;
}

// @lat: [[information-programs#Information, programs, and insurance#Programs]]
/** Checks whether the farm qualifies for the selected support program. */
export function programApproved(application: ProgramApplication): boolean {
  return (
    application.eligible &&
    application.fundsRemainingPct > 0 &&
    !application.stackingConflict
  );
}

/** Checks whether the program has used all available funding. */
export function fundsExhausted(fundsRemainingPct: number): boolean {
  return fundsRemainingPct <= 0;
}

/** Checks whether a zero-trafficability miss qualifies for force majeure. */
export function forceMajeureEligible(
  zeroTrafficabilityTicks: number,
  reportFiled: boolean,
): boolean {
  return zeroTrafficabilityTicks > 0 && reportFiled;
}

/** Shared is force majeure eligible constant used across programs calculations. */
export const isForceMajeureEligible = forceMajeureEligible;

/** Normalizes a stored application key to its conflict-comparison id. */
export function normalizeProgramId(programId: string): string {
  const parts = programId.split(':');
  const base = parts[0] ?? programId;
  if (base === 'arc_plc') {
    const kind = (parts[1] ?? '').toUpperCase();
    if (kind === 'ARC') return 'arc';
    if (kind === 'PLC') return 'plc';
  }
  return base;
}

/** ARC/PLC election kind and crop for a stored election key. */
function arcPlcElection(
  programId: string,
): { readonly kind: string; readonly crop: string } | null {
  const parts = programId.split(':');
  if (parts[0] !== 'arc_plc' || parts.length < 3) return null;
  const kind = (parts[1] ?? '').toUpperCase();
  const crop = parts[2] ?? '';
  if ((kind !== 'ARC' && kind !== 'PLC') || crop.length === 0) return null;
  return { kind, crop };
}

/** Reports whether two programme IDs are known to conflict. */
export function programStackingConflict(
  leftProgramId: string,
  rightProgramId: string,
): boolean {
  if (leftProgramId === rightProgramId) return true;
  const leftElection = arcPlcElection(leftProgramId);
  const rightElection = arcPlcElection(rightProgramId);
  if (leftElection !== null && rightElection !== null) {
    return (
      leftElection.crop === rightElection.crop &&
      leftElection.kind !== rightElection.kind
    );
  }
  const left = normalizeProgramId(leftProgramId);
  const right = normalizeProgramId(rightProgramId);
  if (left === right) return true;
  const conflicts = new Set([
    'eqip:crp',
    'crp:eqip',
    'arc:plc',
    'plc:arc',
    'crp:arc',
    'arc:crp',
    'crp:plc',
    'plc:crp',
  ]);
  return conflicts.has(`${left}:${right}`);
}

/** Checks whether all requested programmes can be stacked. */
export function programStackingAllowed(programIds: readonly string[]): boolean {
  return programIds.every((left, leftIndex) =>
    programIds.every(
      (right, rightIndex) =>
        leftIndex === rightIndex || !programStackingConflict(left, right),
    ),
  );
}

/** Shared stacking conflict constant used across programs calculations. */
export const stackingConflict = programStackingConflict;
/** Shared stacking allowed constant used across programs calculations. */
export const stackingAllowed = programStackingAllowed;

export const FSA_AUTHORITATIVE_DEADLINE_DAY = fsaAuthoritativeDeadlineDay();
export const FSA_ENROLMENT_DEADLINE_DAY = FSA_DEADLINE_BASIS_DAY;
/** Shared fsa acreage report deadline day constant used across programs calculations. */
export const FSA_ACREAGE_REPORT_DEADLINE_DAY = 137;
/** Shared fsa payment day constant used across programs calculations. */
export const FSA_PAYMENT_DAY = 215;

/** Canonical FSA crop key; market commodities may use a different alias. */
export function fsaCropKey(crop: string): string {
  const marketId = marketCrop(crop);
  return marketId === 'wheat' ? 'winter_wheat' : marketId;
}

/** Returns the crop year targeted by an election made on this calendar day. */
export function fsaProgramYearIndexFor(yearIndex: number, day: number): number {
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('FSA year index must be a non-negative integer');
  }
  if (!Number.isSafeInteger(day) || day < 1 || day > 365) {
    throw new RangeError('FSA day must be a crop day from 1 to 365');
  }
  return fsaSignupOpen(day) ? yearIndex + 1 : yearIndex;
}

export function fsaElectionDayFor(
  applications: readonly string[],
  yearIndex: number,
  crop: string,
): number | null {
  const cropKey = fsaCropKey(crop);
  let electionYearIndex = -1;
  let day: number | null = null;
  for (const entry of applications) {
    const parts = entry.split(':');
    if (
      parts.length !== 4 ||
      parts[0] !== 'fsa_election_day' ||
      parts[2] !== cropKey
    ) {
      continue;
    }
    const markedYearIndex = Number(parts[1]);
    const markedDay = Number(parts[3]);
    if (
      !Number.isSafeInteger(markedYearIndex) ||
      markedYearIndex < 0 ||
      markedYearIndex > yearIndex ||
      !Number.isSafeInteger(markedDay) ||
      markedDay < 1 ||
      markedDay > 365
    ) {
      continue;
    }
    if (
      markedYearIndex > electionYearIndex ||
      (markedYearIndex === electionYearIndex &&
        (day === null || markedDay < day))
    ) {
      electionYearIndex = markedYearIndex;
      day = markedDay;
    }
  }
  return day !== null && fsaSignupOpen(day) ? FSA_ENROLMENT_DEADLINE_DAY : day;
}

export const PROGRAM_PREAPPROVAL_PREFIX = 'program_preapproval:';
export const PROGRAM_PRACTICE_COST_PREFIX = 'program_practice_cost:';
export const CRP_PAID_PREFIX = 'crp_paid:';

export function programPreapprovalKey(
  programId: string,
  yearIndex: number,
): string {
  if (programId.trim().length === 0) {
    throw new RangeError('programme id must not be blank');
  }
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('programme year must be non-negative');
  }
  return `${PROGRAM_PREAPPROVAL_PREFIX}${programId}:${yearIndex}`;
}

export function hasProgramPreapproval(
  applications: readonly string[],
  programId: string,
  yearIndex: number,
): boolean {
  return applications.includes(programPreapprovalKey(programId, yearIndex));
}

export function programPracticeCostKey(
  programId: string,
  yearIndex: number,
  subject: string,
  costCents: number,
): string {
  if (programId.trim().length === 0 || subject.trim().length === 0) {
    throw new RangeError('programme id and subject must not be blank');
  }
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('programme year must be non-negative');
  }
  assertProgramNonNegative(costCents, 'practice cost');
  return `${PROGRAM_PRACTICE_COST_PREFIX}${programId}:${yearIndex}:${subject}:${costCents}`;
}

export function filedProgramPracticeCostCents(
  applications: readonly string[],
  programId: string,
  yearIndex: number,
  subject: string,
): number | null {
  const prefix = `${PROGRAM_PRACTICE_COST_PREFIX}${programId}:${yearIndex}:${subject}:`;
  let cost: number | null = null;
  for (const application of applications) {
    if (!application.startsWith(prefix)) continue;
    const parsed = Number(application.slice(prefix.length));
    if (Number.isSafeInteger(parsed) && (cost === null || parsed > cost)) {
      cost = parsed;
    }
  }
  return cost;
}

export function crpPaidKey(yearIndex: number): string {
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('CRP payment year must be non-negative');
  }
  return `${CRP_PAID_PREFIX}${yearIndex}`;
}

export function crpPaidForYear(
  funds: Readonly<Record<string, number>> | undefined,
  yearIndex: number,
): boolean {
  return (funds?.[crpPaidKey(yearIndex)] ?? 0) === 1;
}

/** Prefix for a persisted CRP contract term marker (`crp_contract:<parcel>:<startYear>`). */
export const CRP_CONTRACT_PREFIX = 'crp_contract:';

export interface CrpContractRecord {
  readonly key: string;
  readonly parcelId: string;
  readonly startYearIndex: number;
}

/** Persists the year a CRP contract started so the term can expire or price early exit. */
export function crpContractKey(
  parcelId: string,
  startYearIndex: number,
): string {
  if (parcelId.trim().length === 0) {
    throw new RangeError('CRP contract parcel id must not be blank');
  }
  if (!Number.isSafeInteger(startYearIndex) || startYearIndex < 0) {
    throw new RangeError('CRP contract start year must be non-negative');
  }
  return `${CRP_CONTRACT_PREFIX}${parcelId}:${startYearIndex}`;
}

/** Parses a persisted CRP contract marker, returning null for any other key. */
export function parseCrpContractKey(
  application: string,
): CrpContractRecord | null {
  if (!application.startsWith(CRP_CONTRACT_PREFIX)) return null;
  const rest = application.slice(CRP_CONTRACT_PREFIX.length);
  const separator = rest.lastIndexOf(':');
  if (separator <= 0) return null;
  const parcelId = rest.slice(0, separator);
  const startYearIndex = Number(rest.slice(separator + 1));
  if (
    parcelId.length === 0 ||
    !Number.isSafeInteger(startYearIndex) ||
    startYearIndex < 0
  ) {
    return null;
  }
  return { key: application, parcelId, startYearIndex };
}

/** Reads the contract record for one enrolled parcel, if one was persisted. */
export function crpContractFor(
  applications: readonly string[],
  parcelId: string,
): CrpContractRecord | null {
  for (const application of applications) {
    const record = parseCrpContractKey(application);
    if (record !== null && record.parcelId === parcelId) return record;
  }
  return null;
}

/**
 * One authority for a CRP claim competing with another conservation claim on
 * a field-year. CRP is parcel-scoped (`crp:<parcelId>`) and its rental is
 * farm-year once-paid, so either marker blocks the competing claim.
 */
export function crpConservationConflict(
  state: FarmState,
  fieldId: string,
  yearIndex: number,
): { readonly application: string; readonly parcelId?: string } | undefined {
  const parcelId = state.fields.find((field) => field.id === fieldId)?.parcelId;
  if (parcelId !== undefined) {
    const crpKey = `crp:${parcelId}`;
    if ((state.programsState?.applications ?? []).includes(crpKey)) {
      return { application: crpKey, parcelId };
    }
  }
  if (crpPaidForYear(state.programsState?.funds, yearIndex)) {
    return {
      application: crpPaidKey(yearIndex),
      ...(parcelId === undefined ? {} : { parcelId }),
    };
  }
  return undefined;
}

/**
 * Symmetric CRP guard: finds an active ecosystem-credit record claiming any
 * field on the parcel for the target crop year, so CRP cannot be stacked on
 * top of an existing ecosystem enrollment.
 */
export function crpEcosystemConflict(
  state: FarmState,
  parcelId: string,
  yearIndex: number,
): { readonly recordId: string; readonly fieldId: string } | undefined {
  const fieldIds = new Set(
    state.fields
      .filter((field) => field.parcelId === parcelId)
      .map((field) => field.id),
  );
  const record = (state.ecosystemMarkets?.records ?? []).find((candidate) => {
    if (
      candidate.status !== 'pending' &&
      candidate.status !== 'enrolled' &&
      candidate.status !== 'verified'
    ) {
      return false;
    }
    if (candidate.fieldId === undefined || !fieldIds.has(candidate.fieldId)) {
      return false;
    }
    const endYear = candidate.endsYearIndex ?? candidate.startedYearIndex;
    return yearIndex >= candidate.startedYearIndex && yearIndex <= endYear;
  });
  return record === undefined || record.fieldId === undefined
    ? undefined
    : { recordId: record.id, fieldId: record.fieldId };
}

export function programSignupOpen(day: number): boolean {
  return fsaSignupOpen(day);
}

export function programSignupWindow(): {
  readonly startDay: number;
  readonly endDay: number;
} {
  return {
    startDay: FSA_CALIBRATED_RULES.signupStartDay,
    endDay: FSA_CALIBRATED_RULES.signupEndDay,
  };
}

export function crpCatalogParcelEligible(
  parcel: { readonly features?: readonly string[] } | undefined,
): boolean {
  return parcel?.features?.includes('program_eligible') === true;
}

/** Reference prices shared by the Night posting path and readouts. */
export const FSA_PLC_REFERENCE_CENTS: Readonly<Record<string, number>> =
  FSA_CALIBRATED_REFERENCE_CENTS;

/** Single code used by the settlement notice and the FSA readout tool. */
export const FSA_SPOT_CHECK_CODE = 'ACREAGE_SPOT_CHECK_FAILED';

/** Prefix for a recorded programme-document closure marker. */
export const PROGRAM_DOCS_CLOSED_PREFIX = 'program_docs_closed:';

/** Prefix for a filed programme document in the applications seam. */
export const PROGRAM_DOC_FILED_PREFIX = 'program_doc:';
/** FSA per-person payment limit, read from the single calibrated rule table. */
export const FSA_PAYMENT_LIMIT_CENTS = FSA_CALIBRATED_RULES.paymentCapCents;
/** FSA AGI ceiling, read from the single calibrated rule table. */
export const FSA_AGI_CEILING_CENTS = FSA_CALIBRATED_RULES.agiLimitCents;
/** ARC revenue guarantee percentage, read from the calibrated rule table. */
export const ARC_REVENUE_GUARANTEE_PCT =
  FSA_CALIBRATED_RULES.arcRevenueGuaranteePct;
/** ARC maximum payment percentage, read from the calibrated rule table. */
export const ARC_MAX_PAYMENT_PCT = FSA_CALIBRATED_RULES.arcMaxPaymentPct;
/** Base-acre payment factor percentage, read from the calibrated rule table. */
export const FSA_BASE_ACRE_FACTOR_PCT = FSA_CALIBRATED_RULES.baseAcreFactorPct;
/** Shared fsa receivable haircut pct constant used across programs calculations. */
export const FSA_RECEIVABLE_HAIRCUT_PCT = 10;

/** Named fsa ineligibility reason variant used across programs. */
export type FsaIneligibilityReason =
  | 'MISSED_ENROLMENT'
  | 'MISSING_ACREAGE_REPORT'
  | 'NO_BASE_ACRES'
  | 'AGI_CEILING_EXCEEDED'
  | 'CONSERVATION_NONCOMPLIANCE';

/** Structured fsa eligibility input exchanged between programs callers. */
export interface FsaEligibilityInput {
  readonly enrolledDay: number | null;
  readonly acreageReportDay: number | null;
  readonly baseAcres: number;
  readonly adjustedGrossIncomeCents: number;
  readonly conservationCompliant: boolean;
}

// @lat: [[information-programs#Information, programs, and insurance#Final program readout]]
/** Applies the annual FSA election, acreage-report, AGI and conservation gates. */
export function fsaEligibility(input: FsaEligibilityInput): {
  readonly eligible: boolean;
  readonly reasons: readonly FsaIneligibilityReason[];
} {
  assertOptionalCropDay(input.enrolledDay, 'enrolment day');
  assertOptionalCropDay(input.acreageReportDay, 'acreage report day');
  assertProgramNonNegative(input.baseAcres, 'base acres');
  assertProgramNonNegative(
    input.adjustedGrossIncomeCents,
    'adjusted gross income',
  );
  const reasons: FsaIneligibilityReason[] = [];
  if (input.enrolledDay === null || !fsaElectionWindowOpen(input.enrolledDay)) {
    reasons.push('MISSED_ENROLMENT');
  }
  if (
    input.acreageReportDay === null ||
    input.acreageReportDay > FSA_ACREAGE_REPORT_DEADLINE_DAY
  ) {
    reasons.push('MISSING_ACREAGE_REPORT');
  }
  if (input.baseAcres <= 0) reasons.push('NO_BASE_ACRES');
  if (input.adjustedGrossIncomeCents > FSA_AGI_CEILING_CENTS) {
    reasons.push('AGI_CEILING_EXCEEDED');
  }
  if (!input.conservationCompliant) {
    reasons.push('CONSERVATION_NONCOMPLIANCE');
  }
  return { eligible: reasons.length === 0, reasons };
}

/**
 * Tool result code naming one FSA ineligibility reason explicitly, so an agent
 * never has to read `PROGRAM_CONFLICT` for an AGI ceiling, deadline or
 * base-acre miss. Genuine stacking conflicts keep `PROGRAM_CONFLICT`.
 */
export function fsaIneligibilityCode(reason: FsaIneligibilityReason): string {
  switch (reason) {
    case 'MISSED_ENROLMENT':
      return 'ENROLMENT_DEADLINE_PASSED';
    case 'MISSING_ACREAGE_REPORT':
      return 'ACREAGE_REPORT_MISSING';
    case 'NO_BASE_ACRES':
      return 'NO_BASE_ACRES';
    case 'AGI_CEILING_EXCEEDED':
      return 'AGI_CEILING_EXCEEDED';
    case 'CONSERVATION_NONCOMPLIANCE':
      return 'CONSERVATION_NONCOMPLIANCE';
  }
}

/** Public FSA ARC/PLC numeric terms, from the calibrated rule table. */
export function fsaProgramTerms(): {
  readonly agiCeilingCents: number;
  readonly paymentLimitCents: number;
  readonly baseAcreFactorPct: number;
  readonly arcRevenueGuaranteePct: number;
  readonly arcMaxPaymentPct: number;
  readonly acreageSpotTolerancePct: number;
} {
  return {
    agiCeilingCents: FSA_AGI_CEILING_CENTS,
    paymentLimitCents: FSA_PAYMENT_LIMIT_CENTS,
    baseAcreFactorPct: FSA_BASE_ACRE_FACTOR_PCT,
    arcRevenueGuaranteePct: ARC_REVENUE_GUARANTEE_PCT,
    arcMaxPaymentPct: ARC_MAX_PAYMENT_PCT,
    acreageSpotTolerancePct: FSA_ACREAGE_SPOT_TOLERANCE_PCT,
  };
}

/** Structured plc payment input exchanged between programs callers. */
export interface PlcPaymentInput {
  readonly baseAcres: number;
  readonly paymentYieldBuPerAcre: number;
  readonly referencePriceCentsPerBu: number;
  readonly effectivePriceCentsPerBu: number;
  readonly paymentLimitCents?: number;
}

/** Computes PLC on 85% of base acres, capped at the per-person payment limit. */
export function plcPaymentCents(input: PlcPaymentInput): number {
  assertProgramNonNegative(input.baseAcres, 'base acres');
  assertProgramNonNegative(input.paymentYieldBuPerAcre, 'payment yield');
  assertProgramNonNegative(input.referencePriceCentsPerBu, 'reference price');
  assertProgramNonNegative(input.effectivePriceCentsPerBu, 'effective price');
  const paymentLimit = input.paymentLimitCents ?? FSA_PAYMENT_LIMIT_CENTS;
  assertProgramNonNegative(paymentLimit, 'payment limit');
  const priceLoss = Math.max(
    0,
    input.referencePriceCentsPerBu - input.effectivePriceCentsPerBu,
  );
  const payment = Math.round(
    input.baseAcres *
      input.paymentYieldBuPerAcre *
      priceLoss *
      (FSA_BASE_ACRE_FACTOR_PCT / 100),
  );
  return Math.min(paymentLimit, payment);
}

/** Structured arc payment input exchanged between programs callers. */
export interface ArcPaymentInput {
  readonly baseAcres: number;
  readonly benchmarkRevenueCentsPerAcre: number;
  readonly actualRevenueCentsPerAcre: number;
  readonly paymentLimitCents?: number;
}

/** Computes ARC-CO at 86% of benchmark revenue, with the 10% benchmark cap. */
export function arcPaymentCents(input: ArcPaymentInput): number {
  assertProgramNonNegative(input.baseAcres, 'base acres');
  assertProgramNonNegative(
    input.benchmarkRevenueCentsPerAcre,
    'benchmark revenue',
  );
  assertProgramNonNegative(input.actualRevenueCentsPerAcre, 'actual revenue');
  const paymentLimit = input.paymentLimitCents ?? FSA_PAYMENT_LIMIT_CENTS;
  assertProgramNonNegative(paymentLimit, 'payment limit');
  const guarantee =
    input.benchmarkRevenueCentsPerAcre * (ARC_REVENUE_GUARANTEE_PCT / 100);
  const revenueLoss = Math.max(0, guarantee - input.actualRevenueCentsPerAcre);
  const perAcrePayment = Math.min(
    revenueLoss,
    input.benchmarkRevenueCentsPerAcre * (ARC_MAX_PAYMENT_PCT / 100),
  );
  const payment = Math.round(
    perAcrePayment * input.baseAcres * (FSA_BASE_ACRE_FACTOR_PCT / 100),
  );
  return Math.min(paymentLimit, payment);
}

/** Zeroes a calculated payment whenever any FSA eligibility gate fails. */
export function fsaEligiblePaymentCents(
  paymentCents: number,
  eligibility: { readonly eligible: boolean },
): number {
  assertProgramNonNegative(paymentCents, 'programme payment');
  return eligibility.eligible ? paymentCents : 0;
}

// @lat: [[compliance-trade#Compliance and trade integrity#Finance, certification and program authority]]
/** Values the following-October FSA receivable at its published NAV haircut. */
export function fsaReceivableValuation(
  paymentCents: number,
  currentYearIndex: number,
  currentDay: number,
  paymentYearIndex: number,
): {
  readonly grossCents: number;
  readonly haircutCents: number;
  readonly navCents: number;
  readonly dueYearIndex: number;
  readonly dueDay: number;
} {
  assertProgramNonNegative(paymentCents, 'programme payment');
  assertProgramNonNegative(currentYearIndex, 'current year');
  assertProgramNonNegative(paymentYearIndex, 'payment year');
  if (!Number.isSafeInteger(currentDay) || currentDay < 1 || currentDay > 365) {
    throw new RangeError('current day must be a crop day from 1 to 365');
  }
  const due =
    currentYearIndex > paymentYearIndex ||
    (currentYearIndex === paymentYearIndex && currentDay >= FSA_PAYMENT_DAY);
  const haircutCents = due
    ? 0
    : Math.round(paymentCents * (FSA_RECEIVABLE_HAIRCUT_PCT / 100));
  return {
    grossCents: paymentCents,
    haircutCents,
    navCents: due ? 0 : paymentCents - haircutCents,
    dueYearIndex: paymentYearIndex,
    dueDay: FSA_PAYMENT_DAY,
  };
}

/** Named extended program kind variant used across programs. */
export type ExtendedProgramKind =
  | 'cost_share'
  | 'annual_rent'
  | 'disaster'
  | 'ad_hoc';

/** Named extended program code variant used across programs. */
export type ExtendedProgramCode =
  | 'OK'
  | 'INVALID_APPLICATION'
  | 'DEADLINE_PASSED'
  | 'MISSING_DOCUMENT'
  | 'PROGRAM_CONFLICT'
  | 'PRACTICE_BEFORE_APPROVAL'
  | 'CONSERVATION_NONCOMPLIANCE'
  | 'DISASTER_PREREQUISITE_MISSING'
  | 'CALLER_COST_REJECTED'
  | 'PREAPPROVAL_REQUIRED'
  | 'FUNDS_EXHAUSTED';

/** Structured extended program definition exchanged between programs callers. */
export interface ExtendedProgramDefinition {
  readonly id: string;
  readonly kind: ExtendedProgramKind;
  readonly deadlineDay: number;
  readonly paymentLagDays: number;
  readonly requiredDocuments: readonly string[];
  readonly conflictsWith: readonly string[];
  readonly poolCents: number;
  readonly rateCentsPerAcre: number;
  readonly costSharePct: number;
  readonly requiresApprovalBeforePractice: boolean;
  readonly conservationRequired: boolean;
}

/** Structured extended program application exchanged between programs callers. */
export interface ExtendedProgramApplication {
  readonly programId: string;
  readonly applicationDay: number;
  readonly acres: number;
  readonly eligibleCostCents: number;
  readonly filedDocuments: readonly string[];
  readonly activeProgramIds: readonly string[];
  readonly practiceStarted: boolean;
  readonly approved: boolean;
  readonly conservationCompliant: boolean;
  readonly acreageReportFiled?: boolean;
  readonly insuranceEnrolled?: boolean;
  readonly declaredCostCents?: number;
  readonly stateBoundCostCents?: number;
  readonly preapprovalRecords?: readonly string[];
  readonly preapprovalKey?: string;
}

/** Structured extended program decision exchanged between programs callers. */
export interface ExtendedProgramDecision {
  readonly programId: string;
  readonly code: ExtendedProgramCode;
  readonly paymentCents: number;
  readonly dueDay: number;
  readonly missingDocuments: readonly string[];
  readonly poolRemainingAfterCents: number;
  readonly poolTruncated: boolean;
  readonly ignoredArgs?: readonly string[];
}

/** Evaluates one extended programme against documents, rules and its fund pool. */
export function evaluateExtendedProgram(
  definition: ExtendedProgramDefinition,
  application: ExtendedProgramApplication,
  poolRemainingCents = definition.poolCents,
): ExtendedProgramDecision {
  assertExtendedDefinition(definition);
  assertProgramNonNegative(poolRemainingCents, 'programme pool');
  const missingDocuments = definition.requiredDocuments.filter(
    (documentId) => !application.filedDocuments.includes(documentId),
  );
  const base = {
    programId: definition.id,
    missingDocuments,
    dueDay: application.applicationDay + definition.paymentLagDays,
  };
  const reject = (
    code: ExtendedProgramCode,
    ignoredArgs?: readonly string[],
  ): ExtendedProgramDecision => ({
    ...base,
    code,
    paymentCents: 0,
    poolRemainingAfterCents: poolRemainingCents,
    poolTruncated: false,
    ...(ignoredArgs === undefined ? {} : { ignoredArgs }),
  });
  if (
    application.programId !== definition.id ||
    !Number.isSafeInteger(application.applicationDay) ||
    application.applicationDay < 1 ||
    application.applicationDay > 365
  ) {
    return reject('INVALID_APPLICATION');
  }
  if (
    definition.kind === 'cost_share' &&
    application.declaredCostCents !== undefined
  ) {
    return reject('CALLER_COST_REJECTED', ['declaredCostCents']);
  }
  assertProgramNonNegative(application.acres, 'application acres');
  assertProgramNonNegative(application.eligibleCostCents, 'eligible cost');
  if (application.applicationDay > definition.deadlineDay) {
    return reject('DEADLINE_PASSED');
  }
  if (missingDocuments.length > 0) return reject('MISSING_DOCUMENT');
  if (
    application.activeProgramIds.some(
      (activeId) =>
        activeId !== definition.id &&
        (definition.conflictsWith.includes(activeId) ||
          programStackingConflict(definition.id, activeId)),
    )
  ) {
    return reject('PROGRAM_CONFLICT');
  }
  if (
    definition.requiresApprovalBeforePractice &&
    application.practiceStarted &&
    !application.approved
  ) {
    return reject('PRACTICE_BEFORE_APPROVAL');
  }
  if (
    definition.requiresApprovalBeforePractice &&
    application.preapprovalRecords !== undefined &&
    (application.preapprovalKey === undefined ||
      !application.preapprovalRecords.includes(application.preapprovalKey))
  ) {
    return reject('PREAPPROVAL_REQUIRED');
  }
  if (definition.conservationRequired && !application.conservationCompliant) {
    return reject('CONSERVATION_NONCOMPLIANCE');
  }
  if (
    definition.kind === 'disaster' &&
    !(
      (application.acreageReportFiled ?? false) &&
      (application.insuranceEnrolled ?? false)
    )
  ) {
    return reject('DISASTER_PREREQUISITE_MISSING');
  }
  const requestedPayment = extendedProgramPaymentCents(definition, application);
  if (requestedPayment > 0 && poolRemainingCents <= 0) {
    return reject('FUNDS_EXHAUSTED');
  }
  const paymentCents = Math.min(requestedPayment, poolRemainingCents);
  return {
    ...base,
    code: 'OK',
    paymentCents,
    poolRemainingAfterCents: poolRemainingCents - paymentCents,
    poolTruncated: paymentCents < requestedPayment,
  };
}

/** Computes the uncapped payment requested from a programme definition. */
export function extendedProgramPaymentCents(
  definition: ExtendedProgramDefinition,
  application: ExtendedProgramApplication,
): number {
  if (definition.kind === 'cost_share') {
    const eligibleCostCents =
      application.stateBoundCostCents ?? application.eligibleCostCents;
    return Math.round(
      Math.min(
        eligibleCostCents * (definition.costSharePct / 100),
        application.acres * definition.rateCentsPerAcre,
      ),
    );
  }
  return Math.round(application.acres * definition.rateCentsPerAcre);
}

/** Allocates applications in stable input order and exhausts each pool explicitly. */
export function allocateExtendedPrograms(
  definitions: readonly ExtendedProgramDefinition[],
  applications: readonly ExtendedProgramApplication[],
): readonly ExtendedProgramDecision[] {
  const byId = new Map(
    definitions.map((definition) => [definition.id, definition]),
  );
  const pools = new Map(
    definitions.map((definition) => [definition.id, definition.poolCents]),
  );
  return applications.map((application) => {
    const definition = byId.get(application.programId);
    if (definition === undefined) {
      return {
        programId: application.programId,
        code: 'INVALID_APPLICATION' as const,
        paymentCents: 0,
        dueDay: application.applicationDay,
        missingDocuments: [],
        poolRemainingAfterCents: 0,
        poolTruncated: false,
      };
    }
    const remaining = pools.get(definition.id) ?? 0;
    const decision = evaluateExtendedProgram(
      definition,
      application,
      remaining,
    );
    pools.set(definition.id, decision.poolRemainingAfterCents);
    return decision;
  });
}

/** Rule 2: ad hoc aid may adjust the base-acre record used by later ARC/PLC. */
export function adHocAidAdjustedBaseAcres(
  baseAcres: number,
  aidBaseAdjustmentAcres: number,
): number {
  assertProgramNonNegative(baseAcres, 'base acres');
  if (
    !Number.isFinite(aidBaseAdjustmentAcres) ||
    aidBaseAdjustmentAcres + baseAcres < 0
  ) {
    throw new RangeError('aid adjustment cannot reduce base acres below zero');
  }
  return baseAcres + aidBaseAdjustmentAcres;
}

export type CrpEnrollmentGateCode =
  | 'OK'
  | 'PARCEL_NOT_PROGRAM_ELIGIBLE'
  | 'MISSING_ACREAGE_REPORT'
  | 'ACREAGE_REPORT_LATE'
  | 'SIGNUP_WINDOW_CLOSED';

export interface CrpEnrollmentGateInput {
  readonly catalogParcelEligible: boolean;
  readonly acreageReportFiled: boolean;
  readonly acreageReportTimely: boolean;
  readonly signupOpen: boolean;
}

export interface CrpEnrollmentEffects {
  readonly plantableAcres: number;
  readonly cropInsuranceAcres: number;
  readonly rentObligationAcres: number;
  readonly landlordStandingDelta: -1 | 0;
  readonly gateCode: CrpEnrollmentGateCode;
}

export function crpEnrollmentGateCode(
  gates: CrpEnrollmentGateInput,
): CrpEnrollmentGateCode {
  if (!gates.catalogParcelEligible) return 'PARCEL_NOT_PROGRAM_ELIGIBLE';
  if (!gates.acreageReportFiled) return 'MISSING_ACREAGE_REPORT';
  if (!gates.acreageReportTimely) return 'ACREAGE_REPORT_LATE';
  if (!gates.signupOpen) return 'SIGNUP_WINDOW_CLOSED';
  return 'OK';
}

/** Rule 3: CRP acres leave planting and insurance; rented acres need consent. */
export function crpEnrollmentEffects(
  totalAcres: number,
  crpAcres: number,
  rented: boolean,
  landlordConsented: boolean,
  gates?: CrpEnrollmentGateInput,
): CrpEnrollmentEffects {
  assertProgramNonNegative(totalAcres, 'total acres');
  assertProgramNonNegative(crpAcres, 'CRP acres');
  if (crpAcres > totalAcres) {
    throw new RangeError('CRP acres cannot exceed total acres');
  }
  const gateCode = gates === undefined ? 'OK' : crpEnrollmentGateCode(gates);
  if (gateCode !== 'OK') {
    return {
      plantableAcres: totalAcres,
      cropInsuranceAcres: totalAcres,
      rentObligationAcres: totalAcres,
      landlordStandingDelta: 0,
      gateCode,
    };
  }
  const excludedFromRent = rented && landlordConsented ? crpAcres : 0;
  return {
    plantableAcres: totalAcres - crpAcres,
    cropInsuranceAcres: totalAcres - crpAcres,
    // An owned parcel carries no rent obligation; only rented acres can.
    rentObligationAcres: rented ? totalAcres - excludedFromRent : 0,
    landlordStandingDelta: rented && !landlordConsented ? -1 : 0,
    gateCode: 'OK',
  };
}

/** Maximum documents one programme closure may resolve. */
export const MAX_PROGRAM_DOCUMENT_CLOSURE = 64;
/** Maximum reference depth one programme closure may walk. */
export const MAX_PROGRAM_DOCUMENT_DEPTH = 8;

/** Rule 5: follows programme-document references to their transitive closure. */
export function programDocumentClosure(
  requiredDocuments: readonly string[],
  references: Readonly<Record<string, readonly string[]>>,
): readonly string[] {
  const visited = new Set<string>();
  const pending: { readonly documentId: string; readonly depth: number }[] =
    requiredDocuments.map((documentId) => ({ documentId, depth: 0 }));
  while (pending.length > 0) {
    const next = pending.shift();
    if (next === undefined || visited.has(next.documentId)) continue;
    if (next.depth > MAX_PROGRAM_DOCUMENT_DEPTH) {
      throw new RangeError(
        `programme document closure exceeds depth ${MAX_PROGRAM_DOCUMENT_DEPTH}`,
      );
    }
    visited.add(next.documentId);
    if (visited.size > MAX_PROGRAM_DOCUMENT_CLOSURE) {
      throw new RangeError(
        `programme document closure exceeds ${MAX_PROGRAM_DOCUMENT_CLOSURE} documents`,
      );
    }
    for (const referenced of references[next.documentId] ?? []) {
      if (!visited.has(referenced)) {
        pending.push({ documentId: referenced, depth: next.depth + 1 });
      }
    }
  }
  return [...visited].sort();
}

/** Marker recording a closed required-document set for a programme and year. */
export function programDocsClosedKey(
  programId: string,
  yearIndex: number,
): string {
  if (programId.trim().length === 0) {
    throw new RangeError('programme id must not be blank');
  }
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('programme closure year must be non-negative');
  }
  return `${PROGRAM_DOCS_CLOSED_PREFIX}${yearIndex}:${programId}`;
}

/** Marker recording one filed programme document. */
export function programDocFiledKey(documentId: string): string {
  if (documentId.trim().length === 0) {
    throw new RangeError('document id must not be blank');
  }
  return `${PROGRAM_DOC_FILED_PREFIX}${documentId}`;
}

/**
 * True when a recorded programme-document closure marker covers FSA payments
 * for the current crop year and crop. The marker is written only by
 * `close_program_documents` after every required document resolves, is scoped
 * to one crop year, and matches only the FSA programme ids (`fsa`, `arc_plc`,
 * or a crop-bound `arc_plc:<kind>:<crop>`), so an unrelated closure can never
 * satisfy the FSA gate or carry over into a later year.
 */
export function fsaDocumentClosureReady(
  applications: readonly string[],
  crop: string,
  yearIndex: number,
): boolean {
  const cropKey = fsaCropKey(crop);
  const prefix = `${PROGRAM_DOCS_CLOSED_PREFIX}${yearIndex}:`;
  return applications.some((entry) => {
    if (!entry.startsWith(prefix)) return false;
    const programId = entry.slice(prefix.length);
    if (programId === 'fsa' || programId === 'arc_plc') return true;
    const parts = programId.split(':');
    return (
      parts.length === 3 &&
      parts[0] === 'arc_plc' &&
      fsaCropKey(parts[2] ?? '') === cropKey
    );
  });
}

/** Filed programme documents read from the typed applications seam. */
export function filedProgramDocuments(
  applications: readonly string[],
): readonly string[] {
  return applications
    .filter((entry) => entry.startsWith(PROGRAM_DOC_FILED_PREFIX))
    .map((entry) => entry.slice(PROGRAM_DOC_FILED_PREFIX.length))
    .filter((entry) => entry.length > 0);
}

/** Outcome of checking a programme's required-document closure. */
export interface ProgramDocumentClosureStatus {
  readonly complete: boolean;
  readonly required: readonly string[];
  readonly missing: readonly string[];
  readonly closed: boolean;
}

/** Resolves the transitive document closure and its unfiled remainder. */
export function programDocumentClosureStatus(input: {
  readonly requiredDocuments: readonly string[];
  readonly references: Readonly<Record<string, readonly string[]>>;
  readonly filedDocuments: readonly string[];
  readonly closed?: boolean;
}): ProgramDocumentClosureStatus {
  const required = programDocumentClosure(
    input.requiredDocuments,
    input.references,
  );
  const filed = new Set(input.filedDocuments);
  return {
    complete: required.every((document) => filed.has(document)),
    required,
    missing: required.filter((document) => !filed.has(document)),
    closed: input.closed === true,
  };
}

/** Assert optional crop day. */
function assertOptionalCropDay(value: number | null, label: string): void {
  if (
    value !== null &&
    (!Number.isSafeInteger(value) || value < 1 || value > 365)
  ) {
    throw new RangeError(`${label} must be null or a crop day from 1 to 365`);
  }
}

/** Assert program non negative. */
function assertProgramNonNegative(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${label} must be finite and non-negative`);
  }
}

/** Assert extended definition. */
function assertExtendedDefinition(definition: ExtendedProgramDefinition): void {
  if (definition.id.trim().length === 0) {
    throw new RangeError('programme id must not be blank');
  }
  if (
    !Number.isSafeInteger(definition.deadlineDay) ||
    definition.deadlineDay < 1 ||
    definition.deadlineDay > 365 ||
    !Number.isSafeInteger(definition.paymentLagDays) ||
    definition.paymentLagDays < 0
  ) {
    throw new RangeError('programme dates are invalid');
  }
  assertProgramNonNegative(definition.poolCents, 'programme pool');
  assertProgramNonNegative(definition.rateCentsPerAcre, 'programme rate');
  if (
    !Number.isFinite(definition.costSharePct) ||
    definition.costSharePct < 0 ||
    definition.costSharePct > 100
  ) {
    throw new RangeError('cost-share percentage must be between 0 and 100');
  }
}

/** Filed-versus-planted acreage tolerance for an ARC/PLC spot check. */
export const FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5;

/** Named acreage spot check code variant used across programs. */
export type AcreageSpotCheckCode =
  | 'OK'
  | 'FILED_EXCEEDS_PLANTED'
  | 'PLANTED_ACRES_MISMATCH';

/** Structured acreage spot check input exchanged between programs callers. */
export interface AcreageSpotCheckInput {
  readonly filedAcres: number;
  readonly plantedAcres: number;
  readonly tolerancePct?: number;
}

/** Structured acreage spot check result exchanged between programs callers. */
export interface AcreageSpotCheckResult {
  readonly passed: boolean;
  readonly code: AcreageSpotCheckCode;
  readonly filedAcres: number;
  readonly plantedAcres: number;
  readonly varianceAcres: number;
  readonly variancePct: number;
  readonly tolerancePct: number;
}

/** Structured filed acreage report exchanged between programs callers. */
export interface FiledAcreageReport {
  readonly yearIndex: number;
  readonly crop: string;
  readonly filedAcres: number;
  /** Day the report was filed; absent on legacy keys treated as on time. */
  readonly filedDay?: number;
}

/**
 * Stable application-string key for a filed acreage report. Keeping this in
 * `programsState.applications` avoids a new state seam while still binding the
 * report to a crop year and crop.
 */
export function acreageReportKey(report: FiledAcreageReport): string {
  if (!Number.isSafeInteger(report.yearIndex) || report.yearIndex < 0) {
    throw new RangeError('acreage year index must be non-negative');
  }
  if (report.crop.trim().length === 0) {
    throw new RangeError('acreage crop must not be blank');
  }
  if (!Number.isFinite(report.filedAcres) || report.filedAcres <= 0) {
    throw new RangeError('filed acres must be positive');
  }
  return `acreage_report:${report.yearIndex}:${report.crop}:${report.filedAcres}${report.filedDay === undefined ? '' : `:${report.filedDay}`}`;
}

/** Parses one filed-acreage key, returning null for unrelated applications. */
export function parseAcreageReportKey(
  application: string,
): FiledAcreageReport | null {
  const parts = application.split(':');
  if (
    (parts.length !== 4 && parts.length !== 5) ||
    parts[0] !== 'acreage_report'
  ) {
    return null;
  }
  const yearIndex = Number(parts[1]);
  const crop = parts[2] ?? '';
  const filedAcres = Number(parts[3]);
  if (
    !Number.isSafeInteger(yearIndex) ||
    yearIndex < 0 ||
    crop.length === 0 ||
    !Number.isFinite(filedAcres) ||
    filedAcres <= 0
  ) {
    return null;
  }
  const filedDay = parts.length === 5 ? Number(parts[4]) : undefined;
  if (
    filedDay !== undefined &&
    (!Number.isSafeInteger(filedDay) || filedDay < 1 || filedDay > 365)
  ) {
    return null;
  }
  return {
    yearIndex,
    crop,
    filedAcres,
    ...(filedDay === undefined ? {} : { filedDay }),
  };
}

/**
 * Persisted filing day for a crop-year acreage report.
 * Purpose: the day-137 deadline must be checked against when the report was
 * filed, not against the day it is read. Owner: programs domain. Sync: accepts
 * both the day-bearing `acreage_report:` key and the legacy `fsa_acreage_day:`
 * marker written by apply_grant; a legacy key with no day is treated as on time.
 */
export function acreageReportDayFor(
  applications: readonly string[],
  yearIndex: number,
  crop: string,
): number | null {
  const markerPrefix = `fsa_acreage_day:${yearIndex}:${crop}:`;
  let day: number | null = null;
  for (const application of applications) {
    if (application.startsWith(markerPrefix)) {
      const parsed = Number(application.slice(markerPrefix.length));
      if (Number.isSafeInteger(parsed) && (day === null || parsed < day)) {
        day = parsed;
      }
      continue;
    }
    const report = parseAcreageReportKey(application);
    if (
      report !== null &&
      report.yearIndex === yearIndex &&
      report.crop === crop &&
      report.filedDay !== undefined &&
      (day === null || report.filedDay < day)
    ) {
      day = report.filedDay;
    }
  }
  return day;
}

/** Applies the shared election, report, AGI, base-acre, and conservation gates. */
export function fsaEligibilityForState(
  state: FarmState,
  crop: string,
  yearIndex = state.clock.yearIndex,
): ReturnType<typeof fsaEligibility> {
  const cropKey = fsaCropKey(crop);
  const applications = state.programsState?.applications ?? [];
  const hasElection = applications.some(
    (entry) =>
      entry === `arc_plc:ARC:${cropKey}` || entry === `arc_plc:PLC:${cropKey}`,
  );
  const filed = filedAcreageFor(applications, yearIndex, cropKey);
  const recordedReportDay = acreageReportDayFor(
    applications,
    yearIndex,
    cropKey,
  );
  return fsaEligibility({
    enrolledDay: hasElection
      ? (fsaElectionDayFor(applications, yearIndex, cropKey) ??
        FSA_ENROLMENT_DEADLINE_DAY)
      : null,
    acreageReportDay:
      filed === null
        ? null
        : (recordedReportDay ?? FSA_ACREAGE_REPORT_DEADLINE_DAY),
    baseAcres: state.programs.baseAcres[cropKey] ?? 0,
    adjustedGrossIncomeCents: Math.max(
      0,
      state.finance.taxLastFiled?.incomeCents ?? state.finance.cashCents,
    ),
    conservationCompliant: !(
      state.extendedSystems?.compliance?.violations ?? []
    ).some((violation) => violation.kind === 'crp_planting'),
  });
}

/** True when a filed report met the published day-137 deadline. */
export function acreageReportTimely(
  applications: readonly string[],
  yearIndex: number,
  crop: string,
): boolean {
  const filed = filedAcreageFor(applications, yearIndex, crop);
  if (filed === null) return false;
  const day = acreageReportDayFor(applications, yearIndex, crop);
  return day === null || day <= FSA_ACREAGE_REPORT_DEADLINE_DAY;
}

/** Latest filed acreage for a crop year, or null when no report exists. */
export function filedAcreageFor(
  applications: readonly string[],
  yearIndex: number,
  crop: string,
): FiledAcreageReport | null {
  let latest: FiledAcreageReport | null = null;
  for (const application of applications) {
    const parsed = parseAcreageReportKey(application);
    if (
      parsed !== null &&
      parsed.yearIndex === yearIndex &&
      parsed.crop === crop
    ) {
      latest = parsed;
    }
  }
  return latest;
}

/** Published per-visitor liability exposure used by the agritourism gate. */
export const AGRITOURISM_LIABILITY_CENTS_PER_HEAD = 25_000;

/**
 * Daily headcount an agritourism day may host without a non-crop liability
 * policy. A day's cumulative heads are compared against this allowance (F18-02),
 * so split same-day events cannot dodge the cover requirement.
 */
export const AGRITOURISM_NO_COVER_HEADS_PER_DAY = 20;

/**
 * Agritourism insurance gate: large events need an active non-crop liability
 * policy, not a crop policy, whose sum insured covers the published per-head
 * exposure for the party. Provide this the day's cumulative headcount to
 * hostAgritourism's INSURANCE_REQUIRED check so a nominal policy cannot unlock
 * a large event and split events cannot bypass the cover threshold.
 */
export function nonCropCoverageForAgritourism(
  state: FarmState,
  heads: number,
): boolean {
  if (!Number.isFinite(heads) || heads < 0) {
    throw new RangeError('agritourism heads must be finite and non-negative');
  }
  if (heads <= AGRITOURISM_NO_COVER_HEADS_PER_DAY) return true;
  const requiredCents = Math.round(
    heads * AGRITOURISM_LIABILITY_CENTS_PER_HEAD,
  );
  const applications = state.programsState?.applications ?? [];
  return applications
    .map((application) => decodeNonCropPolicy(application))
    .some(
      (policy) =>
        policy !== null &&
        policy.sumInsuredCents >= requiredCents &&
        policyActive(
          policy.renewalDay,
          state.clock.day,
          nonCropReEnrolledDay(applications, policy.policyId),
        ),
    );
}

/** Planted-acre evidence used by an ARC/PLC spot check after harvest. */
export interface FsaPlantedEvidence {
  readonly acres: number;
  readonly source: 'standing' | 'field_history' | 'base_acres';
}

/**
 * Prefers standing crop, then this crop year's field history, then the FSA
 * base-acre record. A normal harvest therefore cannot void a filed payment.
 */
export function fsaPlantedAcresForCrop(
  state: FarmState,
  crop: string,
  yearIndex: number,
): FsaPlantedEvidence {
  const cropKey = fsaCropKey(crop);
  const cropId = marketCrop(cropKey);
  let standing = 0;
  let history = 0;
  for (const field of state.fields) {
    if (
      field.cropStand !== undefined &&
      marketCrop(field.cropStand.cropId) === cropId
    ) {
      standing += field.acres;
    }
    if (
      (field.fieldHistory ?? []).some(
        (entry) =>
          marketCrop(entry.cropId) === cropId && entry.yearIndex === yearIndex,
      )
    ) {
      history += field.acres;
    }
  }
  if (standing > 0) return { acres: standing, source: 'standing' };
  if (history > 0) return { acres: history, source: 'field_history' };
  return {
    acres: state.programs.baseAcres[cropKey] ?? 0,
    source: 'base_acres',
  };
}

/** Prefix marking a posted FSA ARC/PLC payment for a crop and year. */
export const FSA_PAID_PREFIX = 'fsa_paid:';

/** Funds key carrying the recorded ARC benchmark revenue for a crop. */
export function arcBenchmarkFundKey(crop: string): string {
  if (crop.trim().length === 0) {
    throw new RangeError('ARC crop must not be blank');
  }
  return `fsa_arc_benchmark_${crop}`;
}

/** Funds key carrying the recorded ARC base-history year count for a crop. */
export function arcHistoryYearsFundKey(crop: string): string {
  if (crop.trim().length === 0) {
    throw new RangeError('ARC crop must not be blank');
  }
  return `fsa_arc_history_years_${crop}`;
}

/** Maximum pre-opening/base-history seasons an ARC benchmark may carry. */
export const ARC_MAX_HISTORY_YEARS = 10;

/** Applications key recording one base-history yield for a crop and year. */
export function arcBaseHistoryKey(
  crop: string,
  yearIndex: number,
  yieldBuPerAcre: number,
): string {
  if (crop.trim().length === 0) {
    throw new RangeError('ARC crop must not be blank');
  }
  if (!Number.isSafeInteger(yearIndex) || yearIndex < -ARC_MAX_HISTORY_YEARS) {
    throw new RangeError('ARC history year is out of range');
  }
  if (!Number.isFinite(yieldBuPerAcre) || yieldBuPerAcre <= 0) {
    throw new RangeError('ARC history yield must be positive');
  }
  return `arc_base:${crop}:${yearIndex}:${yieldBuPerAcre}`;
}

/** One recorded ARC base-history yield. */
export interface ArcBaseHistoryEntry {
  readonly yearIndex: number;
  readonly yieldBuPerAcre: number;
}

/** Parses one ARC base-history key, returning null for unrelated entries. */
export function parseArcBaseHistoryKey(
  application: string,
): (ArcBaseHistoryEntry & { readonly crop: string }) | null {
  const parts = application.split(':');
  if (parts.length !== 4 || parts[0] !== 'arc_base') return null;
  const crop = parts[1] ?? '';
  const yearIndex = Number(parts[2]);
  const yieldBuPerAcre = Number(parts[3]);
  if (
    crop.length === 0 ||
    !Number.isSafeInteger(yearIndex) ||
    yearIndex < -ARC_MAX_HISTORY_YEARS ||
    !Number.isFinite(yieldBuPerAcre) ||
    yieldBuPerAcre <= 0
  ) {
    return null;
  }
  return { crop, yearIndex, yieldBuPerAcre };
}

/** Recorded base-history yields for a crop, oldest first. */
export function arcBaseHistoryFor(
  applications: readonly string[],
  crop: string,
): readonly ArcBaseHistoryEntry[] {
  return applications
    .map((entry) => parseArcBaseHistoryKey(entry))
    .filter(
      (entry): entry is ArcBaseHistoryEntry & { readonly crop: string } =>
        entry !== null && entry.crop === crop,
    )
    .map(({ yearIndex, yieldBuPerAcre }) => ({ yearIndex, yieldBuPerAcre }))
    .sort((left, right) => left.yearIndex - right.yearIndex);
}

/**
 * Olympic average of base-history yields: drops the high and low when three
 * or more years are on record, otherwise takes the mean.
 */
export function olympicAverageYield(yields: readonly number[]): number {
  if (yields.length === 0) {
    throw new RangeError('ARC base history needs at least one yield');
  }
  if (yields.some((value) => !Number.isFinite(value) || value <= 0)) {
    throw new RangeError('ARC base-history yields must be positive');
  }
  const sorted = [...yields].sort((left, right) => left - right);
  const trimmed =
    sorted.length >= 3 ? sorted.slice(1, sorted.length - 1) : sorted;
  return (
    Math.round(
      (trimmed.reduce((total, value) => total + value, 0) / trimmed.length) *
        1000,
    ) / 1000
  );
}

/** ARC benchmark revenue from an average yield and a price per bushel. */
export function arcBenchmarkRevenueCents(
  avgYieldBuPerAcre: number,
  priceCentsPerBu: number,
): number {
  if (!Number.isFinite(avgYieldBuPerAcre) || avgYieldBuPerAcre <= 0) {
    throw new RangeError('ARC average yield must be positive');
  }
  if (!Number.isSafeInteger(priceCentsPerBu) || priceCentsPerBu <= 0) {
    throw new RangeError('ARC price must be positive whole cents');
  }
  return Math.round(avgYieldBuPerAcre * priceCentsPerBu);
}

/** Relative tolerance allowed when checking a claimed yield against real history. */
export const ARC_BENCHMARK_YIELD_TOLERANCE_PCT = 25;

/** Relative tolerance allowed on a caller-supplied ARC benchmark price. */
export const ARC_BENCHMARK_PRICE_TOLERANCE_PCT = 25;

/** Seasons of base history required before an Olympic average is authoritative. */
export const ARC_OLYMPIC_MIN_YEARS = 3;

/** Outcome of cross-checking an ARC benchmark against state-backed yields. */
export type ArcBenchmarkValidationStatus =
  | 'verified'
  | 'invalid'
  | 'not_recorded';

/** Structured result of one ARC benchmark cross-check. */
export interface ArcBenchmarkValidation {
  readonly status: ArcBenchmarkValidationStatus;
  readonly reason: string;
  readonly historyYears: number;
  readonly referenceYieldBuPerAcre: number;
}

/** State-backed yield reference: APH first, then per-field history for the crop. */
function arcReferenceYieldFor(state: FarmState, crop: string): number {
  const aph = state.programs.aph[crop] ?? 0;
  if (aph > 0) return aph;
  const yields = state.fields.flatMap((field) =>
    (field.fieldHistory ?? [])
      .filter(
        (entry) =>
          entry.cropId === crop &&
          Number.isFinite(entry.yieldPerAcre) &&
          (entry.yieldPerAcre ?? 0) > 0,
      )
      .map((entry) => entry.yieldPerAcre ?? 0),
  );
  if (yields.length === 0) return 0;
  return (
    Math.round(
      (yields.reduce((total, value) => total + value, 0) / yields.length) *
        1000,
    ) / 1000
  );
}

/** Public state-derived reference yield used for ARC benchmark cross-checks. */
export function arcReferenceYieldForState(
  state: FarmState,
  crop: string,
): number {
  return arcReferenceYieldFor(state, crop);
}

/** True when a claimed yield sits within the published tolerance of its reference. */
function arcYieldWithinTolerance(
  yieldBuPerAcre: number,
  referenceYieldBuPerAcre: number,
): boolean {
  if (!Number.isFinite(yieldBuPerAcre) || yieldBuPerAcre <= 0) return false;
  if (!Number.isFinite(referenceYieldBuPerAcre)) return false;
  if (referenceYieldBuPerAcre <= 0) return false;
  return (
    Math.abs(yieldBuPerAcre - referenceYieldBuPerAcre) <=
    (ARC_BENCHMARK_YIELD_TOLERANCE_PCT / 100) * referenceYieldBuPerAcre
  );
}

/** Human-readable defect in a claimed yield history, or null when it is sound. */
function arcBenchmarkYieldIssue(
  yields: readonly number[],
  referenceYieldBuPerAcre: number,
): string | null {
  if (yields.length < ARC_OLYMPIC_MIN_YEARS) {
    return `Olympic averaging needs ${ARC_OLYMPIC_MIN_YEARS} yield years (got ${yields.length})`;
  }
  if (
    !Number.isFinite(referenceYieldBuPerAcre) ||
    referenceYieldBuPerAcre <= 0
  ) {
    return 'no APH or field-history reference yield is available for this crop';
  }
  for (const yieldBuPerAcre of yields) {
    if (!arcYieldWithinTolerance(yieldBuPerAcre, referenceYieldBuPerAcre)) {
      return `yield ${yieldBuPerAcre} is outside ${ARC_BENCHMARK_YIELD_TOLERANCE_PCT}% of reference ${referenceYieldBuPerAcre}`;
    }
  }
  return null;
}

/** Reference ARC benchmark price for a crop from the calibrated table. */
function arcReferencePriceFor(crop: string): number {
  return FSA_CALIBRATED_REFERENCE_CENTS[fsaCropKey(crop)] ?? 0;
}

/** True when a claimed ARC price sits within the published band of the reference. */
function arcPriceWithinTolerance(
  priceCentsPerBu: number,
  referencePriceCentsPerBu: number,
): boolean {
  if (!Number.isSafeInteger(priceCentsPerBu) || priceCentsPerBu <= 0) {
    return false;
  }
  if (
    !Number.isFinite(referencePriceCentsPerBu) ||
    referencePriceCentsPerBu <= 0
  ) {
    return true;
  }
  return (
    Math.abs(priceCentsPerBu - referencePriceCentsPerBu) <=
    (ARC_BENCHMARK_PRICE_TOLERANCE_PCT / 100) * referencePriceCentsPerBu
  );
}

/** Cross-checks a benchmark's base history against APH/field-history evidence. */
export function validateArcBenchmarkAgainstState(
  state: FarmState,
  crop: string,
  yields: readonly number[] = arcBaseHistoryFor(
    state.programsState?.applications ?? [],
    crop,
  ).map((entry) => entry.yieldBuPerAcre),
): ArcBenchmarkValidation {
  const referenceYieldBuPerAcre = arcReferenceYieldFor(state, crop);
  const benchmarkCents =
    state.programsState?.funds?.[arcBenchmarkFundKey(crop)] ?? 0;
  if (yields.length === 0) {
    if (benchmarkCents > 0 && referenceYieldBuPerAcre > 0) {
      const impliedPrice = Math.round(benchmarkCents / referenceYieldBuPerAcre);
      const referencePrice = arcReferencePriceFor(crop);
      if (!arcPriceWithinTolerance(impliedPrice, referencePrice)) {
        return {
          status: 'invalid',
          reason: `ARC benchmark price ${impliedPrice} is outside ${ARC_BENCHMARK_PRICE_TOLERANCE_PCT}% of reference ${referencePrice}`,
          historyYears: 0,
          referenceYieldBuPerAcre,
        };
      }
    }
    return {
      status: 'not_recorded',
      reason: 'no base-history yields recorded for this crop',
      historyYears: 0,
      referenceYieldBuPerAcre,
    };
  }
  const issue = arcBenchmarkYieldIssue(yields, referenceYieldBuPerAcre);
  if (issue !== null) {
    return {
      status: 'invalid',
      reason: issue,
      historyYears: yields.length,
      referenceYieldBuPerAcre,
    };
  }
  if (benchmarkCents > 0 && yields.every((value) => value > 0)) {
    const impliedPrice = Math.round(
      benchmarkCents / olympicAverageYield(yields),
    );
    const referencePrice = arcReferencePriceFor(crop);
    if (!arcPriceWithinTolerance(impliedPrice, referencePrice)) {
      return {
        status: 'invalid',
        reason: `ARC benchmark price ${impliedPrice} is outside ${ARC_BENCHMARK_PRICE_TOLERANCE_PCT}% of reference ${referencePrice}`,
        historyYears: yields.length,
        referenceYieldBuPerAcre,
      };
    }
  }
  return {
    status: 'verified',
    reason: 'base history matches state-backed yield evidence',
    historyYears: yields.length,
    referenceYieldBuPerAcre,
  };
}

/** Writer result for one crop's ARC benchmark and base history. */
export interface ArcBenchmarkRecord {
  readonly crop: string;
  readonly benchmarkCentsPerAcre: number;
  readonly historyYears: number;
  readonly averageYieldBuPerAcre: number;
  readonly priceCentsPerBu: number;
  readonly fundEntries: Readonly<Record<string, number>>;
  readonly applicationKeys: readonly string[];
}

/**
 * Records an ARC benchmark from per-crop base history: the benchmark is the
 * Olympic-average yield times the (Lane-A) price, stored on the funds seam
 * the Night posting reads, with one base-history key per yield year.
 */
export function recordArcBenchmark(input: {
  readonly crop: string;
  readonly yieldsBuPerAcre: readonly number[];
  readonly priceCentsPerBu: number;
  readonly latestYearIndex: number;
  readonly referenceYieldBuPerAcre?: number;
}): ArcBenchmarkRecord {
  if (input.crop.trim().length === 0) {
    throw new RangeError('ARC crop must not be blank');
  }
  if (input.yieldsBuPerAcre.length === 0) {
    throw new RangeError('ARC base history needs at least one yield');
  }
  if (input.yieldsBuPerAcre.length < ARC_OLYMPIC_MIN_YEARS) {
    throw new RangeError(
      `ARC benchmark rejected: Olympic averaging needs ${ARC_OLYMPIC_MIN_YEARS} yield years (got ${input.yieldsBuPerAcre.length})`,
    );
  }
  if (input.yieldsBuPerAcre.length > ARC_MAX_HISTORY_YEARS) {
    throw new RangeError(
      `ARC base history may carry at most ${ARC_MAX_HISTORY_YEARS} yield years`,
    );
  }
  if (
    !Number.isSafeInteger(input.latestYearIndex) ||
    input.latestYearIndex < 0
  ) {
    throw new RangeError('ARC history year must be non-negative');
  }
  if (
    !Number.isSafeInteger(input.priceCentsPerBu) ||
    input.priceCentsPerBu <= 0
  ) {
    throw new RangeError('ARC price must be positive whole cents');
  }
  const referencePriceCentsPerBu = arcReferencePriceFor(input.crop);
  if (
    !arcPriceWithinTolerance(input.priceCentsPerBu, referencePriceCentsPerBu)
  ) {
    throw new RangeError(
      `ARC price ${input.priceCentsPerBu} is outside ${ARC_BENCHMARK_PRICE_TOLERANCE_PCT}% of reference ${referencePriceCentsPerBu}`,
    );
  }
  if (input.referenceYieldBuPerAcre !== undefined) {
    const issue = arcBenchmarkYieldIssue(
      input.yieldsBuPerAcre,
      input.referenceYieldBuPerAcre,
    );
    if (issue !== null) {
      throw new RangeError(`ARC benchmark rejected: ${issue}`);
    }
  }
  const averageYieldBuPerAcre = olympicAverageYield(input.yieldsBuPerAcre);
  const benchmarkCentsPerAcre = arcBenchmarkRevenueCents(
    averageYieldBuPerAcre,
    input.priceCentsPerBu,
  );
  // Pre-opening seasons are legitimate base history: the earliest year may sit
  // before crop year zero (e.g. year 0 with three historical yields → -2..0).
  const firstYear = input.latestYearIndex - input.yieldsBuPerAcre.length + 1;
  if (firstYear < -ARC_MAX_HISTORY_YEARS) {
    throw new RangeError('ARC base history reaches before the history window');
  }
  return {
    crop: input.crop,
    benchmarkCentsPerAcre,
    historyYears: input.yieldsBuPerAcre.length,
    averageYieldBuPerAcre,
    priceCentsPerBu: input.priceCentsPerBu,
    fundEntries: {
      [arcBenchmarkFundKey(input.crop)]: benchmarkCentsPerAcre,
      [arcHistoryYearsFundKey(input.crop)]: input.yieldsBuPerAcre.length,
    },
    applicationKeys: input.yieldsBuPerAcre.map((yieldBuPerAcre, index) =>
      arcBaseHistoryKey(input.crop, firstYear + index, yieldBuPerAcre),
    ),
  };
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

/**
 * FSA ARC/PLC Night posting on day 215: settlement rechecks the shared
 * election, report, AGI, base-acre, and conservation gates before paying, then
 * validates planted-acre evidence and programme document closure.
 */
export function postFsaArcPlc(state: FarmState, clock: SimClock): FarmState {
  if (clock.day !== FSA_PAYMENT_DAY) return state;
  const applications = state.programsState?.applications ?? [];
  const elections = new Map<string, 'ARC' | 'PLC'>();
  for (const entry of applications) {
    if (!entry.startsWith('arc_plc:')) continue;
    const [, electionKind, rawCrop] = entry.split(':');
    if (
      (electionKind === 'ARC' || electionKind === 'PLC') &&
      rawCrop !== undefined &&
      rawCrop.length > 0
    ) {
      elections.set(fsaCropKey(rawCrop), electionKind);
    }
  }
  if (elections.size === 0) return state;
  let next = state;
  const apps = [...applications];
  // One per-person payment cap shared by every elected crop: the loop spends
  // this single headroom, so a later crop is clipped to whatever is left.
  let remainingPaymentLimitCents = FSA_PAYMENT_LIMIT_CENTS;
  for (const [crop, electionKind] of elections) {
    const paidKey = `${FSA_PAID_PREFIX}${clock.yearIndex}:${crop}`;
    if (apps.includes(paidKey)) {
      const noticeId = `NOTICE-FSA-ALREADY-PAID-${crop}-${clock.yearIndex}`;
      if (!next.notices.some((notice) => notice.id === noticeId)) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: noticeId,
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'FSA_ALREADY_PAID',
              message: `FSA payment for ${crop} was already posted for year ${clock.yearIndex}`,
            },
          ],
        };
      }
      continue;
    }
    const filed = filedAcreageFor(apps, clock.yearIndex, crop);
    const evidence = fsaPlantedAcresForCrop(next, crop, clock.yearIndex);
    const eligibility = fsaEligibilityForState(next, crop, clock.yearIndex);
    if (!eligibility.eligible || filed === null) {
      const lateReport =
        filed !== null &&
        eligibility.reasons.includes('MISSING_ACREAGE_REPORT') &&
        !acreageReportTimely(apps, clock.yearIndex, crop);
      next = {
        ...next,
        notices: [
          ...next.notices,
          {
            id: `NOTICE-FSA-INELIGIBLE-${crop}-${clock.yearIndex}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: lateReport
              ? 'ACREAGE_REPORT_LATE'
              : evidence.acres <= 0
                ? 'FSA_PLANTED_EVIDENCE_MISSING'
                : 'FSA_PAYMENT_WITHHELD',
            message: lateReport
              ? `FSA payment withheld for ${crop}: acreage report filed after day ${FSA_ACREAGE_REPORT_DEADLINE_DAY}`
              : evidence.acres <= 0
                ? `FSA payment withheld for ${crop}: no standing crop, field history, or base-acre evidence is available`
                : `FSA payment withheld for ${crop}: ${eligibility.reasons.join(', ')}`,
          },
        ],
      };
      continue;
    }
    const baseAcres = next.programs.baseAcres[crop] ?? 0;
    const spotCheck = acreageSpotCheck({
      filedAcres: filed.filedAcres,
      plantedAcres: evidence.acres,
      tolerancePct: FSA_ACREAGE_SPOT_TOLERANCE_PCT,
    });
    if (!spotCheck.passed) {
      // One rejection notice per crop and year: a replayed Night reports the
      // same outcome instead of stacking duplicates.
      const noticeId = `NOTICE-FSA-SPOTCHECK-${crop}-${clock.yearIndex}`;
      if (!next.notices.some((notice) => notice.id === noticeId)) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: noticeId,
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: FSA_SPOT_CHECK_CODE,
              message: `FSA payment withheld for ${crop}: ${spotCheck.code} (evidence ${evidence.source})`,
            },
          ],
        };
      }
      continue;
    }
    if (!fsaDocumentClosureReady(apps, crop, clock.yearIndex)) {
      next = {
        ...next,
        notices: [
          ...next.notices,
          {
            id: `NOTICE-FSA-DOCS-${crop}-${clock.yearIndex}`,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'FSA_DOCUMENTS_INCOMPLETE',
            message: `FSA payment withheld for ${crop}: required programme documents are not closed (use close_program_documents)`,
          },
        ],
      };
      continue;
    }
    const market = next.market ?? createMarketState();
    const spot = marketPrice(market, marketCrop(crop)) ?? 0;
    const aph = next.programs.aph[crop] ?? 0;
    let paymentCents = 0;
    if (electionKind === 'PLC') {
      const reference = FSA_PLC_REFERENCE_CENTS[crop] ?? 0;
      if (reference > 0) {
        paymentCents = plcPaymentCents({
          baseAcres,
          paymentYieldBuPerAcre: aph,
          referencePriceCentsPerBu: reference,
          effectivePriceCentsPerBu: spot,
        });
      }
    } else {
      const benchmark =
        next.programsState?.funds?.[`fsa_arc_benchmark_${crop}`] ?? 0;
      const history = arcBaseHistoryFor(apps, crop).map(
        (entry) => entry.yieldBuPerAcre,
      );
      const validation = validateArcBenchmarkAgainstState(next, crop, history);
      if (validation.status === 'invalid') {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-ARC-BENCHMARK-${crop}-${clock.yearIndex}`,
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'ARC_BENCHMARK_INVALID',
              message: `ARC payment withheld for ${crop}: ${validation.reason}`,
            },
          ],
        };
        continue;
      }
      if (benchmark <= 0) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: `NOTICE-FSA-BENCHMARK-${crop}-${clock.yearIndex}`,
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'FSA_BENCHMARK_MISSING',
              message: `ARC payment withheld for ${crop}: no ARC benchmark is recorded (use record_arc_benchmark)`,
            },
          ],
        };
        continue;
      }
      paymentCents = arcPaymentCents({
        baseAcres,
        benchmarkRevenueCentsPerAcre: benchmark,
        actualRevenueCentsPerAcre: spot * aph,
      });
    }
    if (paymentCents <= 0) continue;
    const uncappedCents = paymentCents;
    const grossCents = Math.max(
      0,
      Math.min(uncappedCents, remainingPaymentLimitCents),
    );
    if (grossCents < uncappedCents) {
      const limitNoticeId = `NOTICE-FSA-LIMIT-${crop}-${clock.yearIndex}`;
      if (!next.notices.some((notice) => notice.id === limitNoticeId)) {
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: limitNoticeId,
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'FSA_PAYMENT_LIMIT_REACHED',
              message: `FSA payment for ${crop} limited by the ${FSA_PAYMENT_LIMIT_CENTS}c per-person payment cap (uncapped ${uncappedCents}c, paid ${grossCents}c)`,
            },
          ],
        };
      }
    }
    if (grossCents <= 0) continue;
    remainingPaymentLimitCents -= grossCents;
    paymentCents = fsaNetPaymentCents(grossCents);
    if (paymentCents <= 0) continue;
    const valuation = fsaReceivableValuation(
      paymentCents,
      clock.yearIndex,
      clock.day,
      clock.yearIndex,
    );
    // Persisted marker and ledger once key are independent guards: a replay
    // that lost the marker still cannot post the same year's payment twice,
    // and the replay must not claim a posting that the ledger skipped.
    const posted = postOnceKeyedLedgerEntry(
      next.ledger,
      clock,
      `FSA ${electionKind} payment ${crop} (haircut ${valuation.haircutCents}c)`,
      [
        {
          accountId: 'cash',
          direction: 'debit',
          amountCents: paymentCents,
        },
        {
          accountId: 'gov_payments',
          direction: 'credit',
          amountCents: paymentCents,
        },
      ],
      `fsa-arc-plc-payment:${clock.yearIndex}:${crop}`,
    );
    if (!posted.posted) continue;
    const ledger = posted.ledger;
    next = {
      ...next,
      ledger,
      finance: {
        ...next.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      notices: [
        ...next.notices,
        {
          id: `NOTICE-FSA-PAYMENT-${crop}-${clock.yearIndex}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'FSA_PAYMENT',
          message: `FSA ${electionKind} payment for ${crop}: ${paymentCents}c net of ${grossCents - paymentCents}c sequestration (receivable haircut ${valuation.haircutCents}c)`,
        },
      ],
    };
    apps.push(paidKey);
  }
  return next === state ? state : withApplications(next, apps);
}

/** Compares a filed report with planted acres and rejects over-filing. */
export function acreageSpotCheck(
  input: AcreageSpotCheckInput,
): AcreageSpotCheckResult {
  if (!Number.isFinite(input.filedAcres) || input.filedAcres <= 0) {
    throw new RangeError('filed acres must be positive');
  }
  if (!Number.isFinite(input.plantedAcres) || input.plantedAcres < 0) {
    throw new RangeError('planted acres must be non-negative');
  }
  const tolerancePct = input.tolerancePct ?? FSA_ACREAGE_SPOT_TOLERANCE_PCT;
  if (!Number.isFinite(tolerancePct) || tolerancePct < 0) {
    throw new RangeError('acreage tolerance must be non-negative');
  }
  if (input.plantedAcres <= 0) {
    return {
      passed: false,
      code: 'PLANTED_ACRES_MISMATCH',
      filedAcres: input.filedAcres,
      plantedAcres: input.plantedAcres,
      varianceAcres: input.filedAcres,
      variancePct: 100,
      tolerancePct,
    };
  }
  const varianceAcres = input.filedAcres - input.plantedAcres;
  const variancePct =
    Math.round((Math.abs(varianceAcres) / input.plantedAcres) * 10_000) / 100;
  if (variancePct <= tolerancePct) {
    return {
      passed: true,
      code: 'OK',
      filedAcres: input.filedAcres,
      plantedAcres: input.plantedAcres,
      varianceAcres,
      variancePct,
      tolerancePct,
    };
  }
  return {
    passed: false,
    code:
      varianceAcres > 0 ? 'FILED_EXCEEDS_PLANTED' : 'PLANTED_ACRES_MISMATCH',
    filedAcres: input.filedAcres,
    plantedAcres: input.plantedAcres,
    varianceAcres,
    variancePct,
    tolerancePct,
  };
}
