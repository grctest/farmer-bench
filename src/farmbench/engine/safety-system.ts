/** Runs recurring safety risk and incident processing in the simulation. */
import {
  certifiedRateMultiplier,
  isSafetyCertified,
  safetyHazardRate,
} from './safety.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[engine-support#Engine support utilities#Zone commits and spatial health]]
/**
 * Returns the incident rate used to model farm safety events.
 * Purpose: night injury rolls read one hazard authority; the certified
 * discount comes from `safetyHazardRate` so the published helper is the live
 * base of every incident rate instead of a dead re-export.
 */
export function safetyIncidentRate(
  certified: boolean,
  baseRate: number,
  fatigue: number,
  ppeFactor = 1,
): number {
  return (
    safetyHazardRate(certified, baseRate) *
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
  ppeFactor = 1,
  certified = false,
  hoursThreshold = ERGONOMIC_HOURS_THRESHOLD,
): number {
  if (!Number.isFinite(hoursWorked) || !Number.isFinite(fatigue)) return 0;
  const threshold = Number.isFinite(hoursThreshold)
    ? Math.max(0, hoursThreshold)
    : ERGONOMIC_HOURS_THRESHOLD;
  const extra = Math.max(0, hoursWorked - threshold);
  const mitigation =
    Math.min(1, Math.max(0.2, Number.isFinite(ppeFactor) ? ppeFactor : 1)) *
    certifiedRateMultiplier(certified);
  return Math.min(
    0.002,
    extra * 0.00008 * (1 + Math.max(0, fatigue) / 100) * mitigation,
  );
}

/** State-derived heat, PPE and strain exposure for one worker. */
export function workerStrainExposure(
  state: FarmState,
  workerId: string,
  temperatureC: number,
  ppeFactor: number,
  relativeHumidityPct?: number,
  hoursWorked?: number,
): {
  readonly workerId: string;
  readonly heatFactor: number;
  readonly ppeFactor: number;
  readonly strainRate: number;
  readonly temperatureC: number;
} {
  const worker = state.labour?.workers.find((entry) => entry.id === workerId);
  const hours =
    hoursWorked !== undefined && Number.isFinite(hoursWorked)
      ? Math.max(0, hoursWorked)
      : (worker?.shiftHours ?? 8);
  return {
    workerId,
    temperatureC,
    heatFactor: heatInjuryFactor(temperatureC, relativeHumidityPct),
    ppeFactor,
    strainRate: ergonomicInjuryRate(
      hours,
      worker?.fatigue ?? 0,
      ppeFactor,
      isSafetyCertified(worker?.certifications ?? []),
    ),
  };
}

/** Temperature above which field work adds a heat injury hazard. */
export const HEAT_STRESS_TEMP_C = 32;

/** Cap on the Night heat multiplier so extreme readings stay physically bounded. */
export const HEAT_INJURY_FACTOR_CAP = 1.6;

/**
 * Heat multiplier for the Night injury roll, derived from live weather.
 * Humidity compounds humid heat in the published livestock bands and the
 * factor is capped so an unbounded 60 C reading cannot dominate the roll.
 */
export function heatInjuryFactor(
  tMaxC: number,
  relativeHumidityPct?: number,
): number {
  if (!Number.isFinite(tMaxC)) return 1;
  const excess = Math.max(0, tMaxC - HEAT_STRESS_TEMP_C);
  if (excess <= 0) return 1;
  const humidity = relativeHumidityPct;
  const humidityScale =
    humidity === undefined || !Number.isFinite(humidity)
      ? 1
      : humidity >= 80
        ? 1.5
        : humidity >= 70
          ? 1.25
          : humidity >= 55
            ? 1.1
            : 1;
  return Math.min(HEAT_INJURY_FACTOR_CAP, 1 + excess * 0.08 * humidityScale);
}

/** Checks whether the road width meets the applicable equipment-access limit. */
export function roadWidthAllowed(widthM: number, maxWidthM: number): boolean {
  return widthM <= maxWidthM;
}

/**
 * Road/width closure decision: WONT-WIRE. Farm roads never close for width,
 * weight or frost law: no frost-law calendar, bridge-rating table or permit
 * market exists to price a closure, so over-width moves are reported but
 * never blocked.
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
