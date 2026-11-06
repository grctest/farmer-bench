/** Settles cooperative patronage distributions and related member obligations. */
/** Calculates a member?s cooperative patronage distribution from eligible business. */
export function coopPatronageCents(
  netIncomeCents: number,
  patronageRate: number,
): number {
  return Math.max(0, Math.round(netIncomeCents * patronageRate));
}

/** Estimates the member loss caused by cooperative failure. */
export function coopFailureLossCents(equityCents: number): number {
  return equityCents;
}
