/** Tracks household needs and applies their recurring effects to farm operations. */
export interface HouseholdState {
  readonly drawCentsPerMonth: number;
  readonly healthPct: number;
  readonly offFarmIncomeCents: number;
}

// @lat: [[community-welfare#Community and welfare#Owner wellbeing]]
/** Calculates the household cash draw charged to the farm each day. */
export function householdDrawCentsPerDay(drawCentsPerMonth: number): number {
  if (!Number.isFinite(drawCentsPerMonth) || drawCentsPerMonth < 0) {
    throw new RangeError('household draw must be finite and non-negative');
  }
  return Math.round(drawCentsPerMonth / 30);
}

/** Determines household health after applying the effects of an injury. */
export function householdHealthAfterInjury(healthPct: number): number {
  if (!Number.isFinite(healthPct) || healthPct < 0) {
    throw new RangeError('household health must be finite and non-negative');
  }
  return Math.max(0, healthPct - 25);
}

/** Household health after an illness with a published severity penalty. */
export function householdHealthAfterIllness(
  healthPct: number,
  severityPct: number,
): number {
  if (!Number.isFinite(healthPct) || healthPct < 0) {
    throw new RangeError('household health must be finite and non-negative');
  }
  if (!Number.isFinite(severityPct) || severityPct < 0) {
    throw new RangeError('illness severity must be finite and non-negative');
  }
  return Math.max(0, healthPct - severityPct);
}

/** Off-farm income is set to zero while the owner is unavailable. */
export function ownerOffFarmIncomeCents(
  offFarmIncomeCents: number,
  ownerAvailable: boolean,
): number {
  if (!Number.isFinite(offFarmIncomeCents) || offFarmIncomeCents < 0) {
    throw new RangeError('off-farm income must be finite and non-negative');
  }
  return ownerAvailable ? offFarmIncomeCents : 0;
}

/** Household cash shortfall after off-farm income is applied. */
export function householdDrawShortfallCents(input: {
  readonly drawCentsPerDay: number;
  readonly offFarmIncomeCentsPerMonth: number;
  readonly daysInMonth?: number;
}): number {
  const daysInMonth = Math.max(1, input.daysInMonth ?? 30);
  const offFarmDaily = input.offFarmIncomeCentsPerMonth / daysInMonth;
  const shortfall = Math.max(
    0,
    input.drawCentsPerDay - Math.round(offFarmDaily * 100) / 100,
  );
  return Math.round(shortfall * 100) / 100;
}

/** Disability cover pays income replacement once the waiting period is met. */
export interface DisabilityCoverInput {
  readonly enrolled: boolean;
  readonly waitingDays: number;
  readonly currentDay: number;
  readonly waitingPeriodDays: number;
}

/** Whether the owner's disability cover pays replacement income right now. */
export function disabilityCoverPays(input: DisabilityCoverInput): boolean {
  const { enrolled, waitingDays, currentDay, waitingPeriodDays } = input;
  if (!Number.isSafeInteger(waitingDays) || !Number.isSafeInteger(currentDay)) {
    throw new RangeError('cover days must be safe integers');
  }
  if (waitingPeriodDays < 0) {
    throw new RangeError('waiting period must be non-negative');
  }
  if (!enrolled) return false;
  if (waitingDays < waitingPeriodDays) return false;
  return currentDay >= waitingDays;
}

/** Owner and family obligation hours falling inside a day window. */
export function familyObligationOwnerHours(
  obligations: readonly { readonly ownerHours: number; readonly day: number }[],
  fromDay: number,
  toDay: number,
): number {
  let hours = 0;
  for (const obligation of obligations) {
    if (obligation.day >= fromDay && obligation.day <= toDay) {
      hours += obligation.ownerHours;
    }
  }
  return Math.round(hours * 100) / 100;
}

/** One family obligation that consumes owner hours on a crop-year day. */
export interface HouseholdObligation {
  readonly ownerHours: number;
  readonly day: number;
}

/**
 * Nightly household seam persisted in extendedSystems (additive, optional).
 * Records what the household drew, what off-farm income covered, and the
 * gated family-obligation hours for the day. Absent when household wiring
 * has never run.
 */
export interface HouseholdSeam {
  readonly drawCents: number;
  readonly coverCents: number;
  readonly obligationHours: number;
  readonly offFarmIncomeCents: number;
  readonly ownerAvailable: boolean;
  readonly day: number;
  readonly yearIndex: number;
  readonly obligations: readonly HouseholdObligation[];
}

/** Extended-systems augmentation for the nightly household seam (additive). */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly householdSeam?: HouseholdSeam;
  }
}

/**
 * Gates family-obligation owner hours against the available day crew.
 *
 * Obligations can only consume owner hours the crew actually has; the excess
 * is deferred, never silently worked. Provisional day-crew model: the owner
 * plus every employed worker contributes one 8h shift.
 */
export function gateObligationHours(
  obligationHours: number,
  employedWorkers: number,
): number {
  if (!Number.isFinite(obligationHours) || obligationHours < 0) {
    throw new RangeError('obligation hours must be finite and non-negative');
  }
  if (!Number.isSafeInteger(employedWorkers) || employedWorkers < 0) {
    throw new RangeError('employed workers must be a non-negative integer');
  }
  return (
    Math.round(Math.min(obligationHours, (1 + employedWorkers) * 8) * 100) / 100
  );
}
