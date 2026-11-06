/** Computes household well-being from health, needs, and recurring farm conditions. */
/** Combines household health and needs into a farm well-being measure. */
export function wellbeingScore(
  fatigue: number,
  stress: number,
  sleepDebt: number,
): number {
  return Math.max(0, 100 - fatigue * 0.4 - stress * 0.4 - sleepDebt * 0.2);
}

/** Estimates the rate of slip-related safety incidents under current conditions. */
export function slipRate(fatigue: number, stress: number): number {
  return Math.min(0.25, (fatigue + stress) / 800);
}
