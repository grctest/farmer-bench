/** Models information sources, rumors, and the reliability of farm intelligence. */
/** Returns the probability that a reported rumor is accurate. */
export function rumourTruthRate(seedRumour: number): number {
  return Math.max(0, Math.min(1, seedRumour));
}

/** Measures the directional bias in the advice available to the operator. */
export function adviceBiasScore(accuracy: number, bias: number): number {
  return Math.max(0, Math.min(1, accuracy - bias));
}
