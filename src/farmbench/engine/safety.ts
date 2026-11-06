/** Evaluates safety risks and computes incidents or mitigation effects for farm work. */
/** Calculates the likelihood of a safety hazard under current conditions. */
export function safetyHazardRate(certified: boolean, baseRate: number): number {
  return certified ? baseRate * 0.5 : baseRate;
}

/** Checks whether a road restriction prevents the requested equipment movement. */
export function roadRestricted(widthM: number, maxWidthM: number): boolean {
  return widthM > maxWidthM;
}
