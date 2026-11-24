/**
 * Ancillary and off-farm income as time and liability trade-offs.
 *
 * Every source here consumes owner or worker hours, machine hours or risk, and
 * is bounded by both a published per-phase cap and a season ceiling, so
 * ancillary income can buffer a bad crop year but can never dominate the
 * benchmark. Late custom work damages standing and carries a liability claim;
 * an injured or ill owner stops the off-farm wage along with field work.
 * The helpers here are shared by `record_ancillary_income` and re-exported for
 * API consumers.
 */

/** Phases in which ancillary income is capped. */
export type AncillaryPhase = 'morning' | 'afternoon' | 'evening' | 'night';

/**
 * Published per-phase cap for all ancillary income combined, in cents.
 *
 * The cap is what prevents "quit farming, take the off-farm job" from being a
 * dominant strategy: hours beyond the cap are simply not payable.
 */
const PHASE_CAP_CENTS: Record<AncillaryPhase, number> = {
  morning: 6000,
  afternoon: 9000,
  evening: 4500,
  night: 3000,
};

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

/** Returns the wage paid for off-farm hours; an injured owner earns nothing. */
export function offFarmWageCents(
  offFarmHours: number,
  wageCentsPerHour: number,
  ownerAvailable = true,
): number {
  requireNonNegative(offFarmHours, 'off-farm hours');
  requireNonNegative(wageCentsPerHour, 'wage');
  if (!ownerAvailable) return 0;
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

/** Require non negative. */
function requireNonNegative(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a finite non-negative amount`);
  }
}
