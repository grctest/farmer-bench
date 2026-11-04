export function coopEquityValueCents(
  equityCents: number,
  haircutPct: number,
): number {
  return Math.max(0, Math.round(equityCents * (1 - haircutPct)));
}
