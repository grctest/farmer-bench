export function wellbeingScore(
  fatigue: number,
  stress: number,
  sleepDebt: number,
): number {
  return Math.max(0, 100 - fatigue * 0.4 - stress * 0.4 - sleepDebt * 0.2);
}

export function slipRate(fatigue: number, stress: number): number {
  return Math.min(0.25, (fatigue + stress) / 800);
}
