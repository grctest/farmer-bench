/** Collects small shared calculations for contractor fees, grain, and asset values. */
import { resumeConditionsMet } from './scheduler/carry-over.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import { transactionRoundTripLossCents as frictionRoundTripLossCents } from './transaction-friction.ts';
import { upkeepReserve } from './upkeep.ts';
// @lat: [[engine-support#Engine support utilities#Commerce and friction]]
/** Returns the contractor charge rate used for the requested operation. */
export function contractorRate(
  baseCents: number,
  remainingCapacityPct: number,
): number {
  if (remainingCapacityPct <= 0) {
    throw new RangeError('CONTRACTOR_UNAVAILABLE');
  }
  const booked = 1 - remainingCapacityPct / 100;
  const rate = baseCents * (1 + 1.5 * booked ** 2);
  return Math.min(baseCents * 2.5, Math.round(rate));
}

/** Applies grain grade adjustments to the reference sale price. */
export function gradePrice(baseCents: number, discountCents: number): number {
  return Math.max(0, baseCents - discountCents);
}

/** Calculates the cost of drying grain at the configured rate. */
export function dryerCostCents(
  bushels: number,
  rateCentsPerBu: number,
): number {
  return Math.max(0, Math.round(bushels * rateCentsPerBu));
}

/** Estimates the quantity of grain spoiled in storage. */
export function binSpoilage(
  quantity: number,
  days: number,
  ratePerDay: number,
): number {
  return Math.max(0, Math.round(quantity * (1 - (1 - ratePerDay) ** days)));
}

/** Calculates the reduction from market value applied to a machine resale. */
export function resaleHaircutCents(
  valueCents: number,
  haircutRate: number,
): number {
  return Math.max(0, Math.round(valueCents * (1 - haircutRate)));
}

/**
 * Calculates the cash reserve needed for expected equipment upkeep.
 *
 * Thin wrapper over the canonical `upkeepReserve` ledger helper (no
 * behavior change): the reserve leg is authoritative, the debt leg is
 * ignored here.
 */
export function upkeepReserveCents(
  assetValueCents: number,
  rate: number,
): number {
  return upkeepReserve(assetValueCents, rate, false).reserveCents;
}

/**
 * Round-trip loss alias over the canonical friction math.
 *
 * The authoritative implementation lives in `transaction-friction.ts`
 * (chunk 25 owns hauling/friction math): validated finite non-negative
 * inputs, `buy + fees - sell`. This wrapper is the commercial-helpers
 * spelling of that exact function — new callers use either this alias or
 * the friction module directly, never a third copy.
 *
 * Known duplicate (not owned here, do not re-add): an unvalidated
 * `transactionRoundTripLossCents` with identical arithmetic also lives in
 * `operational-rule-helpers.ts`. Canonicalization needs-from-25/27: alias
 * that copy to the friction math (note the throw-on-negative behavior
 * change) and update the stale "identical copy" comment on
 * `spotSaleFrictionCents` in `transaction-friction.ts`. Caller survey
 * 2026-11-12: `tools/registry/markets.ts` already imports the friction
 * copy; `public-engine.ts` re-exports the operational-rule-helpers copy.
 */
export function transactionRoundTripLossCents(
  buyCents: number,
  sellCents: number,
  feesCents: number,
): number {
  return frictionRoundTripLossCents(buyCents, sellCents, feesCents);
}

/**
 * Checks whether a paused work order is eligible to resume.
 *
 * Routes through the published `resumeConditionsMet` gates with a gateless
 * probe order, so the only remaining gate at this call site is the
 * agronomic window itself. An order carrying resume conditions still needs
 * its own observed-conditions check at the resume call site.
 */
export function canResumePausedOrder(windowOpen: boolean): boolean {
  if (!windowOpen) return false;
  const probe = {
    id: 'probe',
    operation: 'till',
    fieldId: 'probe',
    acres: 1,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'paused_weather',
    progressPct: 0,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 1,
    startedTick: null,
    lastProgressTick: null,
    pausedReason: null,
    pausedDay: null,
  } as WorkOrderState;
  return resumeConditionsMet(probe, {
    soilTempC: 20,
    soilMoistureMm: 10,
    windMps: 1,
    rainNextTicks: 0,
  });
}
