/** Evaluates safety risks and computes incidents or mitigation effects for farm work. */
import { match } from 'ts-pattern';
import { uniqueNoticeId } from '../core/ids.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';

/** Certified-operator discount factor shared with the recurring safety tick. */
export function certifiedRateMultiplier(certified: boolean): number {
  return certified ? 0.5 : 1;
}

/** Applies the certified-operator discount to a base hazard rate. Written once. */
export function applyCertifiedDiscount(
  baseRate: number,
  certified: boolean,
): number {
  return baseRate * certifiedRateMultiplier(certified);
}

// @lat: [[environmental-systems#Environmental systems#Worker safety]]
/** Calculates the likelihood of a safety hazard under current conditions. */
export function safetyHazardRate(certified: boolean, baseRate: number): number {
  return applyCertifiedDiscount(baseRate, certified);
}

/** Named safety certification variant used across safety. */
export type SafetyCertification =
  | 'sprayer_applicator'
  | 'cdl'
  | 'equipment_training'
  | 'wps_handler';

/** Named safety task variant used across safety. */
export type SafetyTask =
  | 'spray'
  | 'pesticide_handling'
  | 'truck_transport'
  | 'equipment_operation';

/** True when any published safety certification is held. */
export function isSafetyCertified(certifications: readonly string[]): boolean {
  return SAFETY_CERTIFICATIONS.some((cert) => certifications.includes(cert));
}

/** Named safety gate code variant used across safety. */
export type SafetyGateCode = 'OK' | 'LABEL_VIOLATION' | 'REGULATORY_BLOCK';

/** Structured safety gate input exchanged between safety callers. */
export interface SafetyGateInput {
  readonly task: SafetyTask;
  readonly certifications: readonly SafetyCertification[];
  readonly distanceKm?: number;
  readonly cdlRequired?: boolean;
}

/** Structured safety gate exchanged between safety callers. */
export interface SafetyGate {
  readonly code: SafetyGateCode;
  readonly reasons: readonly string[];
}

/** Shared safety certifications constant used across safety calculations. */
export const SAFETY_CERTIFICATIONS: readonly SafetyCertification[] = [
  'sprayer_applicator',
  'cdl',
  'equipment_training',
  'wps_handler',
];

/** Checks task certification. Road limits are intentionally unmodeled: farm
 * roads never close for width, weight or frost law — wide and heavy moves
 * always proceed. */
export function evaluateWorkSafety(input: SafetyGateInput): SafetyGate {
  const reasons: string[] = [];
  let labelViolation = false;
  let regulatoryBlock = false;

  const certification = requiredSafetyCertification(input);
  if (
    input.task === 'spray' &&
    !hasCertification(input.certifications, 'sprayer_applicator')
  ) {
    labelViolation = true;
    reasons.push('spraying needs a licensed applicator');
  }
  if (
    certification !== null &&
    !hasCertification(input.certifications, certification)
  ) {
    regulatoryBlock = true;
    reasons.push(`${input.task} needs ${describeCertification(certification)}`);
  }

  if (input.distanceKm !== undefined) {
    assertNonNegative(input.distanceKm, 'hauling distance');
  }

  return {
    code: primarySafetyCode(labelViolation, regulatoryBlock),
    reasons,
  };
}

/** Returns the certification gate for a task, or null when no standing cert applies. */
export function requiredSafetyCertification(
  input: SafetyGateInput,
): SafetyCertification | null {
  return match(input.task)
    .with('pesticide_handling', () => 'wps_handler' as const)
    .with('truck_transport', () =>
      input.cdlRequired === true ? ('cdl' as const) : null,
    )
    .with('equipment_operation', () => 'equipment_training' as const)
    .with('spray', () => null)
    .exhaustive();
}

/** Has certification. */
function hasCertification(
  certifications: readonly SafetyCertification[],
  required: SafetyCertification,
): boolean {
  return certifications.includes(required);
}

/** Describe certification. */
function describeCertification(certification: SafetyCertification): string {
  return match(certification)
    .with('sprayer_applicator', () => 'a licensed sprayer applicator')
    .with('cdl', () => 'CDL qualification')
    .with('equipment_training', () => 'equipment-specific training')
    .with('wps_handler', () => 'WPS handler certification')
    .exhaustive();
}

/** Primary safety code. */
function primarySafetyCode(
  labelViolation: boolean,
  regulatoryBlock: boolean,
): SafetyGateCode {
  if (regulatoryBlock) return 'REGULATORY_BLOCK';
  if (labelViolation) return 'LABEL_VIOLATION';
  return 'OK';
}

/** A recorded safety incident: category plus the free-text detail. */
export interface SafetyIncidentInput {
  readonly category: string;
  readonly detail: string;
}

export const SAFETY_INCIDENT_COST_CENTS = 5_000;

/**
 * Records a safety incident: bumps the incident count surfaced by
 * get_safety_status, files a SAFETY_INCIDENT notice and books the full
 * published incident cost, deferring any amount cash cannot cover to
 * accounts payable. The count is the tool surfacing.
 */
export function recordSafetyIncident(
  state: FarmState,
  input: SafetyIncidentInput,
): FarmState {
  if (input.category.trim().length === 0) {
    throw new RangeError('incident category must not be blank');
  }
  const incidents = (state.safety?.incidents ?? 0) + 1;
  const costCents = SAFETY_INCIDENT_COST_CENTS;
  const paidCents = Math.min(Math.max(0, state.finance.cashCents), costCents);
  const unpaidCents = costCents - paidCents;
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Safety incident: ${input.category}`,
    [
      {
        accountId: 'professional_fees',
        direction: 'debit',
        amountCents: costCents,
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
  return {
    ...state,
    ledger,
    finance:
      paidCents === 0
        ? state.finance
        : {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
    safety: { incidents },
    notices: [
      ...state.notices,
      {
        id: uniqueNoticeId(
          `NOTICE-SAFETY-${state.clock.yearIndex}-${state.clock.day}-${incidents}`,
          state.notices,
        ),
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        code: 'SAFETY_INCIDENT',
        message: `${input.category}: ${input.detail}`,
      },
    ],
  };
}

/** Published cash cost of one worker safety inspection. */
export const SAFETY_INSPECTION_COST_CENTS = 5_000;

/** Provisional safety-inspection interval in days (open for calibration). */
export const SAFETY_INSPECTION_INTERVAL_DAYS = 90;

/** Applications marker for a completed safety inspection in a crop year. */
export function safetyInspectionMarker(yearIndex: number): string {
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('year index must be a non-negative safe integer');
  }
  return `safety_inspection_done:${yearIndex}`;
}

/**
 * Whether a safety inspection is due. Inspections run on their own schedule
 * (not piggy-backed on compliance lotteries): due when never done or when
 * the interval has elapsed since the last inspection day.
 */
export function safetyInspectionDue(input: {
  readonly lastInspectionDay: number | null;
  readonly lastInspectionYearIndex: number | null;
  readonly clockDay: number;
  readonly clockYearIndex: number;
  readonly intervalDays?: number;
}): boolean {
  const interval = input.intervalDays ?? SAFETY_INSPECTION_INTERVAL_DAYS;
  if (!Number.isFinite(interval) || interval <= 0) {
    throw new RangeError('inspection interval must be finite and positive');
  }
  if (
    input.lastInspectionDay === null ||
    input.lastInspectionYearIndex === null
  ) {
    return true;
  }
  const elapsed =
    input.clockYearIndex * 365 +
    input.clockDay -
    (input.lastInspectionYearIndex * 365 + input.lastInspectionDay);
  return elapsed >= interval;
}

/**
 * Books a safety-inspection schedule item. Consumption (the visit itself) is
 * owned by the scheduler (chunk 23); this is the booking half, recorded as a
 * zero-amount 'safety_inspection' item on the open schedule seam.
 */
export function scheduleSafetyInspection(
  state: FarmState,
  dueDay: number,
  dueYearIndex?: number,
): FarmState {
  if (!Number.isSafeInteger(dueDay) || dueDay < 1 || dueDay > 365) {
    throw new RangeError('inspection due day must be between 1 and 365');
  }
  const yearIndex = dueYearIndex ?? state.clock.yearIndex;
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError(
      'inspection due year must be a non-negative safe integer',
    );
  }
  // One inspection booking per crop year: a completed marker or any pending
  // item for the same year makes a second booking a zero-cost no-op.
  if (
    (state.programsState?.applications ?? []).includes(
      safetyInspectionMarker(yearIndex),
    )
  ) {
    return state;
  }
  if (
    state.scheduled.some(
      (item) =>
        item.kind === 'safety_inspection' &&
        (item.dueYearIndex ?? yearIndex) === yearIndex,
    )
  ) {
    return state;
  }
  const id = `SAFETY-INSPECT-${yearIndex}-${dueDay}`;
  return {
    ...state,
    scheduled: [
      ...state.scheduled,
      {
        id,
        dueDay,
        dueYearIndex: yearIndex,
        kind: 'safety_inspection',
        amountCents: 0,
      },
    ],
  };
}

/**
 * Marks a safety inspection complete for its crop year: removes the schedule
 * item and records the completion marker so the due predicate goes quiet.
 */
export function completeSafetyInspection(
  state: FarmState,
  itemId: string,
  yearIndex?: number,
): FarmState {
  const item = state.scheduled.find((candidate) => candidate.id === itemId);
  if (item !== undefined && item.kind !== 'safety_inspection') {
    throw new RangeError(`schedule item ${itemId} is not a safety inspection`);
  }
  const marker = safetyInspectionMarker(
    item?.dueYearIndex ?? yearIndex ?? state.clock.yearIndex,
  );
  const applications = state.programsState?.applications ?? [];
  if (applications.includes(marker)) {
    // Already registered this crop year: consume the item once, never
    // duplicate the completion marker or its notice.
    return item === undefined
      ? state
      : {
          ...state,
          scheduled: state.scheduled.filter((entry) => entry.id !== itemId),
        };
  }
  if (item === undefined) {
    throw new RangeError(`safety inspection schedule item missing: ${itemId}`);
  }
  return {
    ...state,
    scheduled: state.scheduled.filter((candidate) => candidate.id !== itemId),
    programsState: {
      applications: applications.includes(marker)
        ? [...applications]
        : [...applications, marker],
      funds: state.programsState?.funds ?? {},
    },
    notices: [
      ...state.notices,
      {
        id: `NOTICE-SAFETY-INSPECT-${item.dueYearIndex ?? state.clock.yearIndex}`,
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        code: 'SAFETY_INSPECTION_DONE',
        message: `Safety inspection ${itemId} completed`,
      },
    ],
  };
}

/** Agent-visible inspection state derived from completion markers and schedule. */
export function safetyInspectionStatus(state: FarmState): {
  readonly due: boolean;
  readonly completedThisYear: boolean;
  readonly lastInspectionYearIndex: number | null;
  readonly lastInspectionDay: number | null;
  readonly pendingItemId: string | null;
  readonly intervalDays: number;
} {
  const years = (state.programsState?.applications ?? [])
    .filter((entry) => entry.startsWith('safety_inspection_done:'))
    .map((entry) => Number(entry.slice('safety_inspection_done:'.length)))
    .filter((year) => Number.isSafeInteger(year) && year >= 0);
  const lastInspectionYearIndex =
    years.length === 0 ? null : Math.max(...years);
  const lastInspectionNotice =
    lastInspectionYearIndex === null
      ? undefined
      : [...state.notices]
          .reverse()
          .find(
            (notice) =>
              notice.code === 'SAFETY_INSPECTION_DONE' &&
              notice.yearIndex === lastInspectionYearIndex,
          );
  const lastInspectionDay =
    lastInspectionYearIndex === null ? null : (lastInspectionNotice?.day ?? 0);
  const pending = state.scheduled.find(
    (item) =>
      item.kind === 'safety_inspection' &&
      (item.dueYearIndex ?? state.clock.yearIndex) === state.clock.yearIndex,
  );
  return {
    due: safetyInspectionDue({
      lastInspectionDay,
      lastInspectionYearIndex,
      clockDay: state.clock.day,
      clockYearIndex: state.clock.yearIndex,
    }),
    completedThisYear: years.includes(state.clock.yearIndex),
    lastInspectionYearIndex,
    lastInspectionDay,
    pendingItemId: pending?.id ?? null,
    intervalDays: SAFETY_INSPECTION_INTERVAL_DAYS,
  };
}

/** Assert non negative. */
function assertNonNegative(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${label} must be finite and non-negative`);
  }
}
