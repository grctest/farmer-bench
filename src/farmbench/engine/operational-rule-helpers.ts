/** Provides shared helpers for operational rules and recovery calculations. */
import { transactionRoundTripLossCents as frictionRoundTripLossCents } from './transaction-friction.ts';

export { wasteCollectionDue } from './waste-system.ts';

// @lat: [[engine-support#Engine support utilities#Rules and calibration]]
/** Ranks paused work orders for automatic resumption. */
export function workOrderResumePriority(priorities: readonly number[]): number {
  return Math.max(...priorities, 0);
}

/** Checks whether a work order can resume without operator intervention. */
export function autoResumeAllowed(
  pausedKind: 'weather' | 'operator',
  windowOpen: boolean,
): boolean {
  return pausedKind === 'weather' && windowOpen;
}

/** Calculates value lost to fees and price movement in a round-trip transaction. */
export function transactionRoundTripLossCents(
  buyCents: number,
  sellCents: number,
  feesCents: number,
): number {
  return frictionRoundTripLossCents(buyCents, sellCents, feesCents);
}

/** Checks whether the current disruption qualifies for force-majeure relief. */
export function forceMajeureGranted(
  trafficabilityZeroTicks: number,
  windowTicks: number,
  filed: boolean,
): boolean {
  return filed && trafficabilityZeroTicks >= windowTicks;
}

/** Published standing hit applied when a forced treatment condemns stored honey. */
export const FORCED_TREATMENT_STANDING_HIT = 5;

/** Returns honey kilograms condemned by a forced treatment with supers on. */
export function forcedTreatmentCondemnedKg(
  storedHoneyKg: number,
  supersOn: boolean,
): number {
  if (!Number.isFinite(storedHoneyKg) || storedHoneyKg < 0) {
    throw new RangeError('stored honey must be finite and non-negative');
  }
  return forcedTreatmentCondemnsLot(supersOn) ? storedHoneyKg : 0;
}

/** Returns the published standing hit for a forced treatment condemnation. */
export function forcedTreatmentStandingHit(): number {
  return FORCED_TREATMENT_STANDING_HIT;
}

/** Feed-tick accounting: eta ticks until the ordered feed delivery morning. */
export function beeFeedOrderEtaTicks(
  orderedTick: number,
  currentTick: number,
  deliveryLagTicks: number,
): number {
  if (
    !Number.isSafeInteger(orderedTick) ||
    !Number.isSafeInteger(currentTick) ||
    !Number.isSafeInteger(deliveryLagTicks) ||
    deliveryLagTicks < 1
  ) {
    throw new RangeError('feed order eta arguments are invalid');
  }
  if (currentTick < orderedTick) {
    throw new RangeError('current tick precedes the order tick');
  }
  return Math.max(0, orderedTick + deliveryLagTicks - currentTick);
}

/** Feed ticks remaining before a colony's reserve runs out at the daily rate. */
export function beeFeedTicksRemaining(
  reserveKg: number,
  dailyFeedKg: number,
): number {
  if (!Number.isFinite(reserveKg) || reserveKg < 0) {
    throw new RangeError('reserve must be finite and non-negative');
  }
  if (!Number.isFinite(dailyFeedKg) || dailyFeedKg < 0) {
    throw new RangeError('daily feed must be finite and non-negative');
  }
  if (dailyFeedKg === 0) {
    return Number.POSITIVE_INFINITY;
  }
  return Math.floor(reserveKg / dailyFeedKg);
}
/** Checks whether a mandatory treatment makes a stored lot unsaleable. */
export function forcedTreatmentCondemnsLot(supersOn: boolean): boolean {
  return supersOn;
}
