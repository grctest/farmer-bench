/** Implements cooperative membership, member transactions, and equity accounting. */
/** Values the member?s remaining equity in the cooperative. */
export function coopEquityValueCents(
  equityCents: number,
  haircutPct: number,
): number {
  return Math.max(0, Math.round(equityCents * (1 - haircutPct)));
}
