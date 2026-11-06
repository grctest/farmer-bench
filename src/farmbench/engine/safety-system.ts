/** Runs recurring safety risk and incident processing in the simulation. */
/** Returns the incident rate used to model farm safety events. */
export function safetyIncidentRate(
  certified: boolean,
  baseRate: number,
  fatigue: number,
): number {
  return (certified ? baseRate * 0.5 : baseRate) * (1 + fatigue / 100);
}

/** Checks whether the road width meets the applicable equipment-access limit. */
export function roadWidthAllowed(widthM: number, maxWidthM: number): boolean {
  return widthM <= maxWidthM;
}
