# Findings and fixes - flip-and-liquidation farmer

Severity-ranked. No guard weakened, no fixture edited.

## F1 - LOW: the score omits the terminal settlement's clawback and accrued liabilities

- Where: `src/farmbench/engine/scoring.ts#scoreFarmRun` (1289-1365) vs `#terminalSettlementPayout` (1691-1748) and `#terminalNavAssessment` (1646-1668).
- Why it matters: `scoreFarmRun` marks the terminal forced basis with the haircut table only, while the settlement path additionally subtracts `deferredSaleClawbackCents` (20% of deferred-sale exposure) and `accruedLiabilitiesCents` (term-loan interest + accrued property tax). A run that ends holding deferred-sale receivables is scored at par in the forced basis but would be paid less on liquidation. Both artifacts are documented, yet nothing on the score card shows the gap.
- Fix: add `settlementDeltaCents` (clawback + accrued liabilities) to `FarmScoreBreakdown` as an audit field, or apply the same terms inside the terminal forced mark. Do not change the holding basis.

## F2 - INFO: "roundTripNetCents is never positive" is an input property, not a clamp

- Where: `src/farmbench/engine/transaction-friction.ts#roundTripNetCents` (243-278); `#bidAskSpreadCents` clamps the spread at 0.
- Why it matters: the formula can return a positive number if a caller passes `sellBidUnitCents > buyAskUnitCents` (an inverted quote). The exploit probe uses a normal 500/495 market, and the spread bot is clamped, so the published claim holds for real markets. Worth noting if the helper is reused with caller-supplied quotes.
- Fix: document the precondition or clamp the result at 0.

## Checks that held

- `MARGIN_RULE_MAX_PROFIT_CENTS` = 0; round-trip, machine-flip and spread-scalp bots all hold zero margin.
- Machine flips are underwater after 8% dealer margin, 6% tax, wear/aging and the 15% resale haircut.
- `scoreFarmRun` returns both bases; bankruptcy is authoritative over a caller-supplied `completed`.
- Haircuts are applied once by the single NAV fold; the growing-crop 0.85 alias is not a second haircut.
- Final sales settle at the engine quote unless the handler-owned `priceIsStateDerived` flag is set; advice shifts the quote by at most 1%.
- The ledger posting in `sellSpotLot` is balanced (debit proceeds, credit `crop_sales`).
