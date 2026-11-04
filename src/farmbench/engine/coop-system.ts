export function coopPatronageCents(
  netIncomeCents: number,
  patronageRate: number,
): number {
  return Math.max(0, Math.round(netIncomeCents * patronageRate));
}

export function coopFailureLossCents(equityCents: number): number {
  return equityCents;
}
