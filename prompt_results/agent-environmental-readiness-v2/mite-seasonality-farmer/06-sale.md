# Stage 6 - Sale

## What works (source-verified)

- A withdrawal hold blocks honey sale (`honeyTradeBlocked` / `lotHoldActive` / `apiarySaleBlocked`), and clean honey settles through the buyer channel gate with grade multipliers.
- The hold stamp is per lot (`honeyLotHoldUntilTick`), and the sale path re-checks at sale time.
- Residue violations force the processing grade in `honeyGrade`.

## Gaps for an agent

- The food-safety residue read consults a phantom apiary-level hold instead of the per-lot stamp (High, cross-listed from the honey-storage audit H2) - so the read can miss a held lot even though the sale gate still blocks it.
- The withdrawal end day is not on the lot card (Low).

## Fix

Read `lotHoldActive(lot)` in `apiarySaleBlocked` and delete the non-existent apiary-level field; show the hold end day on the lot.
