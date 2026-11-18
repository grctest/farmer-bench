/** Runs recurring safety risk and incident processing in the simulation. */
import { applyCertifiedDiscount } from './safety.ts';

// @lat: [[engine-support#Engine support utilities#Zone commits and spatial health]]
/** Returns the incident rate used to model farm safety events. */
export function safetyIncidentRate(
  certified: boolean,
  baseRate: number,
  fatigue: number,
  ppeFactor = 1,
): number {
  return (
    applyCertifiedDiscount(baseRate, certified) *
    (1 + fatigue / 100) *
    Math.min(1, Math.max(0.2, ppeFactor))
  );
}

/** Hours of repetitive field work before strain risk starts accruing. */
export const ERGONOMIC_HOURS_THRESHOLD = 6;

/** Additional strain risk from repetitive work and accumulated fatigue. */
export function ergonomicInjuryRate(
  hoursWorked: number,
  fatigue: number,
): number {
  if (!Number.isFinite(hoursWorked) || !Number.isFinite(fatigue)) return 0;
  const extra = Math.max(0, hoursWorked - ERGONOMIC_HOURS_THRESHOLD);
  return Math.min(0.002, extra * 0.00008 * (1 + Math.max(0, fatigue) / 100));
}

/** Temperature above which field work adds a heat injury hazard. */
export const HEAT_STRESS_TEMP_C = 32;

/** Heat multiplier for the Night injury roll, derived from live weather. */
export function heatInjuryFactor(tMaxC: number): number {
  if (!Number.isFinite(tMaxC)) return 1;
  return 1 + Math.max(0, tMaxC - HEAT_STRESS_TEMP_C) * 0.08;
}

/** Checks whether the road width meets the applicable equipment-access limit. */
export function roadWidthAllowed(widthM: number, maxWidthM: number): boolean {
  return widthM <= maxWidthM;
}

/**
 * Road/width closure decision: WONT-WIRE, recorded with rationale.
 *
 * Farm roads never close for width, weight or frost law in this benchmark:
 * wide and heavy moves always proceed (see evaluateWorkSafety in safety.ts),
 * because no frost-law calendar, bridge-rating table or permit market exists
 * to price a closure against, and a closure gate with no data behind it
 * would be a random tax on wide equipment rather than a decision. The pure
 * width predicate above stays for tooling that wants to report an over-width
 * move, but nothing blocks on it.
 */
export const ROAD_CLOSURE_WONT_WIRE =
  'farm roads never close for width/weight/frost: no frost-law calendar, bridge ratings or permit market exist to price a closure; over-width moves proceed and are reported, never blocked.';

/** Outcome of the (non-)closure decision: always proceed, with the rationale. */
export function roadClosureDecision(): {
  readonly closed: false;
  readonly rationale: string;
} {
  return { closed: false, rationale: ROAD_CLOSURE_WONT_WIRE };
}
