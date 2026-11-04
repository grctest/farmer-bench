export function calibrationAdjustmentCents(
  baseCents: number,
  calibrationFactor: number,
): number {
  return Math.round(baseCents * calibrationFactor);
}

export function uncalibratedRatePenalty(
  rateCents: number,
  penaltyRate: number,
): number {
  return Math.round(rateCents * penaltyRate);
}
