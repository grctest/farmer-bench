export function safetyIncidentRate(
  certified: boolean,
  baseRate: number,
  fatigue: number,
): number {
  return (certified ? baseRate * 0.5 : baseRate) * (1 + fatigue / 100);
}

export function roadWidthAllowed(widthM: number, maxWidthM: number): boolean {
  return widthM <= maxWidthM;
}
