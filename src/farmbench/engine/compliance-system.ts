// @lat: [[compliance-trade#Compliance and trade integrity#Compliance filings]]
// @intentional-unwired: compliance helpers are public API for reports/tests only; no per-tick consumer by design.
import { RMA_DEADLINES, rmaDeadlineRunDay } from './calibrated-finance.ts';
/** Applies recurring compliance checks and penalties to the simulation state. */
/** Calculates the financial penalty for unresolved compliance failures. */
export function compliancePenaltyCents(
  daysLate: number,
  dailyPenaltyCents: number,
  capCents: number,
): number {
  return Math.min(capCents, Math.max(0, daysLate) * dailyPenaltyCents);
}

/** Checks whether the required filing was completed by its deadline. */
export function filingDeadlineMet(filedDay: number, dueDay: number): boolean {
  return filedDay <= dueDay;
}

/** Named compliance filing id variant used across compliance system. */
export type ComplianceFilingId =
  | 'acreage_report'
  | 'insurance_sales_closing'
  | 'prevented_planting_notice'
  | 'application_records'
  | 'movement_records'
  | 'property_tax_installment_1'
  | 'property_tax_installment_2'
  | 'lease_notice';

/** Named compliance filing outcome variant used across compliance system. */
export type ComplianceFilingOutcome =
  | 'coverage_reduced_or_voided'
  | 'programme_payment_forfeited'
  | 'fine'
  | 'penalty_interest'
  | 'lease_auto_renews';

/** Named compliance filing state variant used across compliance system. */
export type ComplianceFilingState = 'upcoming' | 'on_time' | 'late' | 'missing';

/** Structured compliance filing requirement exchanged between compliance system callers. */
export interface ComplianceFilingRequirement {
  readonly id: ComplianceFilingId;
  readonly name: string;
  readonly dueDay?: number;
  readonly dueDaysAfterApplication?: number;
  readonly dailyPenaltyCents: number;
  readonly penaltyCapCents: number;
  readonly reputationHit: number;
  readonly missedOutcome: ComplianceFilingOutcome;
}

/** Shared compliance filing requirements constant used across compliance system calculations. */
export const COMPLIANCE_FILING_REQUIREMENTS: readonly ComplianceFilingRequirement[] =
  [
    {
      id: 'acreage_report',
      name: 'Acreage report',
      dueDay: 137,
      dailyPenaltyCents: 2500,
      penaltyCapCents: 75000,
      reputationHit: -2,
      missedOutcome: 'coverage_reduced_or_voided',
    },
    {
      id: 'insurance_sales_closing',
      name: 'Insurance sales closing and production report',
      // F16-07 / PP-06 / F70-4: one sales-closing authority. The RMA deadline is
      // Jan-based, so the due day is its run-day conversion; enroll_insurance
      // files this marker at enrollment, and coverageVoidForFilings reads the
      // same run day.
      dueDay: rmaDeadlineRunDay(RMA_DEADLINES.salesClosingDay),
      dailyPenaltyCents: 0,
      penaltyCapCents: 0,
      reputationHit: -2,
      missedOutcome: 'coverage_reduced_or_voided',
    },
    {
      id: 'prevented_planting_notice',
      name: 'Prevented-planting notice',
      // RMA 72-hour notice: due three days after the prevented-planting
      // application day `claim_prevented_planting` records.
      dueDaysAfterApplication: 3,
      dailyPenaltyCents: 0,
      penaltyCapCents: 0,
      reputationHit: -3,
      missedOutcome: 'programme_payment_forfeited',
    },
    {
      id: 'application_records',
      name: 'Spray and nutrient application records',
      dailyPenaltyCents: 5000,
      penaltyCapCents: 100000,
      reputationHit: -2,
      missedOutcome: 'fine',
    },
    {
      id: 'movement_records',
      name: 'Livestock movement and premises records',
      dueDaysAfterApplication: 0,
      dailyPenaltyCents: 7500,
      penaltyCapCents: 150000,
      reputationHit: -3,
      missedOutcome: 'fine',
    },
    {
      id: 'property_tax_installment_1',
      name: 'Property-tax installment one',
      dueDay: 31,
      dailyPenaltyCents: 1000,
      penaltyCapCents: 25000,
      reputationHit: -1,
      missedOutcome: 'penalty_interest',
    },
    {
      id: 'property_tax_installment_2',
      name: 'Property-tax installment two',
      dueDay: 214,
      dailyPenaltyCents: 1000,
      penaltyCapCents: 25000,
      reputationHit: -1,
      missedOutcome: 'penalty_interest',
    },
    {
      id: 'lease_notice',
      name: 'Lease termination notice',
      dueDay: 185,
      dailyPenaltyCents: 0,
      penaltyCapCents: 0,
      reputationHit: -1,
      missedOutcome: 'lease_auto_renews',
    },
  ];

/** Structured compliance filing input exchanged between compliance system callers. */
export interface ComplianceFilingInput {
  readonly filedDay: number | null;
  readonly applicationDay?: number | null;
}

/** Structured compliance filing evaluation exchanged between compliance system callers. */
export interface ComplianceFilingEvaluation {
  readonly filingId: ComplianceFilingId;
  readonly dueDay: number;
  readonly state: ComplianceFilingState;
  readonly daysLate: number;
  readonly penaltyCents: number;
  readonly reputationDelta: number;
  readonly missedOutcome: ComplianceFilingOutcome;
}

/** Resolves the calendar due day for a static or application-relative filing. */
export function scheduledComplianceDueDay(
  requirement: ComplianceFilingRequirement,
  input: ComplianceFilingInput,
): number {
  if (requirement.dueDay !== undefined) {
    assertComplianceDay(requirement.dueDay, 'due day');
    return requirement.dueDay;
  }
  if (requirement.dueDaysAfterApplication === undefined) {
    throw new RangeError(
      'dynamic filings need a due-days-after-application rule',
    );
  }
  if (
    input.applicationDay === undefined ||
    input.applicationDay === null ||
    !Number.isSafeInteger(input.applicationDay) ||
    input.applicationDay < 1 ||
    input.applicationDay > 365
  ) {
    throw new RangeError(
      `${requirement.name} needs an application day from 1 to 365`,
    );
  }
  if (
    !Number.isSafeInteger(requirement.dueDaysAfterApplication) ||
    requirement.dueDaysAfterApplication < 0
  ) {
    throw new RangeError(
      'due days after application must be a non-negative integer',
    );
  }
  return input.applicationDay + requirement.dueDaysAfterApplication;
}

/** Evaluates one filing, including penalties and counterparty reputation effects. */
export function evaluateComplianceFiling(
  requirement: ComplianceFilingRequirement,
  input: ComplianceFilingInput,
  currentDay: number,
): ComplianceFilingEvaluation {
  assertComplianceDay(currentDay, 'current day');
  assertOptionalFiledDay(input.filedDay);
  const dueDay = scheduledComplianceDueDay(requirement, input);
  if (input.filedDay === null) {
    if (currentDay < dueDay) {
      return emptyEvaluation(requirement, dueDay, 'upcoming', 0);
    }
    return evaluationWithPenalty(
      requirement,
      dueDay,
      'missing',
      currentDay - dueDay,
    );
  }
  if (input.filedDay <= dueDay) {
    return emptyEvaluation(requirement, dueDay, 'on_time', 0);
  }
  return evaluationWithPenalty(
    requirement,
    dueDay,
    'late',
    input.filedDay - dueDay,
  );
}

/** Converts a schedule of filings into reputational standing changes. */
export function complianceReputationDelta(
  evaluations: readonly ComplianceFilingEvaluation[],
): number {
  return evaluations.reduce(
    (total, evaluation) => total + evaluation.reputationDelta,
    0,
  );
}

/** Empty evaluation. */
function emptyEvaluation(
  requirement: ComplianceFilingRequirement,
  dueDay: number,
  state: ComplianceFilingState,
  daysLate: number,
): ComplianceFilingEvaluation {
  return {
    filingId: requirement.id,
    dueDay,
    state,
    daysLate,
    penaltyCents: 0,
    reputationDelta: 0,
    missedOutcome: requirement.missedOutcome,
  };
}

/** Evaluation with penalty. */
function evaluationWithPenalty(
  requirement: ComplianceFilingRequirement,
  dueDay: number,
  state: ComplianceFilingState,
  daysLate: number,
): ComplianceFilingEvaluation {
  return {
    filingId: requirement.id,
    dueDay,
    state,
    daysLate,
    penaltyCents: compliancePenaltyCents(
      daysLate,
      requirement.dailyPenaltyCents,
      requirement.penaltyCapCents,
    ),
    reputationDelta: requirement.reputationHit,
    missedOutcome: requirement.missedOutcome,
  };
}

/** Assert compliance day. */
function assertComplianceDay(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 1 || value > 365) {
    throw new RangeError(`${label} must be a crop day from 1 to 365`);
  }
}

/** Assert optional filed day. */
function assertOptionalFiledDay(value: number | null): void {
  if (value !== null) assertComplianceDay(value, 'filed day');
}
