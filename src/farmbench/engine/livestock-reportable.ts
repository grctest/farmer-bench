/** Reportable livestock disease standstill and depopulation decisions. */

export {
  ANTIBIOTIC_WITHDRAWAL_DAYS,
  CALIBRATED_DISEASE_RESPONSE,
  injectableWithdrawalDays,
  medicatedFeedWithdrawalDays,
  milkDiscardHours,
} from './calibrated-livestock.ts';

import { CALIBRATED_DISEASE_RESPONSE } from './calibrated-livestock.ts';
import { removeHeadAndValue } from './livestock-value.ts';
import type { HerdDiseaseState, HerdState } from './state/types.ts';

// @lat: [[livestock-systems#Livestock systems#Movement, processing, and reportables]]
/** Shared reportable pathogens constant used across livestock reportable calculations. */
export const REPORTABLE_PATHOGENS = [
  'foot_and_mouth',
  'tuberculosis',
  'brucellosis',
  'anthrax',
  'scrapie',
  'bse',
  'high_path_ai',
  'asf',
  'prrs',
  'respiratory',
] as const;

/** Named reportable pathogen variant used across livestock reportable. */
export type ReportablePathogen = (typeof REPORTABLE_PATHOGENS)[number];

export const NATURAL_NOTIFIABLE_PATHOGENS = [
  'respiratory',
  'enteric',
  'mastitis',
  'lameness',
] as const;

/** Natural herd pathogens mapped to their reportable classification. */
export const NATURAL_NOTIFIABLE_CLASSIFICATIONS = {
  respiratory: 'respiratory',
} as const;

export const SWINE_REPORTABLE_PATHOGENS = ['asf', 'prrs'] as const;

/** Shared reportable standstill days constant used across livestock reportable calculations. */
export const REPORTABLE_STANDSTILL_DAYS = 30;
/** Shared depopulation indemnity rate constant used across livestock reportable calculations. */
export const DEPOPULATION_INDEMNITY_RATE = 0.5;

/** Is reportable pathogen. */
export function isReportablePathogen(
  value: string,
): value is ReportablePathogen {
  return (REPORTABLE_PATHOGENS as readonly string[]).includes(value);
}

export function isNotifiablePathogen(value: string): boolean {
  return (
    isReportablePathogen(value) ||
    Object.hasOwn(NATURAL_NOTIFIABLE_CLASSIFICATIONS, value) ||
    (NATURAL_NOTIFIABLE_PATHOGENS as readonly string[]).includes(value)
  );
}

/** Notifiable classification of a live outbreak pathogen, or null. */
export function notifiableClassificationFor(herd: HerdState): string | null {
  const pathogen = herd.disease?.pathogen;
  if (pathogen === undefined || !isNotifiablePathogen(pathogen)) return null;
  return (
    NATURAL_NOTIFIABLE_CLASSIFICATIONS[
      pathogen as keyof typeof NATURAL_NOTIFIABLE_CLASSIFICATIONS
    ] ?? pathogen
  );
}

function standstillDaysFor(pathogen: string): number {
  return (SWINE_REPORTABLE_PATHOGENS as readonly string[]).includes(pathogen)
    ? CALIBRATED_DISEASE_RESPONSE.asfSwine.traceBackLockDays
    : REPORTABLE_STANDSTILL_DAYS;
}

/** Structured standstill order input exchanged between livestock reportable callers. */
export interface StandstillOrderInput {
  readonly pathogen: string;
  readonly standstillDays?: number;
  readonly severity?: number;
}

/** Structured standstill order result exchanged between livestock reportable callers. */
export interface StandstillOrderResult {
  readonly herd: HerdState;
  readonly reportable: boolean;
  readonly standstillDays: number;
  readonly movementBlocked: boolean;
  readonly reason: string;
}

/** Order standstill. */
export function orderStandstill(
  herd: HerdState,
  input: StandstillOrderInput,
): StandstillOrderResult {
  if (!isNotifiablePathogen(input.pathogen)) {
    return {
      herd,
      reportable: false,
      standstillDays: 0,
      movementBlocked: false,
      reason: `${input.pathogen} is not a reportable pathogen`,
    };
  }
  const standstillDays = Math.max(
    1,
    Math.floor(input.standstillDays ?? standstillDaysFor(input.pathogen)),
  );
  const severity = Math.max(0.1, Math.min(1, input.severity ?? 0.6));
  const disease: HerdDiseaseState = {
    pathogen: input.pathogen,
    severity,
    daysRemaining: standstillDays,
    quarantined: true,
  };
  return {
    herd: { ...herd, disease },
    reportable: true,
    standstillDays,
    movementBlocked: true,
    reason: `standstill order issued for ${input.pathogen}`,
  };
}

/** Structured standstill status exchanged between livestock reportable callers. */
export interface StandstillStatus {
  readonly active: boolean;
  readonly pathogen: string | null;
  readonly daysRemaining: number;
  readonly reportable: boolean;
  readonly movementBlocked: boolean;
}

/** Standstill status. */
export function standstillStatus(herd: HerdState): StandstillStatus {
  const disease = herd.disease;
  if (disease === undefined || disease.quarantined !== true) {
    return {
      active: false,
      pathogen: null,
      daysRemaining: 0,
      reportable: false,
      movementBlocked: false,
    };
  }
  return {
    active: true,
    pathogen: disease.pathogen,
    daysRemaining: disease.daysRemaining,
    reportable: isNotifiablePathogen(disease.pathogen),
    movementBlocked: true,
  };
}

/** Structured depopulation input exchanged between livestock reportable callers. */
export interface DepopulationInput {
  readonly headCount: number;
  readonly reason: string;
}

/** Structured depopulation plan exchanged between livestock reportable callers. */
export interface DepopulationPlan {
  readonly allowed: boolean;
  readonly headCount: number;
  readonly remainingHead: number;
  readonly valueRemovedCents: number;
  readonly remainingValueCents: number;
  readonly indemnityCents: number;
  readonly reason: string;
}

/** Depopulation plan. */
export function depopulationPlan(
  herd: HerdState,
  input: DepopulationInput,
): DepopulationPlan {
  const status = standstillStatus(herd);
  if (
    !status.active ||
    !status.reportable ||
    notifiableClassificationFor(herd) === null
  ) {
    return {
      allowed: false,
      headCount: 0,
      remainingHead: herd.head,
      valueRemovedCents: 0,
      remainingValueCents: herd.valueCents,
      indemnityCents: 0,
      reason: 'depopulation requires an active reportable-disease standstill',
    };
  }
  if (input.reason.trim().length === 0) {
    return {
      allowed: false,
      headCount: 0,
      remainingHead: herd.head,
      valueRemovedCents: 0,
      remainingValueCents: herd.valueCents,
      indemnityCents: 0,
      reason: 'depopulation requires a recorded reason',
    };
  }
  const headCount = Math.min(
    herd.head,
    Number.isSafeInteger(input.headCount) && input.headCount > 0
      ? input.headCount
      : herd.head,
  );
  const removal = removeHeadAndValue(herd, headCount);
  const valueRemovedCents = removal.valueRemovedCents;
  return {
    allowed: headCount > 0,
    headCount,
    remainingHead: removal.herd.head,
    valueRemovedCents,
    remainingValueCents: removal.herd.valueCents,
    indemnityCents: Math.round(valueRemovedCents * DEPOPULATION_INDEMNITY_RATE),
    reason:
      headCount > 0 ? 'depopulation order accepted' : 'herd has no head left',
  };
}
