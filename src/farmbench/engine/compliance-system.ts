/** Applies recurring compliance checks and penalties to the simulation state. */
/** Calculates the financial penalty for unresolved compliance failures. */
export function compliancePenaltyCents(
  daysLate: number,
  dailyPenaltyCents: number,
  capCents: number,
): number {
  return Math.min(capCents, Math.max(0, daysLate) * dailyPenaltyCents);
}

/** Checks whether the required filing was completed by its deadline. */
export function filingDeadlineMet(filedDay: number, dueDay: number): boolean {
  return filedDay <= dueDay;
}
