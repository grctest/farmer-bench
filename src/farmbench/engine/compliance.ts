/** Evaluates filing, licensing, label, and regulatory requirements for farm actions. */
/** Calculates the penalty incurred for filing after the deadline. */
export function filingPenaltyCents(
  daysLate: number,
  dailyPenaltyCents: number,
  capCents: number,
): number {
  return Math.min(capCents, Math.max(0, daysLate) * dailyPenaltyCents);
}
