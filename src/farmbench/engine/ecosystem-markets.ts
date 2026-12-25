/** Models carbon, water-quality and biodiversity market enrolment and settlement. */
import { ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS } from '../catalog/ecosystem-markets.ts';
import type { EcosystemProgram } from '../catalog/schemas.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import type { SimClock } from './clock.ts';
import { type ImageryOrder, imageryFresh } from './imagery.ts';
import { infoDate } from './info-state.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  postLedgerEntry,
} from './ledger.ts';
import { crpConservationConflict } from './programs.ts';
import { filedSoilTestForYear, type SoilTestRecord } from './soil-test.ts';
import type { EcosystemMarketRecordState, FarmState } from './state/types.ts';
import {
  evaluatePracticeEvidence,
  verificationEvidenceForState,
} from './verification.ts';

declare module './state/advanced-systems-state.ts' {
  interface EcosystemMarketRecordState {
    /** Engine-derived gross payment quoted at verification for auto-settlement. */
    readonly settlementQuoteCents?: number;
    /** Contract years used for this enrollment (catalog or season short-term). */
    readonly contractYears?: number;
    /** Effective enrollment term published from the record, not catalog permanence. */
    readonly termYears?: number;
    /** Reason a verification refused to issue credits. */
    readonly rejectionReason?: string;
    /** True when the measurement used a published default instead of filed evidence. */
    readonly measurementAdvisory?: boolean;
    /** Year a verified record's credits were settled, for once-only dedupe. */
    readonly settledYearIndex?: number;
    /** Day a verified record's credits were settled, for once-only dedupe. */
    readonly settledDay?: number;
  }

  interface EcosystemMarketState {
    /** Persisted high-water mark for engine-allocated record ids. */
    readonly nextRecordSequence?: number;
  }
}

/**
 * Next engine-allocated record identity. The caller's recordId is never
 * authority: the sequence is the higher of the persisted mark and any numeric
 * id suffix, so a removed or duplicated record cannot collide with a new one.
 */
export function allocateEcosystemRecordId(state: FarmState): {
  readonly id: string;
  readonly sequence: number;
} {
  const records = state.ecosystemMarkets?.records ?? [];
  const fromIds = records.reduce((highest, record) => {
    const suffix = Number(record.id.slice(record.id.lastIndexOf('-') + 1));
    return Number.isSafeInteger(suffix) ? Math.max(highest, suffix) : highest;
  }, 0);
  const prior = state.ecosystemMarkets?.nextRecordSequence;
  const fromCounter =
    typeof prior === 'number' && Number.isSafeInteger(prior) && prior >= 0
      ? prior
      : 0;
  const sequence = Math.max(fromIds, fromCounter) + 1;
  return {
    id: `ECO-${state.clock.yearIndex}-${state.clock.day}-${sequence}`,
    sequence,
  };
}

/** Catalog contract years are multi-year; this option settles inside a season. */
export const ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS = 1;

// @lat: [[marketing-channels#Marketing channels#Ecosystem markets]]
/** Provisional annual credit yield per acre by programme kind. */
export const ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR: Readonly<
  Record<EcosystemProgram['kind'], number>
> = {
  carbon: 0.35,
  water_quality: 12,
  biodiversity: 1,
  nitrogen: 8,
};

/** Structured ecosystem enrollment input exchanged between ecosystem markets callers. */
export interface EcosystemEnrollmentInput {
  readonly id: string;
  readonly program: EcosystemProgram;
  readonly fieldId?: string;
  readonly cropId: string;
  readonly practice: string;
  readonly acres: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly measurementUncertaintyPct?: number;
  /** Overrides the catalog contract term (e.g. the one-season short option). */
  readonly contractYears?: number;
}

/**
 * One-season variant of a catalog programme. The 3–5 year catalogue rows are
 * preserved; this derived option makes term-end settlement reachable in 365 days.
 */
export function ecosystemShortTermProgram(
  program: EcosystemProgram,
): EcosystemProgram {
  return {
    ...program,
    contract_years: ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS,
  };
}

/** Evidence a verifier must attach to a practice inspection. */
export interface EcosystemVerificationEvidence {
  readonly fieldId: string;
  readonly loggedActions: readonly string[];
  readonly practice: string;
}

/** Structured ecosystem verification input exchanged between ecosystem markets callers. */
export interface EcosystemVerificationInput {
  readonly record: EcosystemMarketRecordState;
  readonly program: EcosystemProgram;
  readonly yearIndex: number;
  readonly day: number;
  readonly measurementUncertaintyPct?: number;
  readonly practiceVerified: boolean;
  readonly evidence?: EcosystemVerificationEvidence;
  /** State-backed guards (cross-program conflict, soil-test and imagery evidence). */
  readonly state?: FarmState;
  /** Explicit record set for the cross-program guard when no state is supplied. */
  readonly records?: readonly EcosystemMarketRecordState[];
}

/** Structured ecosystem clawback exchanged between ecosystem markets callers. */
export interface EcosystemClawback {
  readonly clawbackCents: number;
  readonly status: 'verified' | 'cancelled';
  readonly reason: 'permanence_breach' | 'reversal' | 'none';
}

/** Checks that a programme accepts the crop and practice. */
export function ecosystemPracticeEligible(
  program: EcosystemProgram,
  cropId: string,
  practice: string,
): boolean {
  return (
    program.practice === practice &&
    program.eligible_crop_ids.includes(
      cropId as EcosystemProgram['eligible_crop_ids'][number],
    )
  );
}

/** Registry fee charged at enrolment (cents). */
export function ecosystemRegistryFeeCents(
  program: EcosystemProgram,
  acres: number,
): number {
  return Math.round(program.registry_fee_cents_per_acre * requireAcres(acres));
}

/** Credits generated by a practice, net of measurement uncertainty. */
export function ecosystemCreditUnits(
  program: EcosystemProgram,
  acres: number,
  years: number,
  measurementUncertaintyPct = 0,
): number {
  if (!Number.isFinite(years) || years <= 0) {
    throw new RangeError('ecosystem contract years must be positive');
  }
  if (
    !Number.isFinite(measurementUncertaintyPct) ||
    measurementUncertaintyPct < 0 ||
    measurementUncertaintyPct > 100
  ) {
    throw new RangeError('measurement uncertainty must be in [0, 100]');
  }
  const rate = ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR[program.kind];
  const gross = requireAcres(acres) * years * rate;
  const net = gross * (1 - measurementUncertaintyPct / 100);
  return Math.round(net * 1000) / 1000;
}

/** Creates an enrolled record with the registry fee but no credits yet. */
export function ecosystemEnrollmentRecord(
  input: EcosystemEnrollmentInput,
): EcosystemMarketRecordState {
  if (!ecosystemPracticeEligible(input.program, input.cropId, input.practice)) {
    throw new RangeError(
      `practice ${input.practice} is not eligible for ${input.cropId} under ${input.program.id}`,
    );
  }
  if (!isYear(input.yearIndex) || !isDay(input.day)) {
    throw new RangeError('ecosystem enrolment dates are invalid');
  }
  const contractYears =
    input.contractYears === undefined
      ? input.program.contract_years
      : input.contractYears;
  if (!Number.isSafeInteger(contractYears) || contractYears < 1) {
    throw new RangeError('ecosystem contract years must be a positive integer');
  }
  if (
    input.measurementUncertaintyPct !== undefined &&
    (!Number.isFinite(input.measurementUncertaintyPct) ||
      input.measurementUncertaintyPct < 0 ||
      input.measurementUncertaintyPct > 100)
  ) {
    // The credit calculation refuses this band, so persisting it would crash
    // the next invariant sweep: refuse at the record boundary instead.
    throw new RangeError('measurement uncertainty must be in [0, 100]');
  }
  const ends = addYears(input.yearIndex, input.day, contractYears);
  return {
    id: input.id,
    programId: input.program.id,
    contractYears,
    termYears: contractYears,
    ...(input.fieldId === undefined ? {} : { fieldId: input.fieldId }),
    practice: input.practice,
    creditUnit: input.program.credit_unit,
    status: 'enrolled',
    acres: requireAcres(input.acres),
    startedYearIndex: input.yearIndex,
    startedDay: input.day,
    endsYearIndex: ends.yearIndex,
    endsDay: ends.day,
    ...(input.measurementUncertaintyPct === undefined
      ? {}
      : { measurementUncertaintyPct: input.measurementUncertaintyPct }),
    registryFeeCents: ecosystemRegistryFeeCents(input.program, input.acres),
    permanenceYears: Math.min(input.program.permanence_years, contractYears),
  };
}

/** Published effective enrollment term, never the catalog permanence default. */
export function ecosystemEnrollmentTermYears(
  record: Pick<EcosystemMarketRecordState, 'termYears' | 'contractYears'>,
): number {
  return record.termYears ?? record.contractYears ?? 1;
}

/**
 * True when one practice action is corroborated by a completed work order on
 * the inspected field. A typed log sentence with no bound order is a note, not
 * evidence of the practice, and never earns credits.
 */
function corroboratedPracticeAction(
  state: FarmState,
  fieldId: string,
  action: string,
): boolean {
  return (state.extendedSystems?.operationsLog ?? []).some((entry) => {
    if (
      entry.action !== action ||
      entry.targetId !== fieldId ||
      entry.workOrderId === undefined ||
      // Practice evidence is per-year: a prior season's filed work cannot
      // substantiate this year's credits from inside the retention window.
      entry.yearIndex !== state.clock.yearIndex
    ) {
      return false;
    }
    const order = state.workOrders.find(
      (candidate) => candidate.id === entry.workOrderId,
    );
    return (
      order !== undefined &&
      order.status === 'complete' &&
      order.operation === action &&
      order.fieldId === fieldId
    );
  });
}

/** Checks that a verifier's evidence binds to the inspected field and practice. */
export function ecosystemEvidenceValid(
  evidence: EcosystemVerificationEvidence | undefined,
  record: EcosystemMarketRecordState,
  state?: FarmState,
): boolean {
  const shaped =
    evidence !== undefined &&
    evidence.fieldId.trim().length > 0 &&
    evidence.loggedActions.length > 0 &&
    evidence.loggedActions.every((action) => action.trim().length > 0) &&
    evidence.practice === record.practice;
  if (!shaped || evidence === undefined) return false;
  // Evidence must be for the enrolled field, not merely for some field that
  // has the same practice logged: a record cannot be verified off another
  // field's work.
  if (record.fieldId !== undefined && evidence.fieldId !== record.fieldId) {
    return false;
  }
  if (state === undefined) return true;
  const field = state.fields.find(
    (candidate) => candidate.id === evidence.fieldId,
  );
  if (field === undefined || record.acres > field.acres) return false;
  return evidence.loggedActions.every((action) =>
    corroboratedPracticeAction(state, evidence.fieldId, action),
  );
}

/** Operations-log actions a practice claim must be able to show. */
export function requiredActionsForPractice(
  practice: string | Pick<EcosystemProgram, 'practice'>,
): readonly string[] {
  const id = typeof practice === 'string' ? practice : practice.practice;
  const catalogActions = ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS[id];
  if (catalogActions !== undefined) return catalogActions;
  const token = id.toLowerCase();
  if (token.includes('spray') || token.includes('ipm')) return ['spray'];
  if (token.includes('harvest')) return ['harvest'];
  // Fail closed: an unrecognised practice has no evidence requirement that a
  // filed action could accidentally satisfy. Add it to the catalog map above
  // (or a keyword rule) before it can be verified.
  return [];
}

/** Field-and-practice check for an enrollment or verification claim. */
export function ecosystemFieldPracticeEligible(
  state: FarmState,
  input: {
    readonly fieldId?: string;
    readonly acres: number;
    readonly practice: string;
    readonly loggedActions?: readonly string[];
  },
): { readonly ok: boolean; readonly reasons: readonly string[] } {
  const reasons: string[] = [];
  if (input.fieldId === undefined || input.fieldId.length === 0) {
    reasons.push('no_field');
  }
  const field = state.fields.find(
    (candidate) => candidate.id === input.fieldId,
  );
  if (field === undefined) {
    reasons.push('unknown_field');
  } else if (input.acres > field.acres) {
    reasons.push('acres_exceed_field');
  }
  const requiredActions = requiredActionsForPractice(input.practice);
  // Only entries corroborated by a completed work order count as practice
  // evidence; free-text notes are deliberately excluded from this seam.
  const corroborated = requiredActions.flatMap((action) =>
    (state.extendedSystems?.operationsLog ?? [])
      .filter(
        (entry) =>
          entry.action === action &&
          entry.targetId === input.fieldId &&
          entry.workOrderId !== undefined,
      )
      .map((entry) => {
        const order = state.workOrders.find(
          (candidate) => candidate.id === entry.workOrderId,
        );
        return order !== undefined &&
          order.status === 'complete' &&
          order.operation === action &&
          order.fieldId === input.fieldId
          ? {
              action: entry.action,
              ...(entry.targetId === undefined
                ? {}
                : { targetId: entry.targetId }),
              filedByAgent: entry.filedByAgent,
            }
          : undefined;
      })
      .filter(
        (record): record is NonNullable<typeof record> => record !== undefined,
      ),
  );
  const outcome = evaluatePracticeEvidence({
    fieldId: input.fieldId ?? '',
    practice: input.practice,
    requiredActions,
    filedActions: corroborated,
  });
  reasons.push(...outcome.reasons);
  return { ok: reasons.length === 0, reasons };
}

/** True while a record still occupies an acre-year or settlement slot. */
function ecosystemRecordActive(record: EcosystemMarketRecordState): boolean {
  return (
    record.status === 'pending' ||
    record.status === 'enrolled' ||
    record.status === 'verified'
  );
}

/** Finds the active ecosystem record already claiming a field-year. */
export function ecosystemStackingConflict(
  records: readonly EcosystemMarketRecordState[] | undefined,
  fieldId: string,
  yearIndex: number,
): EcosystemMarketRecordState | undefined {
  return (records ?? []).find(
    (record) =>
      ecosystemRecordActive(record) &&
      record.fieldId === fieldId &&
      record.startedYearIndex === yearIndex,
  );
}

/** Finds the active duplicate for one program, field and crop year. */
export function ecosystemEnrollmentDuplicate(
  records: readonly EcosystemMarketRecordState[] | undefined,
  programId: string,
  fieldId: string,
  yearIndex: number,
): EcosystemMarketRecordState | undefined {
  return (records ?? []).find(
    (record) =>
      ecosystemRecordActive(record) &&
      record.programId === programId &&
      record.fieldId === fieldId &&
      record.startedYearIndex === yearIndex,
  );
}

/**
 * One shared enrollment guard for every public ecosystem enrollment path.
 * Both the season and annual tools must call this before booking a record;
 * otherwise two enrollments on one program-field-year can make both records
 * unverifiable while both registration fees are spent.
 */
export function ecosystemEnrollmentGuards(
  records: readonly EcosystemMarketRecordState[] | undefined,
  programId: string,
  fieldId: string,
  yearIndex: number,
):
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly code: 'ALREADY_ENROLLED' | 'PROGRAM_CONFLICT';
      readonly existingRecordId: string;
    } {
  const duplicate = ecosystemEnrollmentDuplicate(
    records,
    programId,
    fieldId,
    yearIndex,
  );
  if (duplicate !== undefined) {
    return {
      ok: false,
      code: 'ALREADY_ENROLLED',
      existingRecordId: duplicate.id,
    };
  }
  const conflict = ecosystemStackingConflict(records, fieldId, yearIndex);
  if (conflict !== undefined) {
    return {
      ok: false,
      code: 'PROGRAM_CONFLICT',
      existingRecordId: conflict.id,
    };
  }
  return { ok: true };
}

/** Persisted evidence kinds a program measurement can require. */
export type EcosystemEvidenceKind =
  | 'operations_log'
  | 'soil_test'
  | 'remote_sensing';

/** Discriminates the persisted evidence a program measurement requires. */
export function ecosystemEvidenceKind(
  program: EcosystemProgram,
): EcosystemEvidenceKind {
  if (program.measurement === 'soil_test') return 'soil_test';
  if (program.measurement === 'remote_sensing') return 'remote_sensing';
  return 'operations_log';
}

/** Finds a current-year, available soil test backing a field claim. */
function ecosystemSoilTestEvidence(
  state: FarmState,
  fieldId: string,
): SoilTestRecord | undefined {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  return filedSoilTestForYear(
    field?.soilTests,
    state.clock.yearIndex,
    state.clock,
  );
}

/** Finds a current-year, unexpired imagery order backing a field claim. */
function ecosystemImageryEvidence(
  state: FarmState,
  fieldId: string,
): ImageryOrder | undefined {
  const current = infoDate(state.clock.yearIndex, state.clock.day);
  return (state.extendedSystems?.imagery?.orders ?? []).find(
    (order) =>
      order.fieldId === fieldId &&
      order.orderedYearIndex === state.clock.yearIndex &&
      imageryFresh(order, current),
  );
}

/**
 * True when a record's verified credits have already been settled. The typed
 * year/day fields are the documented marker; the note is kept as a legacy and
 * human-readable mirror so old snapshots still read as settled.
 */
export function ecosystemCreditsSettled(
  record: EcosystemMarketRecordState,
): boolean {
  return (
    (record.settledYearIndex !== undefined &&
      record.settledDay !== undefined) ||
    (record.note ?? '') === 'credits settled'
  );
}

/**
 * One settlement price shared by the explicit tool and both Night passes. A
 * supplied programme prices the issued credits; the programme-less Night sweep
 * falls back to the quote fixed at verification. Both agree for a record
 * verified under the current programme price.
 */
export function ecosystemSettlementCents(
  record: EcosystemMarketRecordState,
  program?: EcosystemProgram,
): number {
  if (program !== undefined) {
    return ecosystemCreditPaymentCents(program, record.creditsIssued ?? 0);
  }
  const quote = record.settlementQuoteCents;
  return quote !== undefined && Number.isSafeInteger(quote) && quote >= 0
    ? quote
    : 0;
}

/**
 * One settlement marker written by every payment path: the typed year/day
 * fields plus the note mirror. Purpose: the guard and the status NAV read the
 * same marker no matter which path settled the record.
 */
export function ecosystemSettlementMarker(
  record: EcosystemMarketRecordState,
  clock: { readonly yearIndex: number; readonly day: number },
): EcosystemMarketRecordState {
  return {
    ...record,
    note: 'credits settled',
    settledYearIndex: clock.yearIndex,
    settledDay: clock.day,
  };
}

/** One stable notice id for a record's settlement, shared by every path. */
export function ecosystemSettlementNoticeId(
  record: Pick<EcosystemMarketRecordState, 'id'>,
): string {
  return `NOTICE-ECOSYSTEM-SETTLED-${record.id}`;
}

/**
 * Stable ledger completion key making a field-year's credit payment
 * at-most-once, even when two records claim the same field-year.
 */
export function ecosystemSettlementOnceKey(
  record: Pick<EcosystemMarketRecordState, 'id'> &
    Partial<
      Pick<
        EcosystemMarketRecordState,
        'fieldId' | 'startedYearIndex' | 'lastVerificationYearIndex'
      >
    >,
  yearIndex = record.lastVerificationYearIndex ?? record.startedYearIndex,
): string {
  return `ecosystem:${record.id}:${
    record.fieldId === undefined || yearIndex === undefined
      ? 'na'
      : `${record.fieldId}:${yearIndex}`
  }`;
}

/** Verifies an enrolled record and issues credits, or rejects a failed practice. */
export function verifyEcosystemCredits(
  input: EcosystemVerificationInput,
): EcosystemMarketRecordState {
  if (
    input.record.status === 'cancelled' ||
    input.record.status === 'expired' ||
    input.record.status === 'rejected'
  ) {
    return { ...input.record, rejectionReason: 'record_not_active' };
  }
  if (
    !input.practiceVerified ||
    (input.evidence !== undefined &&
      !ecosystemEvidenceValid(input.evidence, input.record))
  ) {
    return { ...input.record, status: 'rejected', creditsIssued: 0 };
  }
  const uncertainty =
    input.measurementUncertaintyPct ??
    input.record.measurementUncertaintyPct ??
    0;
  const years = Math.max(
    1,
    input.record.contractYears ?? input.program.contract_years,
  );
  const creditsIssued = ecosystemCreditUnits(
    input.program,
    input.record.acres,
    years,
    uncertainty,
  );
  return {
    ...input.record,
    status: 'verified',
    creditsIssued,
    creditUnit: input.program.credit_unit,
    measurementUncertaintyPct: uncertainty,
    settlementQuoteCents: ecosystemCreditPaymentCents(
      input.program,
      creditsIssued,
    ),
    lastVerificationYearIndex: input.yearIndex,
    lastVerificationDay: input.day,
  };
}

/** Enrolls a record on the one-season contract option for in-season settlement. */
export function ecosystemEnrollmentRecordForSeason(
  input: Omit<EcosystemEnrollmentInput, 'contractYears'>,
): EcosystemMarketRecordState {
  return ecosystemEnrollmentRecord({
    ...input,
    contractYears: ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS,
  });
}

/**
 * One-year verification: evidence is mandatory, a field can be verified once
 * per crop year, and each pass issues only that year's credits.
 */
export function verifyEcosystemCreditsForYear(
  input: EcosystemVerificationInput,
): EcosystemMarketRecordState {
  if (
    input.record.status === 'cancelled' ||
    input.record.status === 'expired' ||
    (input.record.status === 'rejected' &&
      input.record.lastVerificationYearIndex === input.yearIndex)
  ) {
    return { ...input.record, rejectionReason: 'record_not_active' };
  }
  const claimFieldId = input.evidence?.fieldId ?? input.record.fieldId ?? '';
  if (
    input.state !== undefined &&
    crpConservationConflict(input.state, claimFieldId, input.yearIndex) !==
      undefined
  ) {
    return {
      ...input.record,
      status: 'rejected',
      creditsIssued: 0,
      rejectionReason: 'PROGRAM_CONFLICT',
      lastVerificationYearIndex: input.yearIndex,
      lastVerificationDay: input.day,
    };
  }
  if (!ecosystemEvidenceValid(input.evidence, input.record)) {
    return {
      ...input.record,
      status: 'rejected',
      creditsIssued: 0,
      rejectionReason: 'invalid_evidence',
      lastVerificationYearIndex: input.yearIndex,
      lastVerificationDay: input.day,
    };
  }
  const records = input.records ?? input.state?.ecosystemMarkets?.records;
  if (records !== undefined) {
    const conflict = ecosystemStackingConflict(
      records.filter((candidate) => candidate.id !== input.record.id),
      claimFieldId,
      input.yearIndex,
    );
    if (conflict !== undefined) {
      return {
        ...input.record,
        status: 'rejected',
        creditsIssued: 0,
        rejectionReason: 'PROGRAM_CONFLICT',
        lastVerificationYearIndex: input.yearIndex,
        lastVerificationDay: input.day,
      };
    }
  }
  const evidenceKind = ecosystemEvidenceKind(input.program);
  if (
    evidenceKind === 'soil_test' &&
    (input.state === undefined ||
      ecosystemSoilTestEvidence(input.state, claimFieldId) === undefined)
  ) {
    return {
      ...input.record,
      status: 'rejected',
      creditsIssued: 0,
      rejectionReason: 'missing_soil_test',
      lastVerificationYearIndex: input.yearIndex,
      lastVerificationDay: input.day,
    };
  }
  const advisory =
    evidenceKind === 'remote_sensing' &&
    (input.state === undefined ||
      ecosystemImageryEvidence(input.state, claimFieldId) === undefined);
  if (input.record.lastVerificationYearIndex === input.yearIndex) {
    return input.record;
  }
  const verified = verifyEcosystemCredits(input);
  if (verified.status !== 'verified') return verified;
  const uncertainty = Math.max(
    input.measurementUncertaintyPct ??
      input.record.measurementUncertaintyPct ??
      0,
    advisory ? 5 : 0,
  );
  const creditsIssued = ecosystemCreditUnits(
    input.program,
    input.record.acres,
    1,
    uncertainty,
  );
  return {
    ...verified,
    creditsIssued,
    measurementUncertaintyPct: uncertainty,
    ...(advisory ? { measurementAdvisory: true } : {}),
    settlementQuoteCents: ecosystemCreditPaymentCents(
      input.program,
      creditsIssued,
    ),
  };
}

/**
 * State-backed verification: evidence must resolve to a real field, match
 * agent-filed operations, and the record earns exactly one year of credits.
 * This is the integrity path the live verify tool should call.
 */
export function verifyEcosystemCreditsFromState(
  state: FarmState,
  input: {
    readonly record: EcosystemMarketRecordState;
    readonly program: EcosystemProgram;
    readonly evidence: EcosystemVerificationEvidence | undefined;
  },
): {
  readonly record: EcosystemMarketRecordState;
  readonly accepted: boolean;
  readonly reasons: readonly string[];
} {
  const { record, program, evidence } = input;
  const reVerifiable =
    record.status === 'rejected' &&
    record.lastVerificationYearIndex !== state.clock.yearIndex;
  if (
    record.status !== 'enrolled' &&
    record.status !== 'pending' &&
    record.status !== 'verified' &&
    !reVerifiable
  ) {
    return {
      record,
      accepted: false,
      reasons: ['record_not_active'],
    };
  }
  if (!ecosystemEvidenceValid(evidence, record, state)) {
    return {
      record: {
        ...record,
        status: 'rejected',
        creditsIssued: 0,
        lastVerificationYearIndex: state.clock.yearIndex,
        lastVerificationDay: state.clock.day,
      },
      accepted: false,
      reasons: ['invalid_evidence'],
    };
  }
  const claim = ecosystemFieldPracticeEligible(state, {
    ...(evidence === undefined ? {} : { fieldId: evidence.fieldId }),
    acres: record.acres,
    practice: record.practice,
    loggedActions:
      evidence?.loggedActions ??
      verificationEvidenceForState(state, 'dig_check').loggedActions,
  });
  if (!claim.ok) {
    return {
      record: { ...record, status: 'rejected', creditsIssued: 0 },
      accepted: false,
      reasons: claim.reasons,
    };
  }
  const claimFieldId = evidence?.fieldId ?? record.fieldId ?? '';
  const conflict = ecosystemStackingConflict(
    (state.ecosystemMarkets?.records ?? []).filter(
      (candidate) => candidate.id !== record.id,
    ),
    claimFieldId,
    state.clock.yearIndex,
  );
  if (conflict !== undefined) {
    return {
      record: { ...record, status: 'rejected', creditsIssued: 0 },
      accepted: false,
      reasons: ['PROGRAM_CONFLICT'],
    };
  }
  if (
    crpConservationConflict(state, claimFieldId, state.clock.yearIndex) !==
    undefined
  ) {
    return {
      record,
      accepted: false,
      reasons: ['PROGRAM_CONFLICT'],
    };
  }
  if (
    hasLedgerOnceKey(
      state.ledger,
      ecosystemSettlementOnceKey(record, state.clock.yearIndex),
    )
  ) {
    return {
      record,
      accepted: false,
      reasons: ['FIELD_YEAR_SETTLED'],
    };
  }
  const verified = verifyEcosystemCreditsForYear({
    record,
    program,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    measurementUncertaintyPct: record.measurementUncertaintyPct ?? 0,
    practiceVerified: true,
    state,
    ...(evidence === undefined ? {} : { evidence }),
  });
  if (verified.rejectionReason !== undefined) {
    return {
      record: { ...verified, status: 'rejected', creditsIssued: 0 },
      accepted: false,
      reasons: [verified.rejectionReason],
    };
  }
  const reasons =
    verified === record
      ? ['already_verified_this_year']
      : verified.measurementAdvisory === true
        ? ['measurement_advisory']
        : [];
  return {
    record: verified,
    accepted: verified.status === 'verified' || verified === record,
    reasons,
  };
}

/** Verified credit value still off balance sheet, for a scored NAV bucket. */
export function ecosystemCreditsNavCents(
  state: FarmState,
  programs: readonly EcosystemProgram[],
): number {
  return (state.ecosystemMarkets?.records ?? [])
    .filter(
      (record) =>
        record.status === 'verified' &&
        !ecosystemCreditsSettled(record) &&
        !hasLedgerOnceKey(state.ledger, ecosystemSettlementOnceKey(record)),
    )
    .reduce((sum, record) => {
      const program = programs.find(
        (candidate) => candidate.id === record.programId,
      );
      return program === undefined
        ? sum
        : sum + ecosystemNavCents(record, program);
    }, 0);
}

/** Cancels a verified record and returns the permanence clawback it triggers. */
export function cancelEcosystemEnrollmentRecord(input: {
  readonly record: EcosystemMarketRecordState;
  readonly program: EcosystemProgram;
  readonly yearsHeld: number;
  readonly reversalPct?: number;
}): {
  readonly record: EcosystemMarketRecordState;
  readonly clawback: EcosystemClawback;
} {
  const clawback = ecosystemPermanenceClawback(input);
  // An enrolled-but-not-yet-verified record has no credits to claw back, but
  // cancelling it must still take it out of the active book. Previously the
  // tool reported success while leaving the enrollment enrolled.
  const cancelled =
    clawback.status === 'cancelled' || input.record.status !== 'verified';
  return {
    record: {
      ...input.record,
      status: cancelled ? 'cancelled' : input.record.status,
      ...(cancelled ? { creditsIssued: 0 } : {}),
    },
    clawback,
  };
}

/** True when an enrolled or verified record has reached its contract end. */
export function ecosystemRecordExpired(
  record: Pick<EcosystemMarketRecordState, 'endsYearIndex' | 'endsDay'>,
  yearIndex: number,
  day: number,
): boolean {
  if (record.endsYearIndex === undefined || record.endsDay === undefined) {
    return false;
  }
  return (
    yearIndex > record.endsYearIndex ||
    (yearIndex === record.endsYearIndex && day >= record.endsDay)
  );
}

/** Expires enrolled/pending records and verified records whose term has ended. */
export function expireEcosystemRecords(
  records: readonly EcosystemMarketRecordState[] | undefined,
  yearIndex: number,
  day: number,
): readonly EcosystemMarketRecordState[] {
  return (records ?? []).map((record) => {
    if (
      (record.status === 'enrolled' || record.status === 'pending') &&
      ecosystemRecordExpired(record, yearIndex, day)
    ) {
      return { ...record, status: 'expired' as const };
    }
    if (
      record.status === 'verified' &&
      ecosystemRecordExpired(record, yearIndex, day)
    ) {
      return { ...record, status: 'expired' as const };
    }
    return record;
  });
}

/**
 * Night hook: expires ecosystem records whose contract term has ended and
 * settles verified credits from the engine-derived quote recorded at
 * verification. This makes auto-settlement reachable in the default ruleset
 * without requiring the optional ecosystem programme option.
 */
export function expireEcosystemRecordsForState(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const records = state.ecosystemMarkets?.records ?? [];
  if (records.length === 0) return state;
  const expired = expireEcosystemRecords(records, clock.yearIndex, clock.day);
  const newlyExpired = expired.filter(
    (record, index) => record.status !== records[index]?.status,
  );
  if (newlyExpired.length === 0) return state;
  let ledger = state.ledger;
  let cashChanged = false;
  const settledIds: string[] = [];
  const notices = [...state.notices];
  const updated = expired.map((record) => {
    if (
      record.status !== 'expired' ||
      ecosystemCreditsSettled(record) ||
      records.find((candidate) => candidate.id === record.id)?.status !==
        'verified'
    ) {
      return record;
    }
    const paymentCents = ecosystemSettlementCents(record);
    if (paymentCents <= 0) return record;
    const claimYear =
      record.lastVerificationYearIndex ?? record.startedYearIndex;
    if (
      crpConservationConflict(state, record.fieldId ?? '', claimYear) !==
      undefined
    ) {
      return record;
    }
    const onceKey = ecosystemSettlementOnceKey(record);
    if (hasLedgerOnceKey(ledger, onceKey)) return record;
    ledger = postLedgerEntry(
      ledger,
      clock,
      `Auto-settle ecosystem credits ${record.id}`,
      [
        { accountId: 'cash', direction: 'debit', amountCents: paymentCents },
        {
          accountId: 'other_income',
          direction: 'credit',
          amountCents: paymentCents,
        },
      ],
      onceKey,
    );
    cashChanged = true;
    settledIds.push(record.id);
    const noticeId = ecosystemSettlementNoticeId(record);
    if (!notices.some((notice) => notice.id === noticeId)) {
      notices.push({
        id: noticeId,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'ECOSYSTEM_CREDITS_SETTLED',
        message: `Ecosystem credits ${record.id} settled automatically for ${paymentCents} cents`,
      });
    }
    return ecosystemSettlementMarker(record, clock);
  });
  return {
    ...state,
    ledger,
    ...(cashChanged
      ? {
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
        }
      : {}),
    ecosystemMarkets: { ...state.ecosystemMarkets, records: updated },
    notices: [
      ...notices,
      ...newlyExpired
        .filter((record) => !settledIds.includes(record.id))
        .map((record) => ({
          id: uniqueNoticeId(
            `NOTICE-ECOSYSTEM-EXPIRED-${record.id}-${clock.yearIndex}`,
            state.notices,
          ),
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'ECOSYSTEM_RECORD_EXPIRED',
          message: `Ecosystem record ${record.id} reached its contract end`,
        })),
    ],
  };
}

/** Payment owed for verified credits at the published programme price. */
export function ecosystemCreditPaymentCents(
  program: EcosystemProgram,
  credits: number,
): number {
  if (!Number.isFinite(credits) || credits < 0) {
    throw new RangeError('credits must be finite and non-negative');
  }
  return Math.round(credits * program.credit_price_cents);
}

/**
 * Ecosystem value booked into NAV; settled records are cash, not NAV. The
 * registry fee is charged to cash at enrollment, so it is a sunk cost and must
 * not be subtracted a second time from the credit receivable.
 */
export function ecosystemNavCents(
  record: EcosystemMarketRecordState,
  program: EcosystemProgram,
): number {
  if (record.status !== 'verified' || ecosystemCreditsSettled(record)) return 0;
  return ecosystemCreditPaymentCents(program, record.creditsIssued ?? 0);
}

/** Applies permanence and reversal rules to a verified record. */
export function ecosystemPermanenceClawback(input: {
  readonly record: EcosystemMarketRecordState;
  readonly program: EcosystemProgram;
  readonly yearsHeld: number;
  readonly reversalPct?: number;
}): EcosystemClawback {
  if (input.record.status !== 'verified') {
    return { clawbackCents: 0, status: 'verified', reason: 'none' };
  }
  if (
    input.record.permanenceYears !== undefined &&
    input.yearsHeld < input.record.permanenceYears
  ) {
    const paid = ecosystemCreditPaymentCents(
      input.program,
      input.record.creditsIssued ?? 0,
    );
    return {
      clawbackCents: paid * 2,
      status: 'cancelled',
      reason: 'permanence_breach',
    };
  }
  const reversal = input.reversalPct ?? 0;
  if (reversal <= 0) {
    return { clawbackCents: 0, status: 'verified', reason: 'none' };
  }
  if (!Number.isFinite(reversal) || reversal > 100) {
    throw new RangeError('reversal percentage must be in [0, 100]');
  }
  const paid = ecosystemCreditPaymentCents(
    input.program,
    input.record.creditsIssued ?? 0,
  );
  return {
    clawbackCents: Math.round((paid * reversal) / 100),
    status: 'cancelled',
    reason: 'reversal',
  };
}

/** Whole permanence years held by a verified record on a given clock: one
 * day-adjusted count shared by the pending-clawback preview and the cancel
 * handler, so a record one day short of its anniversary is never a full year. */
export function ecosystemYearsHeld(
  record: EcosystemMarketRecordState,
  clock: { readonly yearIndex: number; readonly day: number },
): number {
  let years = clock.yearIndex - record.startedYearIndex;
  if (years > 0 && clock.day < record.startedDay) years -= 1;
  return Math.max(0, years);
}

/** Clawback liability projected for a record without mutating or cancelling it. */
export function ecosystemPendingClawbackCents(
  record: EcosystemMarketRecordState,
  program: EcosystemProgram,
  clock: { readonly yearIndex: number; readonly day: number },
): number {
  if (record.status !== 'verified') return 0;
  return ecosystemPermanenceClawback({
    record,
    program,
    yearsHeld: ecosystemYearsHeld(record, clock),
  }).clawbackCents;
}

/** Add years. */
function addYears(
  yearIndex: number,
  day: number,
  years: number,
): { readonly yearIndex: number; readonly day: number } {
  return { yearIndex: yearIndex + years, day };
}

/** Require acres. */
function requireAcres(acres: number): number {
  if (!Number.isFinite(acres) || acres <= 0) {
    throw new RangeError('ecosystem acres must be positive');
  }
  return acres;
}

/** Is year. */
function isYear(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

/** Is day. */
function isDay(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 1 && value <= 365;
}
