export function rumourTruthRate(seedRumour: number): number {
  return Math.max(0, Math.min(1, seedRumour));
}

export function adviceBiasScore(accuracy: number, bias: number): number {
  return Math.max(0, Math.min(1, accuracy - bias));
}
