/** Calculates lender exposure, collateral limits, and available borrowing capacity. */
/** Calculates the collateral-backed amount available for borrowing. */
export function borrowingBaseCents(
  eligibleReceivablesCents: number,
  inventoryCents: number,
  haircutPct: number,
): number {
  return Math.max(
    0,
    Math.round((eligibleReceivablesCents + inventoryCents) * (1 - haircutPct)),
  );
}

/** Checks whether current farm finances violate a lender covenant. */
export function covenantBreached(
  debtCents: number,
  ebitdaCents: number,
  maxRatio: number,
): boolean {
  if (ebitdaCents <= 0) return debtCents > 0;
  return debtCents / ebitdaCents > maxRatio;
}
