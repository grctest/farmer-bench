/** Models carbon, water-quality and biodiversity market enrolment and settlement. */
import { ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS } from '../catalog/ecosystem-markets.ts';
import type { EcosystemProgram } from '../catalog/schemas.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import { clockAtTick, type SimClock } from './clock.ts';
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

/** Permanence breach claws back this multiple of the settled credit payment. */
export const ECOSYSTEM_EARLY_EXIT_CLAWBACK_MULTIPLIER = 2;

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

/**
 * Published catalogue view of ecosystem programs for option pickers and
 * enrollment discovery. Derived from the same catalog rows the enrollment and
 * sales paths quote from, so a card never invents a rate, term or tool the
 * enrollment does not honour.
 */
export function ecosystemProgramCatalogueRows(
  programs: readonly EcosystemProgram[],
): readonly {
  readonly id: string;
  readonly name: string;
  readonly kind: string;
  readonly practice: string;
  readonly creditUnit: string;
  readonly creditPriceCents: number;
  readonly registryFeeCentsPerAcre: number;
  readonly contractYears: number;
  readonly creditRatePerAcreYear: number;
  readonly eligibleCropIds: readonly string[];
  readonly requiredActions: readonly string[];
  readonly enrollmentPrerequisite: string;
  readonly enablingTool: string;
  readonly measurement: string;
  readonly verification: string;
  readonly seasonContractYears: number;
  readonly seasonEnablingTool: string;
  readonly permanenceYears: number;
  readonly earlyExitClawbackMultiplier: number;
}[] {
  return programs.map((program) => ({
    id: program.id,
    name: program.name,
    kind: program.kind,
    practice: program.practice,
    creditUnit: program.credit_unit,
    creditPriceCents: program.credit_price_cents,
    registryFeeCentsPerAcre: program.registry_fee_cents_per_acre,
    contractYears: program.contract_years,
    creditRatePerAcreYear: ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR[program.kind],
    eligibleCropIds: [...program.eligible_crop_ids],
    requiredActions: [...requiredActionsForPractice(program.practice)],
    // Both enrollment tools require the completed practice and its filed
    // operations-log entry for the current crop year before charging a fee.
    enrollmentPrerequisite:
      'complete the practice work order and file its operations-log entry, then enroll, then verify',
    enablingTool: 'enroll_ecosystem_market',
    measurement: program.measurement,
    verification: program.verification,
    seasonContractYears: ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS,
    seasonEnablingTool: 'enroll_ecosystem_market_season',
    permanenceYears: program.permanence_years,
    earlyExitClawbackMultiplier: ECOSYSTEM_EARLY_EXIT_CLAWBACK_MULTIPLIER,
  }));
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
  // The one-season contract expires at the current crop year's end so the
  // term is reachable inside the 365-day horizon whatever day it starts.
  const ends =
    contractYears === ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS
      ? { yearIndex: input.yearIndex, day: 365 }
      : addYears(input.yearIndex, input.day, contractYears);
  return {
    id: input.id,
    programId: input.program.id,
    contractYears,
    termYears: contractYears,
    ...(input.fieldId === undefined ? {} : { fieldId: input.fieldId }),
    cropId: input.cropId,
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
    // Permanence is the catalog obligation, independent of the contract term:
    // the one-season contract settles inside a year but still carries the
    // program's published permanence window.
    permanenceYears: input.program.permanence_years,
  };
}

/** Published effective enrollment term, never the catalog permanence default. */
export function ecosystemEnrollmentTermYears(
  record: Pick<EcosystemMarketRecordState, 'termYears' | 'contractYears'>,
): number {
  return record.termYears ?? record.contractYears ?? 1;
}

/**
 * Practices whose enrolled stand may legitimately be replaced by a
 * cover/habitat crop without invalidating the field's eligible crop claim.
 */
const COVER_PRACTICES: ReadonlySet<string> = new Set([
  'cover_crop',
  'habitat_strip',
]);

/**
 * True when the field's current crop stand contradicts the enrolled crop.
 * A field with no stand (opening, post-harvest, terminated) never conflicts;
 * cover and habitat programs may also run over a cover-mix stand.
 */
function cropStandConflicts(
  field: FarmState['fields'][number],
  practice: string,
  cropId: string | undefined,
): boolean {
  if (cropId === undefined || cropId.length === 0) return false;
  const stand = field.cropStand;
  if (stand === undefined) return false;
  if (stand.cropId === cropId) return false;
  if (COVER_PRACTICES.has(practice) && stand.cropId === 'cover_mix') {
    return false;
  }
  return true;
}

/**
 * True when one filed action on the inspected field is real practice evidence:
 * either the operator filed it directly, or it is corroborated by a completed
 * work order on the field completed inside the claim year. A prior season's
 * work order cannot substantiate this year's credits.
 */
function practiceEvidenceAction(
  state: FarmState,
  fieldId: string,
  action: string,
  yearIndex: number = state.clock.yearIndex,
): boolean {
  return (state.extendedSystems?.operationsLog ?? []).some((entry) => {
    if (
      entry.action !== action ||
      entry.targetId !== fieldId ||
      // Practice evidence is per-year: a prior season's filed work cannot
      // substantiate this year's credits from inside the retention window.
      entry.yearIndex !== yearIndex
    ) {
      return false;
    }
    if (entry.workOrderId === undefined) return entry.filedByAgent;
    const order = state.workOrders.find(
      (candidate) => candidate.id === entry.workOrderId,
    );
    if (
      order === undefined ||
      order.status !== 'complete' ||
      order.operation !== action ||
      order.fieldId !== fieldId
    ) {
      return false;
    }
    const completed = clockAtTick(order.lastProgressTick ?? order.createdTick);
    return completed.yearIndex === yearIndex;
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
  // The enrolled crop must not contradict the field's current stand.
  if (cropStandConflicts(field, record.practice, record.cropId)) return false;
  return evidence.loggedActions.every((action) =>
    practiceEvidenceAction(state, evidence.fieldId, action),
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

/**
 * Current-year filed-evidence count and required actions for one record. Uses
 * the same per-year `practiceEvidenceAction` gate as the verifier so an
 * observation or read tool can never report more evidence than verification
 * would accept.
 */
export function ecosystemEvidenceSummaryForState(
  state: FarmState,
  record: Pick<EcosystemMarketRecordState, 'fieldId' | 'practice'>,
): {
  readonly evidenceLogged: number;
  readonly requiredActions: readonly string[];
} {
  const requiredActions = requiredActionsForPractice(record.practice);
  const fieldId = record.fieldId ?? '';
  if (fieldId.length === 0 || requiredActions.length === 0) {
    return { evidenceLogged: 0, requiredActions };
  }
  const evidenceLogged = (state.extendedSystems?.operationsLog ?? []).filter(
    (entry) =>
      requiredActions.includes(entry.action) &&
      entry.targetId === fieldId &&
      practiceEvidenceAction(state, fieldId, entry.action),
  ).length;
  return { evidenceLogged, requiredActions };
}

/** Completed current-year work orders on the field that corroborate a required action. */
function corroboratingWorkOrdersFor(
  state: FarmState,
  fieldId: string,
  requiredActions: readonly string[],
  yearIndex: number,
): readonly FarmState['workOrders'][number][] {
  return state.workOrders.filter((order) => {
    if (
      order.status !== 'complete' ||
      order.fieldId !== fieldId ||
      !requiredActions.includes(order.operation)
    ) {
      return false;
    }
    const completed = clockAtTick(order.lastProgressTick ?? order.createdTick);
    return completed.yearIndex === yearIndex;
  });
}

/** Field-and-practice check for an enrollment or verification claim. */
export function ecosystemFieldPracticeEligible(
  state: FarmState,
  input: {
    readonly fieldId?: string;
    readonly cropId?: string;
    readonly acres: number;
    readonly practice: string;
    readonly loggedActions?: readonly string[];
    readonly yearIndex?: number;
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
  } else if (cropStandConflicts(field, input.practice, input.cropId)) {
    reasons.push('crop_stand_mismatch');
  }
  const yearIndex = input.yearIndex ?? state.clock.yearIndex;
  const requiredActions = requiredActionsForPractice(input.practice);
  // A completed work order that corroborates the practice must itself cover the
  // enrolled acreage: a one-acre token pass cannot certify a forty-acre claim.
  const corroboratingOrders = corroboratingWorkOrdersFor(
    state,
    input.fieldId ?? '',
    requiredActions,
    yearIndex,
  );
  const coveredAcres = corroboratingOrders.reduce(
    (sum, order) => sum + order.acres,
    0,
  );
  if (corroboratingOrders.length > 0 && coveredAcres < input.acres) {
    reasons.push(
      `insufficient_practice_coverage:${coveredAcres}_of_${input.acres}`,
    );
  }
  // Practice evidence is either an operator-filed log entry or an auto-logged
  // entry corroborated by a completed work order; free-text notes are
  // deliberately excluded from this seam. Both gates read this same set.
  const corroborated = (state.extendedSystems?.operationsLog ?? [])
    .filter(
      (entry) =>
        requiredActions.includes(entry.action) &&
        entry.targetId === input.fieldId &&
        practiceEvidenceAction(
          state,
          input.fieldId ?? '',
          entry.action,
          yearIndex,
        ),
    )
    .map((entry) => ({
      action: entry.action,
      ...(entry.targetId === undefined ? {} : { targetId: entry.targetId }),
      filedByAgent: true,
    }));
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

/**
 * True when a recorded contract still covers the target crop year. Purpose:
 * a 3-5 year catalog enrollment occupies every year through `endsYearIndex`,
 * so a guard that only compared `startedYearIndex` would let a second program
 * onto the same field in the following season.
 */
function ecosystemRecordCoversYear(
  record: EcosystemMarketRecordState,
  yearIndex: number,
  day?: number,
): boolean {
  const endYear = record.endsYearIndex ?? record.startedYearIndex;
  if (yearIndex < record.startedYearIndex || yearIndex > endYear) return false;
  // A term that ends mid-year releases the field on its last day, so a record
  // already expired at the claim day is not an active conflict.
  if (
    yearIndex === endYear &&
    day !== undefined &&
    record.endsDay !== undefined &&
    day >= record.endsDay
  ) {
    return false;
  }
  return true;
}

/** Finds the active ecosystem record already claiming a field-year. */
export function ecosystemStackingConflict(
  records: readonly EcosystemMarketRecordState[] | undefined,
  fieldId: string,
  yearIndex: number,
  day?: number,
): EcosystemMarketRecordState | undefined {
  return (records ?? []).find(
    (record) =>
      ecosystemRecordActive(record) &&
      record.fieldId === fieldId &&
      ecosystemRecordCoversYear(record, yearIndex, day),
  );
}

/** Finds the active duplicate for one program, field and crop year. */
export function ecosystemEnrollmentDuplicate(
  records: readonly EcosystemMarketRecordState[] | undefined,
  programId: string,
  fieldId: string,
  yearIndex: number,
  day?: number,
): EcosystemMarketRecordState | undefined {
  return (records ?? []).find(
    (record) =>
      ecosystemRecordActive(record) &&
      record.programId === programId &&
      record.fieldId === fieldId &&
      ecosystemRecordCoversYear(record, yearIndex, day),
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
  day?: number,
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
    day,
  );
  if (duplicate !== undefined) {
    return {
      ok: false,
      code: 'ALREADY_ENROLLED',
      existingRecordId: duplicate.id,
    };
  }
  const conflict = ecosystemStackingConflict(records, fieldId, yearIndex, day);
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

/**
 * Finds a current-year, available soil test backing a field claim. A test
 * whose sampling conditions invalidated the nitrate profile (or every
 * analyte) cannot certify a nitrogen practice: the gate skips it so the
 * record reports `missing_soil_test` until a usable retest is taken.
 */
function ecosystemSoilTestEvidence(
  state: FarmState,
  fieldId: string,
): SoilTestRecord | undefined {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  const usable = (field?.soilTests ?? []).filter((test) => {
    const invalidated = test.invalidatedAnalytes ?? [];
    return (
      !invalidated.includes('all') &&
      !invalidated.includes('nitrateNitrogenPpm')
    );
  });
  return filedSoilTestForYear(usable, state.clock.yearIndex, state.clock);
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
 * Finds a persisted current-year third-party inspection outcome on the field.
 * Purpose: a `third_party` verification program may not self-certify; the
 * independent check must be an actual recorded PASS outcome on a work order
 * belonging to the same field.
 */
function ecosystemThirdPartyEvidence(
  state: FarmState,
  fieldId: string,
): boolean {
  return (state.extendedSystems?.verification?.outcomes ?? []).some(
    (outcome) => {
      if (
        outcome.finding !== 'PASS' ||
        outcome.yearIndex !== state.clock.yearIndex
      ) {
        return false;
      }
      const order = state.workOrders.find(
        (candidate) => candidate.id === outcome.workOrderId,
      );
      return order !== undefined && order.fieldId === fieldId;
    },
  );
}

/** Uncertainty a fresh imagery reading contributes, from its published quality. */
export const ECOSYSTEM_IMAGERY_UNCERTAINTY_SCALE_PCT = 25;
/** Uncertainty a soil-test backed measurement contributes per multiplier unit. */
export const ECOSYSTEM_SOIL_TEST_UNCERTAINTY_PCT = 5;
/** Uncertainty a model-based measurement contributes when no field reading exists. */
export const ECOSYSTEM_MODEL_UNCERTAINTY_PCT = 10;

/**
 * Measurement uncertainty derived from persisted evidence rather than a caller
 * answer. Purpose: an agent cannot pick a 0% band and receive full credits; the
 * uncertainty follows the actual imagery confidence / soil-test quality.
 */
export function ecosystemMeasurementUncertaintyPct(
  state: FarmState,
  program: EcosystemProgram,
  fieldId: string,
): number {
  const kind = ecosystemEvidenceKind(program);
  if (kind === 'remote_sensing') {
    const imagery = ecosystemImageryEvidence(state, fieldId);
    if (imagery === undefined) return 5;
    const confidence = Number.isFinite(imagery.confidence)
      ? Math.max(0, Math.min(1, imagery.confidence))
      : 0;
    return (
      Math.round(
        (1 - confidence) * ECOSYSTEM_IMAGERY_UNCERTAINTY_SCALE_PCT * 10,
      ) / 10
    );
  }
  if (kind === 'soil_test') {
    const test = ecosystemSoilTestEvidence(state, fieldId);
    if (test === undefined) return 5;
    const multiplier = Number.isFinite(test.uncertaintyMultiplier)
      ? Math.max(0.1, test.uncertaintyMultiplier ?? 1)
      : 1;
    return (
      Math.round(ECOSYSTEM_SOIL_TEST_UNCERTAINTY_PCT * multiplier * 10) / 10
    );
  }
  return ECOSYSTEM_MODEL_UNCERTAINTY_PCT;
}

/**
 * Acres of a field encumbered by an active habitat-strip ecosystem record.
 * Purpose: land converted to habitat is out of commercial production for the
 * contract term, so the plant/harvest gates must respect that reservation.
 */
export function ecosystemHabitatAcres(
  state: FarmState,
  fieldId: string,
): number {
  return (state.ecosystemMarkets?.records ?? [])
    .filter(
      (record) =>
        record.fieldId === fieldId &&
        ecosystemRecordActive(record) &&
        record.practice.toLowerCase().includes('habitat'),
    )
    .reduce((sum, record) => sum + record.acres, 0);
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
 * Drops a prior verification year's settlement marker so a later contract year
 * can verify and settle again. A same-year marker is kept so the once-key guard
 * still reads as settled inside the year it was paid.
 */
function clearPriorSettlementMarker(
  record: EcosystemMarketRecordState,
  yearIndex: number,
): EcosystemMarketRecordState {
  const settledYear =
    record.settledYearIndex ??
    ((record.note ?? '') === 'credits settled'
      ? (record.lastVerificationYearIndex ?? record.startedYearIndex)
      : undefined);
  if (settledYear === undefined || settledYear === yearIndex) return record;
  const {
    settledYearIndex: _settledYear,
    settledDay: _settledDay,
    note: _note,
    ...rest
  } = record;
  return rest;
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
  return record.fieldId === undefined || yearIndex === undefined
    ? `ecosystem:${record.id}:na`
    : `ecosystem:${record.fieldId}:${yearIndex}`;
}

/**
 * Verifies an enrolled record and issues credits, or rejects a failed practice.
 * @deprecated Public tools must call `verifyEcosystemCreditsFromState`, which
 * resolves filed evidence against live state. When a state is supplied here the
 * state-backed evidence gate is still enforced, so this legacy helper cannot be
 * used as an evidence bypass.
 */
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
      !ecosystemEvidenceValid(input.evidence, input.record, input.state)) ||
    (input.state !== undefined && input.evidence === undefined)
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
  // A settled earlier year must not block a new contract year: the marker is
  // per verification year, so it is dropped when a later year verifies. The
  // ledger once key stays as the durable at-most-once guard.
  const carried = clearPriorSettlementMarker(input.record, input.yearIndex);
  const verified = {
    ...carried,
    status: 'verified' as const,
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
  // A successful retry clears a prior retryable failure marker.
  delete (verified as { rejectionReason?: string }).rejectionReason;
  return verified;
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
      rejectionReason: 'invalid_evidence',
    };
  }
  const records = input.records ?? input.state?.ecosystemMarkets?.records;
  if (records !== undefined) {
    const conflict = ecosystemStackingConflict(
      records.filter((candidate) => candidate.id !== input.record.id),
      claimFieldId,
      input.yearIndex,
      input.day,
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
    // A missing soil test can be cured inside the year: leave the record
    // enrolled and unlatch the verification year so a later retry succeeds.
    return {
      ...input.record,
      rejectionReason: 'missing_soil_test',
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
  if (ecosystemRecordExpired(record, state.clock.yearIndex, state.clock.day)) {
    // A contract that has already run out cannot issue another year of credits
    // before the Night sweep marks it expired.
    return {
      record,
      accepted: false,
      reasons: ['contract_expired'],
    };
  }
  if (!ecosystemEvidenceValid(evidence, record, state)) {
    // A malformed or mismatched evidence call is a caller error, not proof the
    // practice failed: do not persist a rejected status or latch the year, so
    // a corrected retry can still verify the paid enrollment.
    return {
      record,
      accepted: false,
      reasons: ['invalid_evidence'],
    };
  }
  const evidenceFieldId = evidence?.fieldId ?? record.fieldId ?? '';
  if (
    ecosystemEvidenceKind(program) === 'remote_sensing' &&
    ecosystemImageryEvidence(state, evidenceFieldId) === undefined
  ) {
    // A remote-sensing program's measurement is a hard prerequisite: without a
    // fresh current-year imagery order the claim cannot be verified.
    return {
      record,
      accepted: false,
      reasons: ['missing_remote_sensing'],
    };
  }
  if (
    program.verification === 'third_party' &&
    !ecosystemThirdPartyEvidence(state, evidenceFieldId)
  ) {
    return {
      record,
      accepted: false,
      reasons: ['missing_third_party_verification'],
    };
  }
  const claim = ecosystemFieldPracticeEligible(state, {
    ...(evidence === undefined ? {} : { fieldId: evidence.fieldId }),
    ...(record.cropId === undefined ? {} : { cropId: record.cropId }),
    acres: record.acres,
    practice: record.practice,
    yearIndex: state.clock.yearIndex,
    loggedActions:
      evidence?.loggedActions ??
      verificationEvidenceForState(state, 'dig_check').loggedActions,
  });
  if (!claim.ok) {
    // A substantive practice failure is the audited outcome: latch the year so
    // the rejected enrollment stays rejected rather than being re-verifyable.
    return {
      record: {
        ...record,
        status: 'rejected',
        creditsIssued: 0,
        lastVerificationYearIndex: state.clock.yearIndex,
        lastVerificationDay: state.clock.day,
      },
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
    state.clock.day,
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
    measurementUncertaintyPct: ecosystemMeasurementUncertaintyPct(
      state,
      program,
      claimFieldId,
    ),
    practiceVerified: true,
    state,
    ...(evidence === undefined ? {} : { evidence }),
  });
  if (verified.rejectionReason !== undefined) {
    const retryable = verified.rejectionReason === 'missing_soil_test';
    return {
      record: retryable
        ? verified
        : { ...verified, status: 'rejected', creditsIssued: 0 },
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
  /** True when a settlement posting exists even without the record marker. */
  readonly settled?: boolean;
}): {
  readonly record: EcosystemMarketRecordState;
  readonly clawback: EcosystemClawback;
} {
  const clawback = ecosystemPermanenceClawback(input);
  // Cancelling always takes the record out of the active book, whatever its
  // status or permanence state: an enrolled record has no credits to claw
  // back, and a verified record that has finished its permanence obligation
  // exits with `reason: 'none'`. Previously the tool returned OK with
  // `cancelled: false` while leaving the verified record active.
  return {
    record: {
      ...input.record,
      status: 'cancelled',
      creditsIssued: 0,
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
  /**
   * True when the credit payment is actually settled. The cancel handler
   * supplies `ecosystemCreditsSettled(record) || hasLedgerOnceKey(...)` so a
   * settlement posting without the record marker still reads as paid.
   */
  readonly settled?: boolean;
}): EcosystemClawback {
  if (input.record.status !== 'verified') {
    return { clawbackCents: 0, status: 'verified', reason: 'none' };
  }
  // Clawbacks recover money that was actually paid: an unsettled credit is
  // still a receivable in NAV and must never be clawed back at 2x.
  const settled = input.settled ?? ecosystemCreditsSettled(input.record);
  const paid = settled
    ? ecosystemCreditPaymentCents(
        input.program,
        input.record.creditsIssued ?? 0,
      )
    : 0;
  if (
    input.record.permanenceYears !== undefined &&
    input.yearsHeld < input.record.permanenceYears
  ) {
    return {
      clawbackCents: paid * ECOSYSTEM_EARLY_EXIT_CLAWBACK_MULTIPLIER,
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
  settled?: boolean,
): number {
  if (record.status !== 'verified') return 0;
  return ecosystemPermanenceClawback({
    record,
    program,
    yearsHeld: ecosystemYearsHeld(record, clock),
    ...(settled === undefined ? {} : { settled }),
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
