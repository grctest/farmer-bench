export function compliancePenaltyCents(
  daysLate: number,
  dailyPenaltyCents: number,
  capCents: number,
): number {
  return Math.min(capCents, Math.max(0, daysLate) * dailyPenaltyCents);
}

export function filingDeadlineMet(filedDay: number, dueDay: number): boolean {
  return filedDay <= dueDay;
}
