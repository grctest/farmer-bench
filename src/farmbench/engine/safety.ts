export function safetyHazardRate(certified: boolean, baseRate: number): number {
  return certified ? baseRate * 0.5 : baseRate;
}

export function roadRestricted(widthM: number, maxWidthM: number): boolean {
  return widthM > maxWidthM;
}
