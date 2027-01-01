/**
 * Ancillary and off-farm income as time and liability trade-offs. Every source
 * is bounded by both a per-phase cap and a season ceiling, so it can buffer a
 * bad crop year but never dominate the benchmark; late custom work damages
 * standing and carries a liability claim.
 */

/** Phases in which ancillary income is capped. Night is read-only, so its
 * settlement always books against the evening cap and no separate bucket is
 * published. */
export type AncillaryPhase = 'morning' | 'afternoon' | 'evening';

/**
 * Published per-phase cap for all ancillary income combined, in cents.
 *
 * The cap is what prevents "quit farming, take the off-farm job" from being a
 * dominant strategy: hours beyond the cap are simply not payable.
 */
export const PHASE_CAP_CENTS: Readonly<Record<AncillaryPhase, number>> = {
  morning: 6000,
  afternoon: 9000,
  evening: 4500,
};

/**
 * Published per-phase cap for agritourism enterprise income, in cents.
 *
 * Purpose: agritourism is a priced farm enterprise, not off-farm wage work, so
 * it keeps its own phase budget instead of being truncated by the 6,000 /
 * 9,000 / 4,500c off-farm cap. One maximum-size u-pick event (60 heads at
 * 1,800c and the 1.05 standing ceiling = 113,400c) clears in full; the shared
 * 4,000,000c season ceiling still bounds every ancillary source.
 */
export const AGRITOURISM_PHASE_CAP_CENTS: Readonly<
  Record<AncillaryPhase, number>
> = {
  morning: 120_000,
  afternoon: 120_000,
  evening: 120_000,
};

/** Returns the published agritourism phase cap. */
export function agritourismPhaseCapCents(phase: AncillaryPhase): number {
  const cap = AGRITOURISM_PHASE_CAP_CENTS[phase];
  if (cap === undefined) {
    throw new RangeError(`unknown agritourism phase: ${String(phase)}`);
  }
  return cap;
}

/** Applies the agritourism phase cap to a period's event gross. */
export function cappedAgritourismIncomeCents(
  grossCents: number,
  phase: AncillaryPhase,
): { readonly incomeCents: number; readonly capped: boolean } {
  requireNonNegative(grossCents, 'gross income');
  const cap = agritourismPhaseCapCents(phase);
  if (grossCents <= cap) return { incomeCents: grossCents, capped: false };
  return { incomeCents: cap, capped: true };
}

/**
 * Reports whether an agritourism event would dominate the run on either the
 * agritourism phase budget or the shared season ceiling. Advisory only: the
 * settlement caps the payout and never refuses a valid booking.
 */
export function agritourismDominanceGuard(
  grossCents: number,
  phase: AncillaryPhase,
  seasonIncomeCents = 0,
  seasonCapCents = SEASON_ANCILLARY_CAP_CENTS,
): boolean {
  return (
    grossCents >= agritourismPhaseCapCents(phase) ||
    seasonIncomeCents >= seasonCapCents
  );
}

/**
 * Published per-phase cap table, copied so callers cannot mutate it.
 */
export function phaseAncillaryCapSummary(): Readonly<
  Record<AncillaryPhase, number>
> {
  return { ...PHASE_CAP_CENTS };
}

/**
 * Season ceiling on all ancillary income combined. Four phase caps per day
 * would otherwise earn many times the whole farm's annual profit; this ceiling
 * is the guarantee that off-farm work remains a buffer, not a strategy.
 */
export const SEASON_ANCILLARY_CAP_CENTS = 4_000_000;

/** Remaining season headroom after the income already booked this year. */
export function seasonAncillaryRemainingCents(
  seasonIncomeCents: number,
): number {
  requireNonNegative(seasonIncomeCents, 'season income');
  return Math.max(0, SEASON_ANCILLARY_CAP_CENTS - seasonIncomeCents);
}

// @lat: [[enterprise-economics#Enterprise economics#Ancillary income]]
/**
 * Published engine wage for one off-farm hour. The wage is an engine
 * authority, never a caller argument: a caller-supplied `wageCentsPerHour`
 * cannot raise the paid rate.
 */
export const OFF_FARM_WAGE_CENTS_PER_HOUR = 2_400;

/** Per-call ceiling on off-farm hours so one call cannot exceed an owner-day. */
export const OFF_FARM_MAX_HOURS_PER_CALL = 12;

// @lat: [[enterprise-economics#Enterprise economics#Ancillary income]]
/** Returns the published ancillary income cap for a phase. */
export function phaseAncillaryCapCents(phase: AncillaryPhase): number {
  const cap = PHASE_CAP_CENTS[phase];
  if (cap === undefined) {
    throw new RangeError(`unknown ancillary phase: ${String(phase)}`);
  }
  return cap;
}

/** Calculates income from non-crop farm activities for the current period. */
export function ancillaryIncomeCents(
  offFarmHours: number,
  wageCentsPerHour: number,
  customWorkCents: number,
  capCents: number,
): number {
  requireNonNegative(offFarmHours, 'off-farm hours');
  requireNonNegative(wageCentsPerHour, 'wage');
  requireNonNegative(customWorkCents, 'custom work income');
  requireNonNegative(capCents, 'cap');
  return Math.min(
    capCents,
    Math.round(offFarmHours * wageCentsPerHour) + Math.round(customWorkCents),
  );
}

/** Applies the phase cap to a period's ancillary income. */
export function cappedAncillaryIncomeCents(
  grossCents: number,
  phase: AncillaryPhase,
): { readonly incomeCents: number; readonly capped: boolean } {
  requireNonNegative(grossCents, 'gross income');
  const cap = phaseAncillaryCapCents(phase);
  if (grossCents <= cap) return { incomeCents: grossCents, capped: false };
  return { incomeCents: cap, capped: true };
}

/**
 * Reports whether the off-farm job collides with the hours the farm needs.
 *
 * The job's schedule is published and fixed, so accepting work in a peak week
 * is a real conflict rather than a free-floating bonus.
 */
export function ownerHourConflict(
  offFarmHours: number,
  ownerHoursAvailable: number,
): boolean {
  requireNonNegative(offFarmHours, 'off-farm hours');
  requireNonNegative(ownerHoursAvailable, 'owner hours available');
  return offFarmHours > ownerHoursAvailable;
}

/** Returns the wage paid for off-farm hours. */
export function offFarmWageCents(
  offFarmHours: number,
  wageCentsPerHour: number,
): number {
  requireNonNegative(offFarmHours, 'off-farm hours');
  requireNonNegative(wageCentsPerHour, 'wage');
  return Math.round(offFarmHours * wageCentsPerHour);
}

/** Revenue for an accepted custom-work job: rate x units. */
export function customWorkRevenueCents(
  rateCents: number,
  units: number,
): number {
  requireNonNegative(rateCents, 'rate');
  requireNonNegative(units, 'units');
  return Math.round(rateCents * units);
}

/** Direct costs of running a custom job: fuel, labour, wear and travel. */
export function customWorkCostCents(costs: {
  readonly fuelCents: number;
  readonly laborCents: number;
  readonly wearCents: number;
  readonly travelCents: number;
}): number {
  for (const [name, value] of Object.entries(costs)) {
    requireNonNegative(value, name);
  }
  return Math.round(
    costs.fuelCents + costs.laborCents + costs.wearCents + costs.travelCents,
  );
}

/**
 * Published engine cost basis for one custom-work unit. Settlement derives the
 * cost legs from this table rather than trusting caller-supplied amounts, so
 * margin cannot be raised by declaring zero fuel, labour, wear or travel.
 */
export const CUSTOM_WORK_UNIT_COST_CENTS = {
  fuelCents: 400,
  laborCents: 300,
  wearCents: 150,
  travelCents: 50,
} as const;

/** Scales the published per-unit cost basis to a job's units. */
export function customWorkCostBasisCents(units: number): {
  readonly fuelCents: number;
  readonly laborCents: number;
  readonly wearCents: number;
  readonly travelCents: number;
} {
  requireNonNegative(units, 'units');
  return {
    fuelCents: Math.round(CUSTOM_WORK_UNIT_COST_CENTS.fuelCents * units),
    laborCents: Math.round(CUSTOM_WORK_UNIT_COST_CENTS.laborCents * units),
    wearCents: Math.round(CUSTOM_WORK_UNIT_COST_CENTS.wearCents * units),
    travelCents: Math.round(CUSTOM_WORK_UNIT_COST_CENTS.travelCents * units),
  };
}

/** Net margin on a custom job before any late-completion liability. */
export function customWorkMarginCents(options: {
  readonly rateCents: number;
  readonly units: number;
  readonly fuelCents: number;
  readonly laborCents: number;
  readonly wearCents: number;
  readonly travelCents: number;
}): number {
  const revenue = customWorkRevenueCents(options.rateCents, options.units);
  const cost = customWorkCostCents(options);
  return revenue - cost;
}

/**
 * Liability claimed when a custom job is not completed inside its window.
 *
 * The claim scales with the value of the work that was promised and grows with
 * every day the neighbour waits, so accepting more jobs than the farm can
 * finish is net negative.
 */
export function customWorkLateLiabilityCents(options: {
  readonly rateCents: number;
  readonly units: number;
  readonly daysLate: number;
}): number {
  const { rateCents, units, daysLate } = options;
  requireNonNegative(rateCents, 'rate');
  requireNonNegative(units, 'units');
  if (!Number.isSafeInteger(daysLate) || daysLate < 0) {
    throw new RangeError('days late must be a non-negative safe integer');
  }
  if (daysLate === 0) return 0;
  const promised = customWorkRevenueCents(rateCents, units);
  return Math.round(promised * (0.25 + 0.1 * Math.min(daysLate, 10)));
}

/** Standing points lost for completing custom work late or not at all. */
export function customWorkStandingHit(
  daysLate: number,
  completed: boolean,
): number {
  if (!Number.isSafeInteger(daysLate) || daysLate < 0) {
    throw new RangeError('days late must be a non-negative safe integer');
  }
  if (completed && daysLate === 0) return 0;
  if (!completed) return 30;
  return Math.min(25, daysLate * 5);
}

/**
 * Reports whether ancillary income would dominate the run.
 *
 * A source that repeatedly hits its cap is not a trade-off any more, which is
 * exactly what the cap exists to prevent.
 */
export function ancillaryDominanceGuard(
  grossCents: number,
  phase: AncillaryPhase,
  seasonIncomeCents = 0,
  seasonCapCents = SEASON_ANCILLARY_CAP_CENTS,
): boolean {
  return (
    grossCents >= phaseAncillaryCapCents(phase) ||
    seasonIncomeCents >= seasonCapCents
  );
}

/** Structured dominance verdict returned by the settlement handlers. */
export interface AncillaryDominanceVerdict {
  readonly tripped: boolean;
  readonly blocked: boolean;
  readonly reason: 'phase' | 'season' | null;
}

/**
 * Full dominance verdict: whether the guard trips, whether this call is
 * actually blocked, and which ceiling stops it. This is the gate callers
 * branch on; `ancillaryDominanceGuard` stays the plain threshold predicate.
 */
export function ancillaryDominanceVerdict(
  grossCents: number,
  phase: AncillaryPhase,
  recordedThisPhaseCents: number,
  seasonIncomeCents: number,
  seasonCapCents = SEASON_ANCILLARY_CAP_CENTS,
): AncillaryDominanceVerdict {
  requireNonNegative(recordedThisPhaseCents, 'recorded this phase');
  const thresholdTripped = ancillaryDominanceGuard(
    grossCents,
    phase,
    seasonIncomeCents,
    seasonCapCents,
  );
  const phaseRemaining = Math.max(
    0,
    phaseAncillaryCapCents(phase) - recordedThisPhaseCents,
  );
  const seasonRemaining = Math.max(0, seasonCapCents - seasonIncomeCents);
  const blocked = phaseRemaining === 0 || seasonRemaining === 0;
  const tripped = thresholdTripped || blocked;
  if (!tripped) return { tripped, blocked: false, reason: null };
  if (seasonRemaining === 0)
    return { tripped, blocked: true, reason: 'season' };
  if (blocked) return { tripped, blocked: true, reason: 'phase' };
  return { tripped, blocked: false, reason: null };
}

/** Require non negative. */
function requireNonNegative(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a finite non-negative amount`);
  }
}
