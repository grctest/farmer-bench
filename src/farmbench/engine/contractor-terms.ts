/**
 * Published contractor booking terms, dependency-free so the capacity engine
 * and the Night settlement share one 25% forfeiture authority without an
 * initialization cycle.
 */

/** Forfeiture share on a locked contractor booking that is cancelled or lapses. */
export const CONTRACTOR_CANCELLATION_PCT = 0.25;

/** Contractor standing posted when a booked job is honoured and settled. */
export const CONTRACTOR_BOOKING_SETTLE_STANDING = 2;

/** Contractor standing lost when a locked booking is cancelled or lapses. */
export const CONTRACTOR_BOOKING_CANCEL_STANDING = -3;

/** Forfeiture cents on a locked booking, priced once from its locked cost. */
export function contractorForfeitureCents(
  lockedCostCents: number,
): number {
  if (!Number.isFinite(lockedCostCents) || lockedCostCents < 0) {
    throw new RangeError('locked cost must be a finite non-negative amount');
  }
  return Math.round(lockedCostCents * CONTRACTOR_CANCELLATION_PCT);
}
