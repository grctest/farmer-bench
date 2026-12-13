# Stage 8 - Settlement and evidence: does the penalty land in cash, receivables, NAV or standing?

## What the loop needs

Contamination penalties must be evidenced in the books and replayable from state, not just printed.

## Source trace

- **Grade haircut:** embedded in the engine quote (`settledLotPriceCents`, `spotQuoteForLot`) and then in cash via `sellSpotLot` / `settle_elevator`.
- **Residue fine:** once-keyed `fines` debit / `cash` credit and `marketSalePaths.residueFinePosted[fineKey]` (`registry-livestock-sales.ts:835-905`; standalone lab `food-safety-residue-lab.ts:172-227`).
- **Buyer standing:** `counterpartyStanding.livestock_buyer - 10` on failure; `recordBuyerSale` updates standing on successful sales.
- **Violations:** `recordViolation` persists `VIOL-...` rows in `extendedSystems.compliance.violations`, surfaced by `complianceRequirements` and auditable later.
- **NAV:** inventory value and cash both move through the ledger, which `src/farmbench/engine/scoring.ts#computeNav` reads (it also publishes the residue seam at line 578).
- **Replay evidence:** persisted `lot.residueTestResult`, once keys for fines, and `elevator.settlements` for elevator tickets.

## What works

- All four sinks are wired, with idempotent once keys so replay cannot double-fine.
- The failed result persists on the lot and is visible in observation.

## What is broken or missing

- Evidence is complete for the penalty but not for recovery: no record or tool exists to condemn/dispose a failed lot, so a season's inventory report will carry an unsaleable lot to the end with no disposition trail.

## Fix

Add the disposal record from F-15-02 to the persisted state so the season closes cleanly, and include it in `get_financial_report`/observation evidence.
