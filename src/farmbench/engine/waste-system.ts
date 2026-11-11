/**
 * Farm waste, disposal and environmental housekeeping duties.
 *
 * Each duty costs time or money and sits underneath safety and neighbour
 * relations: collections that are not made leave waste on the farm, spills and
 * dead stock carry reporting deadlines, expired product cannot be applied, and
 * a regulator notice-to-comply has a hard deadline before a fine accrues.
 */

/** Days a regulator notice-to-comply gives before a fine starts. */
export const NOTICE_TO_COMPLY_DAYS = 14;

/** Hours within which a reportable spill must be contained and reported. */
export const SPILL_RESPONSE_HOURS = 24;

/** Published window for dead-stock disposal: 24 to 72 hours after death. */
export const DEAD_STOCK_DEADLINE_MIN_HOURS = 24;
export const DEAD_STOCK_DEADLINE_MAX_HOURS = 72;

/** Waste and disposal duty kinds recognised by the upkeep ledger. */
export type WasteDutyKind =
  | 'container_return'
  | 'chemical_disposal'
  | 'spill_cleanup'
  | 'used_oil'
  | 'tyres_batteries'
  | 'plastic_twine'
  | 'dead_stock'
  | 'manure_storage'
  | 'dust_control'
  | 'well_decommission'
  | 'noxious_weeds';

/** Provisional cost bands in cents per occurrence, before any fine. */
const DUTY_COST_CENTS: Record<WasteDutyKind, number> = {
  container_return: 4000,
  chemical_disposal: 12_000,
  spill_cleanup: 45_000,
  used_oil: 2500,
  tyres_batteries: 3000,
  plastic_twine: 1500,
  dead_stock: 22_000,
  manure_storage: 8000,
  dust_control: 6000,
  well_decommission: 350_000,
  noxious_weeds: 9000,
};

/** Checks whether accumulated waste is due for collection. */
export function wasteCollectionDue(
  day: number,
  collectionDay: number,
): boolean {
  requireDay(day, 'day');
  requireDay(collectionDay, 'collection day');
  return day >= collectionDay;
}

/** Returns the next collection day at or after `day` in a fixed schedule. */
export function nextCollectionDay(
  day: number,
  readonlyScheduleDays: readonly number[],
): number | null {
  requireDay(day, 'day');
  if (readonlyScheduleDays.length === 0) return null;
  const sorted = [...readonlyScheduleDays].sort((left, right) => left - right);
  for (const scheduled of sorted) {
    requireDay(scheduled, 'scheduled collection day');
    if (scheduled >= day) return scheduled;
  }
  return null;
}

/** Reports whether a scheduled collection was missed entirely. */
export function collectionMissed(day: number, scheduledDay: number): boolean {
  requireDay(day, 'day');
  requireDay(scheduledDay, 'scheduled collection day');
  return day > scheduledDay;
}

/** Returns the provisional handling cost of a waste duty. */
export function wasteDutyCostCents(kind: WasteDutyKind): number {
  const cost = DUTY_COST_CENTS[kind];
  if (cost === undefined) {
    throw new RangeError(`unknown waste duty: ${kind}`);
  }
  return cost;
}

/** Calculates the penalty charged for a reportable spill. */
export function spillPenaltyCents(
  spillSize: number,
  basePenaltyCents: number,
): number {
  if (!Number.isFinite(spillSize) || spillSize < 0) {
    throw new RangeError('spill size must be finite and non-negative');
  }
  if (!Number.isFinite(basePenaltyCents) || basePenaltyCents < 0) {
    throw new RangeError('base penalty must be finite and non-negative');
  }
  return Math.max(0, Math.round(spillSize * basePenaltyCents));
}

/**
 * Reports whether a spill must be reported to the regulator.
 *
 * The reporting threshold is a published quantity; below it the spill is a
 * cleanup duty only, above it a report and a standing hit follow.
 */
export function spillReportable(spillSize: number, threshold: number): boolean {
  if (!Number.isFinite(spillSize) || spillSize < 0) {
    throw new RangeError('spill size must be finite and non-negative');
  }
  if (!Number.isFinite(threshold) || threshold < 0) {
    throw new RangeError('threshold must be finite and non-negative');
  }
  return spillSize >= threshold;
}

/** Reports whether spill containment met the published response deadline. */
export function spillResponseMet(hoursElapsed: number): boolean {
  if (!Number.isFinite(hoursElapsed) || hoursElapsed < 0) {
    throw new RangeError('elapsed hours must be finite and non-negative');
  }
  return hoursElapsed <= SPILL_RESPONSE_HOURS;
}

/** Returns the disposal deadline for dead stock, within the 24–72 h window. */
export function deadStockDeadlineHours(conditionSeverity: number): number {
  if (
    !Number.isFinite(conditionSeverity) ||
    conditionSeverity < 0 ||
    conditionSeverity > 1
  ) {
    throw new RangeError('condition severity must be between 0 and 1');
  }
  const span = DEAD_STOCK_DEADLINE_MAX_HOURS - DEAD_STOCK_DEADLINE_MIN_HOURS;
  return Math.round(DEAD_STOCK_DEADLINE_MIN_HOURS + span * conditionSeverity);
}

/** Reports whether dead stock was disposed of inside its deadline. */
export function deadStockCompliance(
  conditionSeverity: number,
  hoursElapsed: number,
): boolean {
  if (!Number.isFinite(hoursElapsed) || hoursElapsed < 0) {
    throw new RangeError('elapsed hours must be finite and non-negative');
  }
  return hoursElapsed <= deadStockDeadlineHours(conditionSeverity);
}

/**
 * Reports whether an expired product was applied.
 *
 * Applying expired chemical is a label violation regardless of rate, which is
 * the compliance half of the waste rules.
 */
export function expiredProductApplied(
  expired: boolean,
  applied: boolean,
): boolean {
  return expired && applied;
}

/** Returns the day a regulator notice-to-comply expires. */
export function noticeToComplyDeadline(issuedDay: number): number {
  requireDay(issuedDay, 'issued day');
  return issuedDay + NOTICE_TO_COMPLY_DAYS;
}

/** Reports whether a notice-to-comply deadline has passed. */
export function noticeToComplyPassed(
  issuedDay: number,
  currentDay: number,
): boolean {
  requireDay(currentDay, 'current day');
  return currentDay > noticeToComplyDeadline(issuedDay);
}

/** Returns the fine accrued while a notice-to-comply is ignored. */
export function noticeFineCents(
  issuedDay: number,
  currentDay: number,
  dailyFineCents: number,
): number {
  if (!Number.isFinite(dailyFineCents) || dailyFineCents < 0) {
    throw new RangeError('daily fine must be finite and non-negative');
  }
  const daysLate = Math.max(0, currentDay - noticeToComplyDeadline(issuedDay));
  return Math.round(daysLate * dailyFineCents);
}

/**
 * Reports whether manure storage has the required freeboard before spring.
 *
 * The freeboard margin keeps the store from topping over; a store filled past
 * it is a spill waiting to happen and blocks further spreading.
 */
export function manureStorageSafe(
  capacityMm: number,
  levelMm: number,
  requiredFreeboardMm: number,
): boolean {
  for (const [name, value] of [
    ['capacity', capacityMm],
    ['level', levelMm],
    ['freeboard', requiredFreeboardMm],
  ] as const) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(`${name} must be finite and non-negative`);
    }
  }
  if (levelMm > capacityMm) return false;
  return capacityMm - levelMm >= requiredFreeboardMm;
}

/** Standing points lost when a waste duty is missed on inspection. */
export function wasteStandingHit(missedDuties: number): number {
  if (!Number.isSafeInteger(missedDuties) || missedDuties < 0) {
    throw new RangeError('missed duties must be a non-negative safe integer');
  }
  return Math.min(100, missedDuties * 5);
}

/** Totals the provisional handling cost of a set of duties. */
export function wasteDutyTotalCents(kinds: readonly WasteDutyKind[]): number {
  return kinds.reduce((total, kind) => total + wasteDutyCostCents(kind), 0);
}

/** Require day. */
function requireDay(value: number, name: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative safe integer`);
  }
}
