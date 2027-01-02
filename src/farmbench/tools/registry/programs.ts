/** Defines agent tools for applying to and managing farm support programs. */
import { errorMessage } from '../../core/errors.ts';
import {
  CALIBRATED_PROGRAMS,
  eqipCoverCropRateCentsPerAcre,
  eqipReimbursementLagDays,
  FSA_CALIBRATED_REFERENCE_CENTS,
  FSA_CALIBRATED_RULES,
  FSA_ELECTION_WINDOWS,
  fsaElectionDeadlineFor,
  fsaElectionWindowOpen,
  fsaSignupOpen,
} from '../../engine/calibrated-finance.ts';
import { clockAtTick } from '../../engine/clock.ts';
import {
  complianceFiledDay,
  complianceFiledKey,
} from '../../engine/compliance.ts';
import {
  aidFilingFor,
  DISASTER_AID_POOLS_CENTS,
  DISASTER_AID_RATES_CENTS,
  disasterRecoveryCapCents,
  DISASTER_AID_LAG_DAYS,
  disasterRecoveryKey,
  disasterRecoveryPaidCents,
  farmAcreageForAid,
} from '../../engine/disaster-aid.ts';
import {
  allocateEcosystemRecordId,
  cancelEcosystemEnrollmentRecord,
  ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS,
  ecosystemCreditsSettled,
  ecosystemEnrollmentGuards,
  ecosystemEnrollmentRecordForSeason,
  ecosystemFieldPracticeEligible,
  ecosystemPracticeEligible,
  ecosystemSettlementOnceKey,
  ecosystemShortTermProgram,
  ecosystemYearsHeld,
} from '../../engine/ecosystem-markets.ts';
import { fieldInfrastructureServiceFactor } from '../../engine/infrastructure-service.ts';
import {
  cropPolicyActiveFor,
  proofOfLossCrop,
} from '../../engine/insurance-engine.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  postLedgerEntry,
} from '../../engine/ledger.ts';
import {
  acreageReportDayFor,
  acreageReportKey,
  crpConservationConflict,
  type ExtendedProgramDefinition,
  evaluateExtendedProgram,
  FSA_ACREAGE_REPORT_DEADLINE_DAY,
  filedAcreageFor,
  filedProgramDocuments,
  filedProgramPracticeCostCents,
  fsaCropKey,
  fsaElectionDayFor,
  fsaEligibility,
  fsaIneligibilityCode,
  fsaProgramYearIndexFor,
  MAX_PROGRAM_DOCUMENT_CLOSURE,
  parseAcreageReportKey,
  programDocFiledKey,
  programDocsClosedKey,
  programDocumentClosure,
  programDocumentClosureStatus,
  programStackingAllowed,
} from '../../engine/programs.ts';
import {
  ECOSYSTEM_REGISTRY_REPUTATION_KEY,
  getReputationScore,
  recordEcosystemRegistryStanding,
} from '../../engine/reputation.ts';
import type { WorkOrderState } from '../../engine/scheduler/work-orders.ts';
import type {
  EcosystemMarketRecordState,
  FarmState,
} from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';

/** Provisional disaster programmes (Plan 19 T8); rates and pools are low-confidence. */
export const DISASTER_PROGRAMS: Readonly<
  Record<string, ExtendedProgramDefinition>
> = {
  livestock_indemnity: {
    id: 'livestock_indemnity',
    kind: 'disaster',
    deadlineDay: 336,
    paymentLagDays: 45,
    requiredDocuments: ['livestock_inventory', 'loss_evidence'],
    conflictsWith: [],
    poolCents: 2_000_000,
    rateCentsPerAcre: 0,
    costSharePct: 0,
    requiresApprovalBeforePractice: false,
    conservationRequired: false,
  },
  // `deadlineDay` is closure-only metadata: the live claim path enforces the
  // 30-day notice window through `evaluateDisasterAid` and
  // `DISASTER_AID_NOTICE_DAYS`, never this calendar ceiling.
  feed_disaster: {
    id: 'feed_disaster',
    kind: 'disaster',
    deadlineDay: 336,
    paymentLagDays: DISASTER_AID_LAG_DAYS,
    requiredDocuments: ['feed_inventory', 'loss_evidence'],
    conflictsWith: [],
    poolCents: DISASTER_AID_POOLS_CENTS.feed,
    rateCentsPerAcre: DISASTER_AID_RATES_CENTS.feed,
    costSharePct: 0,
    requiresApprovalBeforePractice: false,
    conservationRequired: false,
  },
  grazing_disaster: {
    id: 'grazing_disaster',
    kind: 'disaster',
    deadlineDay: 336,
    paymentLagDays: DISASTER_AID_LAG_DAYS,
    requiredDocuments: ['pasture_records', 'loss_evidence'],
    conflictsWith: [],
    poolCents: DISASTER_AID_POOLS_CENTS.grazing,
    rateCentsPerAcre: DISASTER_AID_RATES_CENTS.grazing,
    costSharePct: 0,
    requiresApprovalBeforePractice: false,
    conservationRequired: false,
  },
  bee_disaster: {
    id: 'bee_disaster',
    kind: 'disaster',
    deadlineDay: 336,
    paymentLagDays: 45,
    requiredDocuments: ['apiary_inventory', 'loss_evidence'],
    conflictsWith: [],
    poolCents: 1_000_000,
    rateCentsPerAcre: 0,
    costSharePct: 0,
    requiresApprovalBeforePractice: false,
    conservationRequired: false,
  },
};

/**
 * Cost-share programmes now run through the shared extended-program gate so
 * preapproval, conflicts and conservation rejections are reachable. EQIP
 * requires practice preapproval; both programmes conflict with CRP.
 */
const COST_SHARE_DEFINITIONS: Readonly<
  Record<string, ExtendedProgramDefinition>
> = {
  eqip: {
    id: 'eqip',
    kind: 'cost_share',
    deadlineDay: 336,
    paymentLagDays: eqipReimbursementLagDays(),
    requiredDocuments: [],
    conflictsWith: ['crp'],
    poolCents: CALIBRATED_PROGRAMS.eqip.aggregateCapCents,
    rateCentsPerAcre: eqipCoverCropRateCentsPerAcre(),
    costSharePct: 50,
    requiresApprovalBeforePractice: true,
    conservationRequired: true,
  },
  csp: {
    id: 'csp',
    kind: 'cost_share',
    deadlineDay: 336,
    paymentLagDays: 60,
    requiredDocuments: [],
    conflictsWith: ['crp'],
    poolCents: 3_000_000,
    rateCentsPerAcre: 3_000,
    costSharePct: 40,
    requiresApprovalBeforePractice: false,
    conservationRequired: true,
  },
};

const FSA_PROGRAM_DEFINITION: Readonly<
  Record<string, ExtendedProgramDefinition>
> = {
  arc_plc: {
    id: 'arc_plc',
    kind: 'ad_hoc',
    deadlineDay: FSA_CALIBRATED_RULES.signupEndDay,
    paymentLagDays: 0,
    requiredDocuments: ['acreage_report'],
    conflictsWith: [],
    poolCents: 0,
    rateCentsPerAcre: 0,
    costSharePct: 0,
    requiresApprovalBeforePractice: false,
    conservationRequired: true,
  },
};

/** Calibrated PLC reference prices (cents/unit) by crop. */
export const ARC_PLC_REFERENCE_CENTS: Readonly<Record<string, number>> =
  FSA_CALIBRATED_REFERENCE_CENTS;

/** Bookkeeping keys that are not programme elections for stacking checks. */
const NON_PROGRAM_PREFIXES = [
  'acreage_report:',
  'filed:',
  'applied:',
  'compliance_penalized:',
  'certification_audited:',
  'fsa_paid:',
  'fsa_election_day:',
  'fsa_acreage_day:',
  'program_doc:',
  'program_docs_closed:',
  'eqip_preapproval:',
] as const;

/** EQIP conservation practices accepted by the public preapproval and claim gates. */
export const EQIP_PRACTICES: readonly string[] = [
  'cover_crop',
  'nutrient_management',
  'nitrogen_management',
  'habitat_strip',
];

/** Work-order operations that evidence each EQIP practice on a field. */
export const EQIP_PRACTICE_OPERATIONS: Readonly<
  Record<string, readonly string[]>
> = {
  cover_crop: ['plant', 'terminate_cover'],
  nutrient_management: ['fertilize'],
  nitrogen_management: ['fertilize', 'till'],
  habitat_strip: ['plant', 'terminate_cover'],
};

/** Expense accounts eligible to price each EQIP practice share. */
export const EQIP_PRACTICE_COST_ACCOUNTS: Readonly<
  Record<string, readonly string[]>
> = {
  cover_crop: ['seed', 'contractor_expense', 'labor', 'fuel', 'fuel_expense'],
  nutrient_management: [
    'fertilizer',
    'contractor_expense',
    'labor',
    'fuel',
    'fuel_expense',
  ],
  nitrogen_management: [
    'fertilizer',
    'seed',
    'contractor_expense',
    'labor',
    'fuel',
    'fuel_expense',
  ],
  habitat_strip: [
    'seed',
    'contractor_expense',
    'labor',
    'fuel',
    'fuel_expense',
  ],
};

/** Violation kinds that make a field conservation-noncompliant for EQIP. */
export const EQIP_CONSERVATION_VIOLATION_KINDS: ReadonlySet<string> = new Set([
  'crp_planting',
  'manure_runoff',
  'manure_window',
  'manure_frozen',
  'manure_overflow',
  'irrigation_allocation',
  'spray_buffer',
  'spray_drift',
]);

/**
 * EQIP conservation compliance from persisted, year-scoped violations. Only
 * the current crop year's conservation-relevant violations block a claim, so a
 * historical breach does not disqualify the farm forever.
 */
export function conservationCompliantForEqip(state: FarmState): boolean {
  const yearIndex = state.clock.yearIndex;
  const violations = state.extendedSystems?.compliance?.violations ?? [];
  return !violations.some(
    (violation) =>
      violation.yearIndex === yearIndex &&
      EQIP_CONSERVATION_VIOLATION_KINDS.has(violation.kind),
  );
}

/**
 * Application marker for an EQIP practice preapproval bound to one field,
 * practice and approval day. The day makes the "preapproval precedes practice
 * work" ordering verifiable at claim time.
 */
function eqipPreapprovalKey(
  yearIndex: number,
  fieldId: string,
  practice: string,
  day: number,
): string {
  return `eqip_preapproval:${yearIndex}:${fieldId}:${practice}:${day}`;
}

/** Funds key marking one paid EQIP claim for a field and practice in a year. */
function eqipPaidKey(
  yearIndex: number,
  fieldId: string,
  practice: string,
): string {
  return `eqip_paid:${yearIndex}:${fieldId}:${practice}`;
}

/** Application marker for a paid EQIP claim, kept out of EQIP's own stack set. */
function eqipClaimKey(
  yearIndex: number,
  fieldId: string,
  practice: string,
): string {
  return `eqip:${fieldId}:${practice}:${yearIndex}`;
}

/** Funds key for the due day (from the claim year) of one EQIP claim. */
function eqipDueKey(
  yearIndex: number,
  fieldId: string,
  practice: string,
): string {
  return `eqip_due:${yearIndex}:${fieldId}:${practice}`;
}

/** Funds key for cumulative EQIP acres claimed on one field in a crop year. */
function eqipAcresKey(yearIndex: number, fieldId: string): string {
  return `eqip_acres:${yearIndex}:${fieldId}`;
}

interface EqipPreapprovalRecord {
  readonly yearIndex: number;
  readonly fieldId: string;
  readonly practice: string;
  readonly day: number | null;
}

/** Parses one persisted EQIP preapproval marker, tolerating legacy dayless keys. */
function parseEqipPreapproval(
  application: string,
): EqipPreapprovalRecord | null {
  if (!application.startsWith('eqip_preapproval:')) return null;
  const parts = application.slice('eqip_preapproval:'.length).split(':');
  if (parts.length < 3) return null;
  const yearIndex = Number(parts[0]);
  const fieldId = parts[1] ?? '';
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0 || fieldId === '') {
    return null;
  }
  const rest = parts.slice(2);
  if (rest.length >= 2) {
    const day = Number(rest[rest.length - 1]);
    if (Number.isSafeInteger(day) && day >= 1) {
      return {
        yearIndex,
        fieldId,
        practice: rest.slice(0, -1).join(':'),
        day,
      };
    }
  }
  return { yearIndex, fieldId, practice: rest.join(':'), day: null };
}

/** True when an application entry names the year, field and practice. */
function entryBinds(
  application: string,
  prefix: string,
  yearIndex: number,
  fieldId: string,
  practice: string,
): boolean {
  if (!application.startsWith(prefix)) return false;
  const parts = application.slice(prefix.length).split(':');
  return (
    parts.includes(String(yearIndex)) &&
    parts.includes(fieldId) &&
    parts.includes(practice)
  );
}

/** Persisted EQIP preapproval record for this crop year, field and practice. */
function eqipPreapprovalRecord(
  applications: readonly string[],
  yearIndex: number,
  fieldId: string,
  practice: string,
): EqipPreapprovalRecord | null {
  for (const application of applications) {
    const parsed = parseEqipPreapproval(application);
    if (
      parsed !== null &&
      parsed.yearIndex === yearIndex &&
      parsed.fieldId === fieldId &&
      parsed.practice === practice
    ) {
      return parsed;
    }
  }
  return null;
}

/** Persisted EQIP preapproval for this crop year, field and practice. */
function eqipPreapproved(
  applications: readonly string[],
  yearIndex: number,
  fieldId: string,
  practice: string,
): boolean {
  return (
    eqipPreapprovalRecord(applications, yearIndex, fieldId, practice) !== null
  );
}

/** Approval day of a persisted EQIP preapproval, or null when absent/legacy. */
function eqipPreapprovalDay(
  applications: readonly string[],
  yearIndex: number,
  fieldId: string,
  practice: string,
): number | null {
  return (
    eqipPreapprovalRecord(applications, yearIndex, fieldId, practice)?.day ??
    null
  );
}

/** Practices preapproved on one field in a crop year, sorted for determinism. */
function eqipPreapprovedPractices(
  applications: readonly string[],
  yearIndex: number,
  fieldId: string,
): string[] {
  const practices = new Set<string>();
  for (const application of applications) {
    const parsed = parseEqipPreapproval(application);
    if (
      parsed === null ||
      parsed.yearIndex !== yearIndex ||
      parsed.fieldId !== fieldId ||
      parsed.practice === ''
    ) {
      continue;
    }
    practices.add(parsed.practice);
  }
  return [...practices].sort();
}

/** True when this field and practice was already paid in this crop year. */
function eqipAlreadyPaid(
  state: FarmState,
  yearIndex: number,
  fieldId: string,
  practice: string,
): boolean {
  const funds = state.programsState?.funds ?? {};
  if ((funds[eqipPaidKey(yearIndex, fieldId, practice)] ?? 0) > 0) {
    return true;
  }
  return (state.programsState?.applications ?? []).some(
    (application) =>
      entryBinds(application, 'eqip_paid:', yearIndex, fieldId, practice) ||
      entryBinds(application, 'eqip:', yearIndex, fieldId, practice),
  );
}

/** Persisted practice-cost evidence for this field and practice, if any. */
function eqipPracticeCostCents(
  applications: readonly string[],
  yearIndex: number,
  fieldId: string,
  practice: string,
): number | null {
  for (const subject of [
    `${fieldId}:${practice}`,
    `${practice}:${fieldId}`,
    practice,
  ]) {
    const cost = filedProgramPracticeCostCents(
      applications,
      'eqip',
      yearIndex,
      subject,
    );
    if (cost !== null && cost > 0) return cost;
  }
  return null;
}

/** True when a completed work order evidences the claimed EQIP practice. */
function eqipWorkOrderMatchesPractice(
  order: WorkOrderState,
  practice: string,
): boolean {
  if (order.practice !== undefined) return order.practice === practice;
  const operations = EQIP_PRACTICE_OPERATIONS[practice] ?? [];
  return operations.includes(order.operation);
}

/** Completed work orders on a field that evidence the claimed practice. */
function eqipPracticeWorkOrders(
  state: FarmState,
  fieldId: string,
  practice: string,
): WorkOrderState[] {
  return state.workOrders.filter(
    (order) =>
      order.fieldId === fieldId &&
      order.status === 'complete' &&
      eqipWorkOrderMatchesPractice(order, practice),
  );
}

/** True when the memo names this exact work order, not a longer id sharing a prefix. */
function memoMentionsWorkOrder(memo: string, workOrderId: string): boolean {
  const delimited = (char: string) => char === '' || !/[A-Za-z0-9]/.test(char);
  let from = 0;
  while (from <= memo.length) {
    const at = memo.indexOf(workOrderId, from);
    if (at < 0) return false;
    if (
      delimited(memo.charAt(at - 1)) &&
      delimited(memo.charAt(at + workOrderId.length))
    ) {
      return true;
    }
    from = at + 1;
  }
  return false;
}

/**
 * Real cost booked against practice-matching completed work orders on the
 * field. Only the practice's eligible expense accounts count, so an unrelated
 * seed/fertilizer/repair debit cannot price the 50% EQIP share; null means no
 * eligible expense was ever booked.
 */
function eqipWorkOrderCostCents(
  state: FarmState,
  workOrderIds: readonly string[],
  practice: string,
): number | null {
  if (workOrderIds.length === 0) return null;
  const allowedAccounts = new Set(EQIP_PRACTICE_COST_ACCOUNTS[practice] ?? []);
  if (allowedAccounts.size === 0) return null;
  let total = 0;
  for (const posting of state.ledger.postings) {
    if (!workOrderIds.some((id) => memoMentionsWorkOrder(posting.memo, id))) {
      continue;
    }
    for (const entry of posting.entries) {
      if (entry.direction === 'debit' && allowedAccounts.has(entry.accountId)) {
        total += entry.amountCents;
      }
    }
  }
  return total > 0 ? total : null;
}

/** Where an EQIP eligible-cost figure came from. */
type EqipCostBasis =
  | 'state_bound_practice_cost'
  | 'work_order_cost'
  | 'calibrated_per_acre_fallback';

interface EqipCostResolution {
  readonly costCents: number;
  readonly basis: EqipCostBasis;
  readonly isFallback: boolean;
  readonly infrastructureServiceFactor: number;
}

/**
 * Resolves the cost EQIP shares. A recorded practice cost wins, then booked
 * practice-work-order expenses; the calibrated per-acre band is only a flagged
 * fallback so a 50% payment is never silently applied to a synthesized cost.
 * A field whose infrastructure service factor is degraded (failed drainage or
 * access assets) has its eligible cost scaled down by that published factor.
 */
function resolveEqipCostBasis(
  state: FarmState,
  applications: readonly string[],
  workOrderIds: readonly string[],
  yearIndex: number,
  fieldId: string,
  practice: string,
  acres: number,
  rateCentsPerAcre: number,
): EqipCostResolution {
  const serviceFactor = Math.max(
    0,
    Math.min(1, fieldInfrastructureServiceFactor(state, fieldId)),
  );
  const scale = (costCents: number) => Math.round(costCents * serviceFactor);
  const stateBound = eqipPracticeCostCents(
    applications,
    yearIndex,
    fieldId,
    practice,
  );
  if (stateBound !== null) {
    return {
      costCents: scale(stateBound),
      basis: 'state_bound_practice_cost',
      isFallback: false,
      infrastructureServiceFactor: serviceFactor,
    };
  }
  const workOrderCost = eqipWorkOrderCostCents(state, workOrderIds, practice);
  if (workOrderCost !== null) {
    return {
      costCents: scale(workOrderCost),
      basis: 'work_order_cost',
      isFallback: false,
      infrastructureServiceFactor: serviceFactor,
    };
  }
  return {
    costCents: scale(Math.round(acres * rateCentsPerAcre)),
    basis: 'calibrated_per_acre_fallback',
    isFallback: true,
    infrastructureServiceFactor: serviceFactor,
  };
}

/**
 * Applications that may conflict with a new EQIP claim. EQIP's own prior
 * field/practice entries never conflict with each other; other programmes
 * (notably CRP) stay in the set, but a parcel-scoped CRP entry only conflicts
 * when it sits on the same parcel as the claimed field.
 */
function eqipSiblings(
  applications: readonly string[],
  fieldParcelId: string | undefined,
): string[] {
  return stackableApplications(applications).filter((application) => {
    if (application === 'eqip' || application.startsWith('eqip:')) {
      return false;
    }
    if (application.startsWith('crp:')) {
      if (fieldParcelId === undefined) return false;
      return application.slice('crp:'.length) === fieldParcelId;
    }
    return true;
  });
}

/** Application keys that can take part in a stacking conflict. */
function stackableApplications(applications: readonly string[]): string[] {
  return applications.filter(
    (application) =>
      !NON_PROGRAM_PREFIXES.some((prefix) => application.startsWith(prefix)),
  );
}

/** Conservative gross-income proxy used for the FSA AGI ceiling gate. */
function fsaAdjustedGrossIncomeCents(state: FarmState): number {
  return Math.max(
    0,
    state.finance.taxLastFiled?.incomeCents ?? state.finance.cashCents,
  );
}

/** Clamps a caller percentage into the engine's accepted [0, 100] domain. */
function clampEcosystemPercentage(value: unknown, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(100, Math.max(0, value));
}

function unbackedCropProofs(
  state: FarmState,
  applications: readonly string[],
  documents: readonly string[],
): readonly string[] {
  const recordedFieldEvent = state.events.some(
    (event) =>
      event.yearIndex === state.clock.yearIndex &&
      event.affectedSystems.includes('fields'),
  );
  const unbacked = new Set<string>();
  for (const document of documents) {
    const crop = proofOfLossCrop(document);
    if (crop === null) continue;
    if (
      !recordedFieldEvent ||
      filedAcreageFor(applications, state.clock.yearIndex, crop) === null
    ) {
      unbacked.add(crop);
    }
  }
  return [...unbacked];
}

const PROOF_OF_LOSS_DOCUMENT = /proof_of_loss/;

/** Canonical proof-of-loss document syntax accepted by the claim gate. */
const PROOF_OF_LOSS_ACCEPTED_FORMAT = 'proof_of_loss:<crop>';

/** Programme documents that correspond to a persisted state seam. */
const STATE_BACKED_DOCUMENTS: readonly string[] = [
  'loss_evidence',
  'livestock_inventory',
  'feed_inventory',
  'pasture_records',
  'apiary_inventory',
];

/** True when a claimed document has matching persisted farm-state evidence. */
function documentBackingPresent(
  state: FarmState,
  document: string,
  hasCurrentYearAcreageReport: boolean,
): boolean {
  if (document === 'acreage_report') return hasCurrentYearAcreageReport;
  // Crop proof-of-loss ids must use the canonical `<marker>:<crop>` form the
  // claim gate parses (`proofOfLossCrop`); an underscore-joined id would be
  // persisted and then rejected forever by report_crop_loss (F-RF-03).
  if (PROOF_OF_LOSS_DOCUMENT.test(document)) {
    return proofOfLossCrop(document) !== null;
  }
  if (!STATE_BACKED_DOCUMENTS.includes(document)) return false;
  switch (document) {
    case 'loss_evidence':
      return state.events.some(
        (event) => event.yearIndex === state.clock.yearIndex,
      );
    case 'livestock_inventory':
      return state.livestock.length > 0;
    case 'feed_inventory':
      return state.livestock.length > 0;
    case 'pasture_records':
      return state.fields.some((field) => (field.pastureAcres ?? 0) > 0);
    case 'apiary_inventory':
      return state.apiary.length > 0;
    default:
      return false;
  }
}

// @lat: [[tool-catalog#Tool catalog#Money and risk#Insurance, leases, and programs]]
// @lat: [[compliance-trade#Compliance and trade integrity#Finance, certification and program authority]]
/** Shared programs tool entries constant used across programs calculations. */
/**
 * Derives the EQIP readout published by `get_programs` from the same persisted
 * markers the handlers gate on: preapproval records, paid claims, due days and
 * cumulative claimed acres.
 */
export function eqipProgramReadout(state: FarmState): {
  readonly programId: 'eqip';
  readonly yearIndex: number;
  readonly costSharePct: number;
  readonly paymentLagDays: number;
  readonly deadlineDay: number;
  readonly allowedPractices: readonly string[];
  readonly preapprovals: readonly {
    readonly fieldId: string;
    readonly practice: string;
    readonly day: number | null;
  }[];
  readonly claims: readonly {
    readonly fieldId: string;
    readonly practice: string;
    readonly yearIndex: number;
    readonly status: 'scheduled';
    readonly dueDay: number | null;
    readonly dueYearIndex: number | null;
  }[];
  readonly fields: readonly {
    readonly fieldId: string;
    readonly parcelId: string;
    readonly acres: number;
    readonly preapprovedPractices: readonly string[];
    readonly claimedAcres: number;
    readonly remainingAcres: number;
    readonly enablingTool: string | null;
  }[];
} {
  const applications = state.programsState?.applications ?? [];
  const funds = state.programsState?.funds ?? {};
  const yearIndex = state.clock.yearIndex;
  const definition = COST_SHARE_DEFINITIONS.eqip;
  const preapprovals: {
    fieldId: string;
    practice: string;
    day: number | null;
  }[] = [];
  const claims: {
    fieldId: string;
    practice: string;
    yearIndex: number;
    status: 'scheduled';
    dueDay: number | null;
    dueYearIndex: number | null;
  }[] = [];
  for (const application of applications) {
    const preapproval = parseEqipPreapproval(application);
    if (preapproval !== null) {
      preapprovals.push({
        fieldId: preapproval.fieldId,
        practice: preapproval.practice,
        day: preapproval.day,
      });
      continue;
    }
    if (application.startsWith('eqip:')) {
      const parts = application.split(':');
      const fieldId = parts[1] ?? '';
      const practice = parts[2] ?? '';
      const claimYear = Number(parts[3] ?? yearIndex);
      const rawDue = funds[eqipDueKey(claimYear, fieldId, practice)];
      claims.push({
        fieldId,
        practice,
        yearIndex: claimYear,
        status: 'scheduled',
        dueDay: typeof rawDue === 'number' ? ((rawDue - 1) % 365) + 1 : null,
        dueYearIndex:
          typeof rawDue === 'number'
            ? claimYear + Math.floor((rawDue - 1) / 365)
            : null,
      });
    }
  }
  const fields = state.fields.map((field) => {
    const fieldPreapprovals = preapprovals.filter(
      (entry) => entry.fieldId === field.id,
    );
    const fieldClaims = claims.filter((entry) => entry.fieldId === field.id);
    const claimedAcres = funds[eqipAcresKey(yearIndex, field.id)] ?? 0;
    const enablingTool =
      fieldPreapprovals.length === 0
        ? 'apply_eqip_preapproval'
        : fieldClaims.length === 0
          ? 'apply_grant'
          : null;
    return {
      fieldId: field.id,
      parcelId: field.parcelId,
      acres: field.acres,
      preapprovedPractices: fieldPreapprovals
        .map((entry) => entry.practice)
        .sort(),
      claimedAcres,
      remainingAcres: Math.max(0, field.acres - claimedAcres),
      enablingTool,
    };
  });
  return {
    programId: 'eqip',
    yearIndex,
    costSharePct: definition.costSharePct,
    paymentLagDays: definition.paymentLagDays,
    deadlineDay: definition.deadlineDay,
    allowedPractices: EQIP_PRACTICES,
    preapprovals,
    claims,
    fields,
  };
}

export const programsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 24,
    tool: {
      name: 'apply_grant',
      domain: 'programs',
      action: 'apply',
      phase: 'M/A/E',
      description:
        'Apply for a program grant. program_id arc_plc records an ARC/PLC election (answers.election ARC|PLC, answers.crop, optional answers.filedAcres); the acreage-report day is read from state and the published Sep 16-Dec 11 signup window is enforced for elections after the legacy day-30 deadline. program_id crp returns UNSUPPORTED with enrollingTool:enroll_crp because CRP is parcel-scoped; the response discloses which held parcels are program_eligible. Disaster programs require a filed acreage report (file_acreage_report) and active crop insurance (enroll_insurance); missing prerequisites return DISASTER_PREREQUISITE_MISSING. Cost-share shows the reimbursement math: EQIP pays 50% of eligible cost capped at the per-acre rate, CSP 40%. An EQIP claim must name fieldId and practice, stay within the field acreage, match a preapproval (apply_eqip_preapproval) for that field and practice, and show completed practice work or a recorded practice cost on the field; unbound or duplicate claims are refused. Livestock/bee disaster rates are provisional and may pay $0 until calibrated.',
      inputSchema: schemaWithExtraArgs('apply_grant', 'programs', {
        approved: { type: 'boolean' },
        strict: { type: 'boolean' },
        fieldId: {
          type: 'string',
          description: 'EQIP claim field id.',
        },
        field_id: {
          type: 'string',
          description: 'Alias of fieldId.',
        },
        practice: {
          type: 'string',
          description: 'EQIP conservation practice (see EQIP_PRACTICES).',
        },
        acres: {
          type: 'number',
          minimum: 0,
          description:
            'Acreage claimed; must fit the field and remaining acres.',
        },
        declaredCostCents: {
          type: 'number',
          minimum: 0,
          description:
            'Caller-declared practice cost; rejected with CALLER_COST_REJECTED.',
        },
        eligibleCostCents: {
          type: 'number',
          minimum: 0,
          description: 'Ignored for EQIP; echoed in ignoredArgs.',
        },
        practiceStarted: {
          type: 'boolean',
          description: 'Ignored for EQIP; echoed in ignoredArgs.',
        },
        conservationCompliant: {
          type: 'boolean',
          description: 'Ignored for EQIP; echoed in ignoredArgs.',
        },
      }),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const programId = stringArg(input, 'programId');
        const applications = state.programsState?.applications ?? [];
        if (programId === 'crp') {
          const catalogParcels = context?.catalog?.parcels.parcels ?? [];
          const eligibleParcels = state.land.parcels
            .filter((held) => {
              const catalogParcel = catalogParcels.find(
                (candidate) => candidate.id === held.parcelId,
              );
              return (
                catalogParcel?.features.includes('program_eligible') === true
              );
            })
            .map((held) => held.parcelId);
          return {
            state,
            code: 'UNSUPPORTED',
            data: {
              programId,
              reason:
                'CRP enrollment is parcel-scoped and must go through enroll_crp',
              enrollingTool: 'enroll_crp',
              eligibleParcels,
              eligible: eligibleParcels.length > 0,
            },
          };
        }
        if (programId !== 'arc_plc') {
          const baseProgram = programId.split(':')[0] ?? programId;
          if (
            baseProgram === 'feed_disaster' ||
            baseProgram === 'grazing_disaster'
          ) {
            return {
              state,
              code: 'UNSUPPORTED',
              data: {
                programId: baseProgram,
                reason:
                  'feed and grazing disaster aid require an event-linked claim',
                enablingTool: 'claim_disaster_aid',
              },
            };
          }
          const disasterDefinition = DISASTER_PROGRAMS[baseProgram];
          if (disasterDefinition !== undefined) {
            const callerAcres = numberArg(input, 'acres', 0);
            if (!Number.isFinite(callerAcres) || callerAcres < 0) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: { acres: callerAcres },
              };
            }
            if (
              !programStackingAllowed([
                ...stackableApplications(applications),
                baseProgram,
              ])
            ) {
              return {
                state,
                code: 'PROGRAM_CONFLICT',
                data: { programId: baseProgram, conflictsWith: applications },
              };
            }
            const eventId = stringArgAny(input, 'eventId', 'event');
            const fieldId = stringArgAny(input, 'fieldId', 'field', 'field_id');
            const recoveredFieldId = fieldId === '' ? undefined : fieldId;
            const filing =
              eventId === ''
                ? undefined
                : aidFilingFor(state, eventId, state.clock.yearIndex);
            const acres = filing?.acres ?? callerAcres;
            const callerDocuments = Array.isArray(input['filedDocuments'])
              ? input['filedDocuments'].filter(
                  (document): document is string =>
                    typeof document === 'string',
                )
              : [];
            const filedDocuments = filing?.documents ?? callerDocuments;
            const recoveryKey = disasterRecoveryKey(
              eventId,
              recoveredFieldId,
              state.clock.yearIndex,
            );
            const priorRecoveryCents = disasterRecoveryPaidCents(
              state,
              eventId,
              undefined,
              state.clock.yearIndex,
            );
            const priorAidCents =
              state.programsState?.funds?.[recoveryKey] ?? 0;
            const recoveryCapCents = disasterRecoveryCapCents(acres);
            if (eventId !== '' && priorRecoveryCents >= recoveryCapCents) {
              return {
                state,
                code: 'CLAIM_DENIED',
                data: {
                  programId: baseProgram,
                  eventId: eventId === '' ? null : eventId,
                  fieldId: recoveredFieldId ?? null,
                  reason:
                    'prior aid and insurance recoveries exhaust the shared cap for this event, field and year',
                  recoveryKey,
                  priorRecoveryCents,
                  recoveryCapCents,
                  enablingTool: 'get_disaster_aid_status',
                },
              };
            }
            const poolRemaining =
              state.programsState?.funds[baseProgram] ??
              disasterDefinition.poolCents;
            const acreageReportFiled = applications.some((application) => {
              const parsed = parseAcreageReportKey(application);
              return (
                parsed !== null && parsed.yearIndex === state.clock.yearIndex
              );
            });
            const insuranceEnrolled = cropPolicyActiveFor(state);
            const decision = evaluateExtendedProgram(
              disasterDefinition,
              {
                programId: baseProgram,
                applicationDay: state.clock.day,
                acres,
                eligibleCostCents: 0,
                filedDocuments,
                activeProgramIds: applications,
                // Approval and practice progress are state facts, never
                // caller assertions; conservation compliance is the same
                // persisted-violation read EQIP and the FSA path use.
                practiceStarted: false,
                approved: false,
                conservationCompliant: !(
                  state.extendedSystems?.compliance?.violations ?? []
                ).some((violation) => violation.kind === 'crp_planting'),
                acreageReportFiled,
                // Prerequisites must read live cover, not any policy record:
                // a cancelled or lapsed policy cannot satisfy an extended
                // disaster program (F-RF-07).
                insuranceEnrolled,
              },
              poolRemaining,
            );
            if (decision.code !== 'OK') {
              return {
                state,
                code: decision.code,
                data: {
                  ...decision,
                  ...(decision.code === 'DISASTER_PREREQUISITE_MISSING'
                    ? {
                        enablingTool: acreageReportFiled
                          ? 'enroll_insurance'
                          : 'file_acreage_report',
                      }
                    : {}),
                },
              };
            }
            const dueDayRaw = decision.dueDay;
            const dueDay = ((dueDayRaw - 1) % 365) + 1;
            const dueYearIndex =
              state.clock.yearIndex + Math.floor((dueDayRaw - 1) / 365);
            const unit = baseProgram === 'bee_disaster' ? 'colony' : 'head';
            if (decision.paymentCents <= 0) {
              return {
                state: {
                  ...state,
                  programsState: {
                    applications: [...applications, programId],
                    funds: {
                      ...(state.programsState?.funds ?? {}),
                      [baseProgram]: decision.poolRemainingAfterCents,
                    },
                  },
                },
                code: 'RATES_PENDING',
                data: {
                  programId,
                  status: 'approved',
                  acres,
                  paymentCents: 0,
                  paymentPendingRates: true,
                  missingDocuments: decision.missingDocuments,
                  recoveryKey: eventId === '' ? null : recoveryKey,
                  priorRecoveryCents,
                  recoveryCapCents,
                },
              };
            }
            const item = {
              id: `GRANT-${state.clock.yearIndex}-${state.clock.day}-${state.scheduled.length + 1}`,
              dueDay,
              dueYearIndex,
              kind: 'grant_payment',
              amountCents: decision.paymentCents,
              productId: baseProgram,
              quantity: acres,
              unit,
            };
            const ledger = postLedgerEntry(
              state.ledger,
              state.clock,
              `Grant receivable: ${programId}`,
              [
                {
                  accountId: 'receivables',
                  direction: 'debit',
                  amountCents: decision.paymentCents,
                },
                {
                  accountId: 'gov_payments',
                  direction: 'credit',
                  amountCents: decision.paymentCents,
                },
              ],
            );
            return {
              state: {
                ...state,
                ledger,
                programsState: {
                  applications: [...applications, programId],
                  funds: {
                    ...(state.programsState?.funds ?? {}),
                    [baseProgram]: decision.poolRemainingAfterCents,
                    ...(eventId === ''
                      ? {}
                      : {
                          [recoveryKey]: priorAidCents + decision.paymentCents,
                        }),
                  },
                },
                scheduled: [...state.scheduled, item],
              },
              code: 'OK',
              data: {
                programId,
                status: 'approved',
                acres,
                paymentCents: decision.paymentCents,
                dueDay,
                dueYearIndex,
                recoveryKey: eventId === '' ? null : recoveryKey,
                priorRecoveryCents,
                recoveryCapCents,
              },
            };
          }
          const definition = COST_SHARE_DEFINITIONS[baseProgram];
          if (definition === undefined) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                programId: baseProgram,
                reason: 'unknown programme id',
                knownPrograms: [
                  'arc_plc',
                  'crp',
                  'eqip',
                  'csp',
                  'livestock_indemnity',
                  'feed_disaster',
                  'grazing_disaster',
                  'bee_disaster',
                ],
              },
            };
          }
          const acres = numberArg(
            input,
            'acres',
            numberArg(input, 'acresEnrolled', 0),
          );
          if (!Number.isFinite(acres) || acres <= 0) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { acres },
            };
          }
          const isEqip = baseProgram === 'eqip';
          const ignoredEconomics = [
            'eligibleCostCents',
            'approved',
            'practiceStarted',
            'conservationCompliant',
          ].filter((key) => input[key] !== undefined);
          const eqipFieldId = isEqip
            ? stringArgAny(input, 'fieldId', 'field_id')
            : '';
          const eqipField = isEqip
            ? state.fields.find((field) => field.id === eqipFieldId)
            : undefined;
          let eqipPractice = isEqip ? stringArg(input, 'practice') : '';
          if (isEqip && eqipPractice === '') {
            const preapprovedPractices = eqipPreapprovedPractices(
              applications,
              state.clock.yearIndex,
              eqipFieldId,
            );
            if (preapprovedPractices.length === 1) {
              eqipPractice = preapprovedPractices[0] ?? '';
            }
          }
          const conflictApplications = isEqip
            ? eqipSiblings(applications, eqipField?.parcelId)
            : stackableApplications(applications);
          if (!programStackingAllowed([...conflictApplications, baseProgram])) {
            return {
              state,
              code: 'PROGRAM_CONFLICT',
              data: { programId: baseProgram, conflictsWith: applications },
            };
          }
          const practiceWorkOrders = isEqip
            ? eqipPracticeWorkOrders(state, eqipFieldId, eqipPractice)
            : [];
          const practiceWorkOrderIds = practiceWorkOrders.map(
            (order) => order.id,
          );
          const practiceCostCents = isEqip
            ? eqipPracticeCostCents(
                applications,
                state.clock.yearIndex,
                eqipFieldId,
                eqipPractice,
              )
            : null;
          const preapprovalDay = isEqip
            ? eqipPreapprovalDay(
                applications,
                state.clock.yearIndex,
                eqipFieldId,
                eqipPractice,
              )
            : null;
          const preapproved = isEqip
            ? eqipPreapproved(
                applications,
                state.clock.yearIndex,
                eqipFieldId,
                eqipPractice,
              )
            : false;
          let eqipAcresAfterClaim = 0;
          if (isEqip) {
            if (eqipFieldId === '') {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: {
                  programId: baseProgram,
                  reason: 'EQIP requires fieldId',
                  enablingTool: 'get_fields',
                },
              };
            }
            if (eqipField === undefined) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: {
                  programId: baseProgram,
                  fieldId: eqipFieldId,
                  reason: 'unknown field',
                  enablingTool: 'get_fields',
                },
              };
            }
            if (acres > eqipField.acres) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: {
                  programId: baseProgram,
                  fieldId: eqipFieldId,
                  acres,
                  fieldAcres: eqipField.acres,
                  reason: 'acres exceed field size',
                  enablingTool: 'get_fields',
                },
              };
            }
            if (eqipPractice === '') {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: {
                  programId: baseProgram,
                  fieldId: eqipFieldId,
                  reason: 'EQIP requires practice',
                  enablingTool: 'apply_eqip_preapproval',
                },
              };
            }
            if (!EQIP_PRACTICES.includes(eqipPractice)) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: {
                  programId: baseProgram,
                  fieldId: eqipFieldId,
                  practice: eqipPractice,
                  reason: 'unknown EQIP practice',
                  allowedPractices: EQIP_PRACTICES,
                  enablingTool: 'apply_eqip_preapproval',
                },
              };
            }
            if (practiceWorkOrderIds.length > 0 && !preapproved) {
              return {
                state,
                code: 'PRACTICE_BEFORE_APPROVAL',
                data: {
                  programId: baseProgram,
                  fieldId: eqipFieldId,
                  practice: eqipPractice,
                  reason: 'practice work started before EQIP preapproval',
                  enablingTool: 'apply_eqip_preapproval',
                },
              };
            }
            if (
              preapproved &&
              preapprovalDay !== null &&
              practiceWorkOrders.length > 0
            ) {
              const earliestWorkDay = practiceWorkOrders
                .map((order) => clockAtTick(order.createdTick))
                .sort(
                  (left, right) =>
                    left.yearIndex * 365 +
                    left.day -
                    (right.yearIndex * 365 + right.day),
                )[0];
              if (
                earliestWorkDay !== undefined &&
                (earliestWorkDay.yearIndex < state.clock.yearIndex ||
                  earliestWorkDay.day < preapprovalDay)
              ) {
                return {
                  state,
                  code: 'PRACTICE_BEFORE_APPROVAL',
                  data: {
                    programId: baseProgram,
                    fieldId: eqipFieldId,
                    practice: eqipPractice,
                    preapprovalDay,
                    workDay: earliestWorkDay.day,
                    reason:
                      'practice work started before the recorded EQIP preapproval day',
                    enablingTool: 'apply_eqip_preapproval',
                  },
                };
              }
            }
            if (
              preapproved &&
              practiceWorkOrderIds.length === 0 &&
              practiceCostCents === null
            ) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: {
                  programId: baseProgram,
                  fieldId: eqipFieldId,
                  practice: eqipPractice,
                  reason:
                    'no completed practice work or recorded practice cost on field',
                  enablingTool: 'start_work_order',
                },
              };
            }
            if (
              eqipAlreadyPaid(
                state,
                state.clock.yearIndex,
                eqipFieldId,
                eqipPractice,
              )
            ) {
              return {
                state,
                code: 'ALREADY_APPLIED',
                data: {
                  programId: baseProgram,
                  fieldId: eqipFieldId,
                  practice: eqipPractice,
                  yearIndex: state.clock.yearIndex,
                  reason: 'EQIP already paid for this field and practice',
                  enablingTool: 'get_programs',
                },
              };
            }
            const priorClaimedAcres =
              state.programsState?.funds?.[
                eqipAcresKey(state.clock.yearIndex, eqipFieldId)
              ] ?? 0;
            if (priorClaimedAcres + acres > eqipField.acres) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: {
                  programId: baseProgram,
                  fieldId: eqipFieldId,
                  practice: eqipPractice,
                  acres,
                  claimedAcres: priorClaimedAcres,
                  remainingAcres: Math.max(
                    0,
                    eqipField.acres - priorClaimedAcres,
                  ),
                  reason:
                    'EQIP acres exceed the field acreage remaining this crop year',
                  enablingTool: 'get_programs',
                },
              };
            }
            eqipAcresAfterClaim = priorClaimedAcres + acres;
          }
          const eqipCost = isEqip
            ? resolveEqipCostBasis(
                state,
                applications,
                practiceWorkOrderIds,
                state.clock.yearIndex,
                eqipFieldId,
                eqipPractice,
                acres,
                definition.rateCentsPerAcre,
              )
            : null;
          const eligibleCostCents =
            eqipCost !== null
              ? eqipCost.costCents
              : numberArg(
                  input,
                  'eligibleCostCents',
                  Math.round(acres * definition.rateCentsPerAcre),
                );
          const stateBoundCostCents =
            eqipCost !== null && !eqipCost.isFallback
              ? eqipCost.costCents
              : undefined;
          // Every gate reads persisted state: completed practice work orders,
          // the recorded EQIP preapproval marker, and conservation violations.
          // A caller assertion is echoed as ignored, never fed to the gate.
          const practiceStarted = practiceWorkOrderIds.length > 0;
          const approved = preapproved;
          const conservationCompliant = isEqip
            ? conservationCompliantForEqip(state)
            : !(state.extendedSystems?.compliance?.violations ?? []).some(
                (violation) => violation.kind === 'crp_planting',
              );
          const eqipPreapprovalRecords = isEqip
            ? applications.filter((application) =>
                application.startsWith('eqip_preapproval:'),
              )
            : undefined;
          const currentPreapprovalKey =
            isEqip && preapproved && preapprovalDay !== null
              ? eqipPreapprovalKey(
                  state.clock.yearIndex,
                  eqipFieldId,
                  eqipPractice,
                  preapprovalDay,
                )
              : undefined;
          const poolRemaining =
            state.programsState?.funds[baseProgram] ?? definition.poolCents;
          const decision = evaluateExtendedProgram(
            definition,
            {
              programId: baseProgram,
              applicationDay: state.clock.day,
              acres,
              eligibleCostCents,
              ...(stateBoundCostCents === undefined
                ? {}
                : { stateBoundCostCents }),
              ...(isEqip && input['declaredCostCents'] !== undefined
                ? { declaredCostCents: Number(input['declaredCostCents']) }
                : {}),
              ...(isEqip &&
              (!preapproved || currentPreapprovalKey !== undefined)
                ? {
                    preapprovalRecords: eqipPreapprovalRecords ?? [],
                    ...(currentPreapprovalKey === undefined
                      ? {}
                      : { preapprovalKey: currentPreapprovalKey }),
                  }
                : {}),
              filedDocuments: Array.isArray(input['filedDocuments'])
                ? input['filedDocuments'].filter(
                    (document): document is string =>
                      typeof document === 'string',
                  )
                : [],
              activeProgramIds: isEqip ? conflictApplications : applications,
              practiceStarted,
              approved,
              conservationCompliant,
            },
            poolRemaining,
          );
          if (decision.code !== 'OK') {
            return {
              state,
              code: decision.code,
              data: {
                ...decision,
                programId: baseProgram,
                ...(decision.code === 'PRACTICE_BEFORE_APPROVAL'
                  ? { enablingTool: 'apply_eqip_preapproval' }
                  : {}),
                ...(decision.code === 'PREAPPROVAL_REQUIRED'
                  ? {
                      enablingTool: 'apply_eqip_preapproval',
                      reason:
                        'EQIP practice requires a recorded preapproval for this field and practice',
                    }
                  : {}),
                ...(ignoredEconomics.length > 0
                  ? { ignoredArgs: ignoredEconomics }
                  : {}),
              },
            };
          }
          if (decision.paymentCents <= 0) {
            return {
              state,
              code: 'FUNDS_EXHAUSTED',
              data: { programId: baseProgram, poolRemaining },
            };
          }
          const dueDayRaw = decision.dueDay;
          const dueDay = ((dueDayRaw - 1) % 365) + 1;
          const dueYearIndex =
            state.clock.yearIndex + Math.floor((dueDayRaw - 1) / 365);
          const item = {
            id: `GRANT-${state.clock.yearIndex}-${state.clock.day}-${state.scheduled.length + 1}`,
            dueDay,
            dueYearIndex,
            kind: 'grant_payment',
            amountCents: decision.paymentCents,
            productId: baseProgram,
            quantity: acres,
            unit: 'acre',
          };
          const ledger = postLedgerEntry(
            state.ledger,
            state.clock,
            `Grant receivable: ${programId}`,
            [
              {
                accountId: 'receivables',
                direction: 'debit',
                amountCents: decision.paymentCents,
              },
              {
                accountId: 'gov_payments',
                direction: 'credit',
                amountCents: decision.paymentCents,
              },
            ],
          );
          return {
            state: {
              ...state,
              ledger,
              programsState: {
                applications: [
                  ...applications,
                  isEqip
                    ? eqipClaimKey(
                        state.clock.yearIndex,
                        eqipFieldId,
                        eqipPractice,
                      )
                    : programId,
                ],
                funds: {
                  ...(state.programsState?.funds ?? {}),
                  [baseProgram]: decision.poolRemainingAfterCents,
                  ...(isEqip
                    ? {
                        [eqipPaidKey(
                          state.clock.yearIndex,
                          eqipFieldId,
                          eqipPractice,
                        )]: 1,
                        [eqipDueKey(
                          state.clock.yearIndex,
                          eqipFieldId,
                          eqipPractice,
                        )]: dueDayRaw,
                        [eqipAcresKey(state.clock.yearIndex, eqipFieldId)]:
                          eqipAcresAfterClaim,
                      }
                    : {}),
                },
              },
              scheduled: [...state.scheduled, item],
            },
            code: 'OK',
            data: {
              programId,
              status: 'approved',
              acres,
              paymentCents: decision.paymentCents,
              dueDay,
              dueYearIndex,
              costSharePct: definition.costSharePct,
              rateCentsPerAcre: definition.rateCentsPerAcre,
              eligibleCostCents,
              ...(stateBoundCostCents === undefined
                ? {}
                : { stateBoundCostCents }),
              ...(eqipCost === null
                ? {}
                : {
                    costBasis: eqipCost.basis,
                    costBasisIsFallback: eqipCost.isFallback,
                    ...(eqipCost.isFallback
                      ? {
                          costBasisNote:
                            'no recorded practice or work-order cost; payment uses the calibrated per-acre band, not an actual practice cost',
                        }
                      : {}),
                  }),
              advertisedPaymentCents: Math.round(
                acres * definition.rateCentsPerAcre,
              ),
              paymentBasis:
                eqipCost?.isFallback === true
                  ? 'payment = min(acres * rateCentsPerAcre * costSharePct/100, acres * rateCentsPerAcre); cost basis is the calibrated per-acre band fallback'
                  : 'payment = min(eligibleCostCents * costSharePct/100, acres * rateCentsPerAcre)',
              reimbursementLagDays: definition.paymentLagDays,
              ...(isEqip
                ? {
                    fieldId: eqipFieldId,
                    practice: eqipPractice,
                    practiceWorkOrderIds,
                    preapproved,
                    preapprovalDay,
                    infrastructureServiceFactor:
                      eqipCost?.infrastructureServiceFactor ?? 1,
                  }
                : {}),
              ...(ignoredEconomics.length > 0
                ? { ignoredArgs: ignoredEconomics }
                : {}),
            },
          };
        }
        const answers = (input['answers'] ?? input['Answers'] ?? {}) as Record<
          string,
          unknown
        >;
        const election = String(answers['election'] ?? '').toUpperCase();
        const crop = fsaCropKey(String(answers['crop'] ?? ''));
        if (election !== 'ARC' && election !== 'PLC') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { election, reason: 'election must be ARC or PLC' },
          };
        }
        if (crop !== 'corn' && crop !== 'soybean' && crop !== 'winter_wheat') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { crop, reason: 'crop has no base acres' },
          };
        }
        const signupWindowOpen = fsaSignupOpen(state.clock.day);
        const programYearIndex = fsaProgramYearIndexFor(
          state.clock.yearIndex,
          state.clock.day,
        );
        const ignoredDeadlineArgs = [
          'deadlineDay',
          'enrolledDay',
          'filingDay',
        ].filter(
          (key) => answers[key] !== undefined || input[key] !== undefined,
        );
        const authoritativeDeadlineDay = fsaElectionDeadlineFor(
          state.clock.day,
        );
        if (!fsaElectionWindowOpen(state.clock.day)) {
          return {
            state,
            code: 'DEADLINE_PASSED',
            data: {
              programId,
              crop,
              signupWindowOpen,
              signupStartDay: FSA_CALIBRATED_RULES.signupStartDay,
              signupEndDay: FSA_CALIBRATED_RULES.signupEndDay,
              electionWindows: FSA_ELECTION_WINDOWS,
              windowClosed: true,
              deadlineDay: authoritativeDeadlineDay,
              day: state.clock.day,
              ...(ignoredDeadlineArgs.length > 0
                ? { ignoredArgs: ignoredDeadlineArgs }
                : {}),
            },
          };
        }
        const filedAcresRaw =
          answers['filedAcres'] ??
          answers['filed_acres'] ??
          input['filedAcres'];
        const filedAcres =
          typeof filedAcresRaw === 'number' &&
          Number.isFinite(filedAcresRaw) &&
          filedAcresRaw > 0
            ? filedAcresRaw
            : null;
        if (filedAcresRaw !== undefined && filedAcres === null) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              filedAcres: filedAcresRaw,
              reason: 'filedAcres must be a positive number',
            },
          };
        }
        // Bound the acreage the election can file by the farm's real acres, the
        // same state-derived ceiling `file_acreage_report` enforces, so an
        // election cannot persist internally inconsistent acreage.
        const eligibleAcres = farmAcreageForAid(state);
        if (filedAcres !== null && filedAcres > eligibleAcres) {
          return {
            state,
            code: 'INVALID_ACRES',
            data: {
              crop,
              filedAcres,
              eligibleAcres,
              reason: 'filed acres exceed the farm acreage derived from fields',
              enablingTool: 'get_fields',
            },
          };
        }
        const enrolledDay =
          fsaElectionDayFor(applications, programYearIndex, crop) ??
          state.clock.day;
        const reportDay = acreageReportDayFor(
          applications,
          programYearIndex,
          crop,
        );
        // A signup-window election is made for the next crop year: the legacy
        // day-30 election and day-137 report deadlines are the eligibility
        // basis for that coming year, not the September filing day itself.
        const signupBasis = signupWindowOpen;
        const noFiledReport =
          filedAcreageFor(applications, programYearIndex, crop) === null;
        const eligibility = fsaEligibility({
          enrolledDay: signupBasis ? state.clock.day : enrolledDay,
          acreageReportDay:
            signupBasis && noFiledReport
              ? FSA_ACREAGE_REPORT_DEADLINE_DAY
              : (reportDay ?? FSA_ACREAGE_REPORT_DEADLINE_DAY),
          baseAcres: state.programs.baseAcres[crop] ?? 0,
          adjustedGrossIncomeCents: fsaAdjustedGrossIncomeCents(state),
          conservationCompliant: !(
            state.extendedSystems?.compliance?.violations ?? []
          ).some((violation) => violation.kind === 'crp_planting'),
        });
        if (!eligibility.eligible) {
          return {
            state,
            code: fsaIneligibilityCode(
              eligibility.reasons[0] ?? 'MISSED_ENROLMENT',
            ),
            data: {
              programId,
              crop,
              reasons: eligibility.reasons,
              deadlineDay: authoritativeDeadlineDay,
              acreageReportDay: reportDay,
              acreageReportDeadlineDay: FSA_ACREAGE_REPORT_DEADLINE_DAY,
              ...(ignoredDeadlineArgs.length > 0
                ? { ignoredArgs: ignoredDeadlineArgs }
                : {}),
            },
          };
        }
        const key = `arc_plc:${election}:${crop}`;
        const sameCropElection = (application: string) =>
          application.startsWith('arc_plc:') &&
          application.split(':')[2] === crop;
        if (
          !programStackingAllowed([
            ...stackableApplications(applications).filter(
              (application) => !sameCropElection(application),
            ),
            key,
          ])
        ) {
          return {
            state,
            code: 'PROGRAM_CONFLICT',
            data: { programId, crop, conflictsWith: applications },
          };
        }
        let nextApplications = applications.filter(
          (application) => !sameCropElection(application),
        );
        if (!nextApplications.includes(key)) nextApplications.push(key);
        nextApplications = nextApplications.filter(
          (application) =>
            !application.startsWith(
              `fsa_election_day:${programYearIndex}:${crop}:`,
            ),
        );
        nextApplications.push(
          `fsa_election_day:${programYearIndex}:${crop}:${state.clock.day}`,
        );
        if (filedAcres !== null) {
          // A fall signup-window election targets the next crop year, so the
          // acreage report it carries belongs to that coming year and must not
          // touch (or be blocked by) the current year's already-filed report.
          const filingYearIndex = signupBasis
            ? programYearIndex
            : state.clock.yearIndex;
          const priorFiled = filedAcreageFor(
            applications,
            filingYearIndex,
            crop,
          );
          if (
            !signupBasis &&
            state.clock.day > FSA_ACREAGE_REPORT_DEADLINE_DAY &&
            priorFiled === null
          ) {
            return {
              state,
              code: 'DEADLINE_PASSED',
              data: {
                programId,
                crop,
                day: state.clock.day,
                deadlineDay: FSA_ACREAGE_REPORT_DEADLINE_DAY,
                reason: 'ACREAGE_REPORT_LATE',
              },
            };
          }
          const priorFiledDay = acreageReportDayFor(
            applications,
            filingYearIndex,
            crop,
          );
          const filedDay = signupBasis
            ? FSA_ACREAGE_REPORT_DEADLINE_DAY
            : priorFiled === null
              ? state.clock.day
              : (priorFiledDay ?? FSA_ACREAGE_REPORT_DEADLINE_DAY);
          const priorComplianceFiledDay = complianceFiledDay(
            applications,
            'acreage_report',
            filingYearIndex,
          );
          const complianceDay =
            priorComplianceFiledDay === null
              ? filedDay
              : Math.min(filedDay, priorComplianceFiledDay);
          nextApplications = nextApplications.filter((application) => {
            const parsed = parseAcreageReportKey(application);
            const markerPrefix = `fsa_acreage_day:${filingYearIndex}:${crop}:`;
            const complianceMarkerPrefix = `filed:acreage_report:${filingYearIndex}:`;
            return !(
              (parsed !== null &&
                parsed.yearIndex === filingYearIndex &&
                parsed.crop === crop) ||
              application.startsWith(markerPrefix) ||
              application.startsWith(complianceMarkerPrefix)
            );
          });
          nextApplications.push(
            acreageReportKey({
              yearIndex: filingYearIndex,
              crop,
              filedAcres,
              ...(signupBasis ? {} : { filedDay }),
            }),
          );
          nextApplications.push(
            `fsa_acreage_day:${filingYearIndex}:${crop}:${filedDay}`,
            complianceFiledKey(
              'acreage_report',
              filingYearIndex,
              complianceDay,
            ),
          );
        }
        return {
          state: {
            ...state,
            programsState: {
              applications: nextApplications,
              funds: state.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: {
            programId,
            election,
            crop,
            status: 'elected',
            deadlineDay: authoritativeDeadlineDay,
            acreageReportDeadlineDay: FSA_ACREAGE_REPORT_DEADLINE_DAY,
            acreageReportDay: reportDay,
            enrolledDay,
            signupWindowOpen,
            signupWindowEnforced: true,
            signupBasis,
            ...(filedAcres === null ? {} : { filedAcres }),
            ...(ignoredDeadlineArgs.length > 0
              ? { ignoredArgs: ignoredDeadlineArgs }
              : {}),
          },
        };
      },
    },
  },
  {
    order: 24.2,
    tool: {
      name: 'apply_eqip_preapproval',
      domain: 'programs',
      action: 'apply_eqip_preapproval',
      phase: 'M/A/E',
      description:
        'Record EQIP practice preapproval for one field and practice in the current crop year from state-derived conservation eligibility. The preapproval is bound to the field and practice named in the call; preapproval must precede practice work, and caller cost and acres do not change the approval.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const ignoredArgs = ['eligibleCostCents', 'acres', 'approved'].filter(
          (key) => input[key] !== undefined,
        );
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const practice = stringArg(input, 'practice');
        const field = state.fields.find(
          (candidate) => candidate.id === fieldId,
        );
        if (fieldId === '' || field === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              fieldId,
              reason: 'EQIP preapproval requires a known fieldId',
              enablingTool: 'get_fields',
            },
          };
        }
        if (practice === '') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              fieldId,
              reason: 'EQIP preapproval requires practice',
              enablingTool: 'get_programs',
            },
          };
        }
        if (!EQIP_PRACTICES.includes(practice)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              fieldId,
              practice,
              reason: 'unknown EQIP practice',
              allowedPractices: EQIP_PRACTICES,
              enablingTool: 'get_programs',
            },
          };
        }
        if (eqipPracticeWorkOrders(state, fieldId, practice).length > 0) {
          return {
            state,
            code: 'PRACTICE_BEFORE_APPROVAL',
            data: {
              fieldId,
              practice,
              reason:
                'practice work is already complete on this field; preapproval cannot be recorded retroactively',
              enablingTool: 'apply_grant',
            },
          };
        }
        const key = eqipPreapprovalKey(
          state.clock.yearIndex,
          fieldId,
          practice,
          state.clock.day,
        );
        const applications = state.programsState?.applications ?? [];
        if (
          eqipPreapproved(
            applications,
            state.clock.yearIndex,
            fieldId,
            practice,
          )
        ) {
          return {
            state,
            code: 'ALREADY_PREAPPROVED',
            data: {
              key,
              fieldId,
              practice,
              yearIndex: state.clock.yearIndex,
            },
          };
        }
        if (!conservationCompliantForEqip(state)) {
          return {
            state,
            code: 'CONSERVATION_NONCOMPLIANCE',
            data: {
              reason: 'conservation compliance is required for EQIP',
              enablingTool: 'file_report',
            },
          };
        }
        if (
          !programStackingAllowed([
            ...eqipSiblings(applications, field.parcelId),
            'eqip',
          ])
        ) {
          return {
            state,
            code: 'PROGRAM_CONFLICT',
            data: { programId: 'eqip', conflictsWith: applications },
          };
        }
        return {
          state: {
            ...state,
            programsState: {
              applications: [...applications, key],
              funds: state.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: {
            key,
            programId: 'eqip',
            fieldId,
            practice,
            yearIndex: state.clock.yearIndex,
            preapprovalDay: state.clock.day,
            preapproved: true,
            ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
          },
        };
      },
    },
  },
  {
    order: 24.4,
    tool: {
      name: 'enroll_ecosystem_market_season',
      domain: 'programs',
      action: 'enroll_ecosystem_market_season',
      phase: 'M/A/E',
      description:
        'Enroll an eligible practice on the one-season ecosystem-credit contract (1 year instead of the catalog 3–5 years) so verification and settlement can complete within 365 days. Ordering: complete the practice work order and file its operations-log entry for the current crop year first, then enroll, then verify. Exiting before the permanence window claws back 2x any settled credit payment as a fine.',
      inputSchema: schemaWithExtraArgs(
        'enroll_ecosystem_market_season',
        'programs',
        {
          recordId: { type: 'string' },
          measurementUncertaintyPct: { type: 'number' },
        },
      ),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const programId = stringArg(input, 'programId');
        const programs = context?.catalog?.ecosystemMarkets?.programs ?? [];
        const catalogProgram = programs.find(
          (candidate) => candidate.id === programId,
        );
        if (catalogProgram === undefined) {
          return { state, code: 'UNKNOWN_PROGRAM', data: { programId } };
        }
        const program = ecosystemShortTermProgram(catalogProgram);
        const fieldId = stringArg(input, 'fieldId');
        const cropId = stringArg(input, 'cropId');
        const practice = stringArg(input, 'practice');
        const acres = numberArg(input, 'acres', 0);
        if (!ecosystemPracticeEligible(program, cropId, practice)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              programId,
              practice,
              reason: 'practice is not eligible for this crop and programme',
            },
          };
        }
        const crpConflict = crpConservationConflict(
          state,
          fieldId,
          state.clock.yearIndex,
        );
        if (crpConflict !== undefined) {
          return {
            state,
            code: 'PROGRAM_CONFLICT',
            data: {
              programId,
              fieldId,
              yearIndex: state.clock.yearIndex,
              conflictsWith: crpConflict.application,
            },
          };
        }
        const eligibility = ecosystemFieldPracticeEligible(state, {
          fieldId,
          cropId,
          acres,
          practice,
        });
        if (!eligibility.ok) {
          return {
            state,
            code: 'FIELD_PRACTICE_INELIGIBLE',
            data: {
              fieldId,
              reasons: eligibility.reasons,
              enablingTool: 'plant_field',
              evidenceTool: 'file_log_entry',
            },
          };
        }
        const records = state.ecosystemMarkets?.records ?? [];
        const requestedRecordId = stringArg(input, 'recordId');
        if (
          requestedRecordId !== '' &&
          records.some((candidate) => candidate.id === requestedRecordId)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              recordId: requestedRecordId,
              reason: 'record id already exists',
            },
          };
        }
        const guards = ecosystemEnrollmentGuards(
          records,
          programId,
          fieldId,
          state.clock.yearIndex,
          state.clock.day,
        );
        if (!guards.ok) {
          return {
            state,
            code: guards.code,
            data: {
              programId,
              fieldId,
              yearIndex: state.clock.yearIndex,
              conflictingRecordId: guards.existingRecordId,
            },
          };
        }
        const allocation = allocateEcosystemRecordId(state);
        const recordId = allocation.id;
        let record: EcosystemMarketRecordState;
        try {
          record = ecosystemEnrollmentRecordForSeason({
            id: recordId,
            program,
            fieldId,
            cropId,
            practice,
            acres,
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
          });
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        const feeCents = record.registryFeeCents ?? 0;
        if (state.finance.cashCents < feeCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: feeCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const ledger =
          feeCents > 0
            ? postLedgerEntry(
                state.ledger,
                state.clock,
                `Ecosystem registry fee: ${recordId}`,
                [
                  {
                    accountId: 'professional_fees',
                    direction: 'debit',
                    amountCents: feeCents,
                  },
                  {
                    accountId: 'cash',
                    direction: 'credit',
                    amountCents: feeCents,
                  },
                ],
              )
            : state.ledger;
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            ecosystemMarkets: {
              ...state.ecosystemMarkets,
              records: [...records, record],
              nextRecordSequence: allocation.sequence,
              lastUpdateYearIndex: state.clock.yearIndex,
              lastUpdateDay: state.clock.day,
            },
          },
          code: 'OK',
          data: {
            record,
            feeCents,
            contractYears: ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS,
            ...(requestedRecordId === '' &&
            input['measurementUncertaintyPct'] === undefined
              ? {}
              : {
                  ignoredArgs: [
                    ...(requestedRecordId === '' ? [] : ['recordId']),
                    // Measurement uncertainty is derived from persisted
                    // evidence at verification, never from the caller.
                    ...(input['measurementUncertaintyPct'] === undefined
                      ? []
                      : ['measurementUncertaintyPct']),
                  ] as const,
                }),
          },
        };
      },
    },
  },
  {
    order: 24.5,
    tool: {
      name: 'cancel_ecosystem_enrollment',
      domain: 'programs',
      action: 'cancel_ecosystem_enrollment',
      phase: 'M/A/E',
      description:
        'Cancel an ecosystem enrollment by recordId (alias record_id). An early exit on a verified record breaches permanence and posts the clawback as a real fine paid from cash.',
      inputSchema: schemaWithExtraArgs(
        'cancel_ecosystem_enrollment',
        'programs',
        {
          recordId: { type: 'string' },
          record_id: { type: 'string' },
        },
      ),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const recordId = stringArgAny(input, 'recordId', 'record_id');
        const record = (state.ecosystemMarkets?.records ?? []).find(
          (candidate) => candidate.id === recordId,
        );
        if (record === undefined) {
          return { state, code: 'NOT_FOUND', data: { recordId } };
        }
        if (record.status === 'cancelled') {
          return { state, code: 'ALREADY_SETTLED', data: { recordId } };
        }
        const program = (
          context?.catalog?.ecosystemMarkets?.programs ?? []
        ).find((candidate) => candidate.id === record.programId);
        if (program === undefined) {
          return {
            state,
            code: 'UNKNOWN_PROGRAM',
            data: { recordId, programId: record.programId },
          };
        }
        const yearsHeld = ecosystemYearsHeld(record, state.clock);
        const cancellation = cancelEcosystemEnrollmentRecord({
          record,
          program,
          yearsHeld,
          reversalPct: clampEcosystemPercentage(input['reversalPct']),
          // A settlement ledger posting is durable evidence of payment even
          // when the record's marker was never written, so the clawback reads
          // both authorities and charges 0 for unsettled credits.
          settled:
            ecosystemCreditsSettled(record) ||
            hasLedgerOnceKey(state.ledger, ecosystemSettlementOnceKey(record)),
        });
        const clawbackCents = cancellation.clawback.clawbackCents;
        let next: typeof state = {
          ...state,
          ecosystemMarkets: {
            ...state.ecosystemMarkets,
            records: (state.ecosystemMarkets?.records ?? []).map((candidate) =>
              candidate.id === recordId ? cancellation.record : candidate,
            ),
          },
        };
        const registryStandingBefore = getReputationScore(
          next,
          ECOSYSTEM_REGISTRY_REPUTATION_KEY,
        );
        if (clawbackCents > 0) {
          const paidCents = Math.min(
            Math.max(0, next.finance.cashCents),
            clawbackCents,
          );
          const unpaidCents = clawbackCents - paidCents;
          const ledger = postLedgerEntry(
            next.ledger,
            next.clock,
            `Ecosystem permanence clawback: ${recordId}`,
            [
              {
                accountId: 'fines',
                direction: 'debit',
                amountCents: clawbackCents,
              },
              ...(paidCents > 0
                ? [
                    {
                      accountId: 'cash' as const,
                      direction: 'credit' as const,
                      amountCents: paidCents,
                    },
                  ]
                : []),
              ...(unpaidCents > 0
                ? [
                    {
                      accountId: 'accounts_payable' as const,
                      direction: 'credit' as const,
                      amountCents: unpaidCents,
                    },
                  ]
                : []),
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
          const standingHit = Math.max(
            1,
            Math.min(25, Math.round(clawbackCents / 10_000)),
          );
          next = recordEcosystemRegistryStanding(
            next,
            -standingHit,
            'ecosystem permanence clawback',
          );
        }
        return {
          state: next,
          code: 'OK',
          data: {
            recordId,
            programId: record.programId,
            cancelled: cancellation.record.status === 'cancelled',
            recordStatus: cancellation.record.status,
            yearsHeld,
            clawbackCents,
            reason: cancellation.clawback.reason,
            ecosystemRegistryStandingBefore: registryStandingBefore,
            ecosystemRegistryStandingAfter: getReputationScore(
              next,
              ECOSYSTEM_REGISTRY_REPUTATION_KEY,
            ),
          },
        };
      },
    },
  },
  {
    order: 27.4,
    tool: {
      name: 'close_program_documents',
      domain: 'finance',
      action: 'close_program_documents',
      phase: 'M/A/E',
      description:
        'Close a programme document set. Pass a known programId (or explicit requiredDocuments) with the documents you filed; the engine resolves the transitive closure and records a closure marker only when every document is on file.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const programId = stringArg(input, 'programId');
        const definition =
          DISASTER_PROGRAMS[programId] ??
          COST_SHARE_DEFINITIONS[programId] ??
          FSA_PROGRAM_DEFINITION[programId];
        const callerRequiredDocuments = Array.isArray(
          input['requiredDocuments'],
        )
          ? (input['requiredDocuments'] as unknown[]).filter(
              (entry): entry is string =>
                typeof entry === 'string' && entry.length > 0,
            )
          : [];
        const requiredDocuments =
          definition === undefined
            ? callerRequiredDocuments
            : definition.requiredDocuments;
        if (requiredDocuments.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              programId,
              reason:
                'a known programId or non-empty requiredDocuments is required',
            },
          };
        }
        const references: Record<string, readonly string[]> = {};
        const rawReferences = input['references'];
        if (rawReferences !== null && typeof rawReferences === 'object') {
          for (const [key, value] of Object.entries(
            rawReferences as Record<string, unknown>,
          )) {
            if (Array.isArray(value)) {
              references[key] = value.filter(
                (entry): entry is string =>
                  typeof entry === 'string' && entry.length > 0,
              );
            }
          }
        }
        const documents = Array.isArray(input['documents'])
          ? (input['documents'] as unknown[]).filter(
              (entry): entry is string =>
                typeof entry === 'string' && entry.length > 0,
            )
          : [];
        const applications = state.programsState?.applications ?? [];
        if (Object.keys(references).length > MAX_PROGRAM_DOCUMENT_CLOSURE) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              programId: programId || null,
              reason: `programme document references may not exceed ${MAX_PROGRAM_DOCUMENT_CLOSURE} entries`,
            },
          };
        }
        let requiredClosure: readonly string[] = [];
        try {
          requiredClosure = programDocumentClosure(
            requiredDocuments,
            references,
          );
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              programId: programId || null,
              reason: errorMessage(error),
            },
          };
        }
        const hasCurrentYearAcreageReport = applications.some((application) => {
          const report = parseAcreageReportKey(application);
          return report !== null && report.yearIndex === state.clock.yearIndex;
        });
        const submittedDocuments = documents.filter(
          (document) =>
            document !== 'acreage_report' || hasCurrentYearAcreageReport,
        );
        const malformedProofs = [
          ...new Set([...submittedDocuments, ...requiredClosure]),
        ].filter(
          (document) =>
            PROOF_OF_LOSS_DOCUMENT.test(document) &&
            proofOfLossCrop(document) === null,
        );
        if (malformedProofs.length > 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              programId: programId || null,
              documents: malformedProofs,
              acceptedFormat: PROOF_OF_LOSS_ACCEPTED_FORMAT,
              reason: `crop proof-of-loss ids must be written as ${PROOF_OF_LOSS_ACCEPTED_FORMAT}`,
              enablingTool: 'close_program_documents',
            },
          };
        }
        const unbackedDocuments = [
          ...new Set([...submittedDocuments, ...requiredClosure]),
        ].filter(
          (document) =>
            document !== 'acreage_report' &&
            !documentBackingPresent(
              state,
              document,
              hasCurrentYearAcreageReport,
            ),
        );
        if (unbackedDocuments.length > 0) {
          return {
            state,
            code: 'DOCUMENT_UNBACKED',
            data: {
              programId: programId || null,
              documents: unbackedDocuments,
              reason:
                'programme documents require matching persisted state evidence',
            },
          };
        }
        const unbacked = unbackedCropProofs(state, applications, [
          ...submittedDocuments,
          ...requiredDocuments,
        ]);
        if (unbacked.length > 0) {
          return {
            state,
            code: 'NO_LOSS_RECORD',
            data: {
              crops: unbacked,
              reason:
                'crop proof-of-loss documents require a recorded field event and filed acreage this year',
            },
          };
        }
        const filedDocuments = [
          ...filedProgramDocuments(applications).filter(
            (document) =>
              document !== 'acreage_report' || hasCurrentYearAcreageReport,
          ),
          ...(requiredClosure.includes('acreage_report') &&
          hasCurrentYearAcreageReport
            ? ['acreage_report']
            : []),
          ...submittedDocuments,
        ];
        const status = programDocumentClosureStatus({
          requiredDocuments,
          references,
          filedDocuments,
        });
        if (!status.complete) {
          return {
            state,
            code: 'MISSING_DOCUMENT',
            data: {
              programId: programId || null,
              required: status.required,
              missing: status.missing,
              filedDocuments,
              closed: false,
            },
          };
        }
        const closesFsaMarker =
          programId === 'fsa' ||
          programId === 'arc_plc' ||
          programId.startsWith('arc_plc:');
        if (
          closesFsaMarker &&
          (!requiredClosure.includes('acreage_report') ||
            !hasCurrentYearAcreageReport)
        ) {
          return {
            state,
            code: 'MISSING_DOCUMENT',
            data: {
              programId: programId || null,
              required: requiredClosure,
              missing: ['acreage_report'],
              filedDocuments,
              closed: false,
              reason:
                'FSA document closure requires a current-year acreage report',
            },
          };
        }
        const marker = programDocsClosedKey(
          programId || 'custom',
          state.clock.yearIndex,
        );
        const docsToPersist = new Set([
          ...submittedDocuments,
          ...(requiredClosure.includes('acreage_report') &&
          hasCurrentYearAcreageReport
            ? ['acreage_report']
            : []),
        ]);
        const existingApplications = new Set(applications);
        const nextApplications = [
          ...applications,
          ...[...docsToPersist]
            .map(programDocFiledKey)
            .filter((key) => !existingApplications.has(key)),
          ...(applications.includes(marker) ? [] : [marker]),
        ];
        return {
          state: {
            ...state,
            programsState: {
              applications: nextApplications,
              funds: state.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: {
            programId: programId || null,
            required: status.required,
            missing: [],
            filedDocuments,
            closed: true,
            marker,
          },
        };
      },
    },
  },
];
