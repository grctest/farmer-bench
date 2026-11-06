/** Computes adjustments to machinery costs and performance from calibration. */
/** Computes the financial adjustment associated with equipment calibration. */
export function calibrationAdjustmentCents(
  baseCents: number,
  calibrationFactor: number,
): number {
  return Math.round(baseCents * calibrationFactor);
}

/** Returns the rate penalty applied when equipment is not calibrated. */
export function uncalibratedRatePenalty(
  rateCents: number,
  penaltyRate: number,
): number {
  return Math.round(rateCents * penaltyRate);
}
