# Stage 5 - Residue holds

## What works (source-verified)

- `apiarySaleBlocked` extends withdrawal to extracted honey: lots stamped via `honeyLotHoldUntilTick` are rejected at sale until `lotHoldActive` clears, and the honey outlet calls `honeyTradeBlocked` before cash or inventory moves.
- A residue violation or heavy smoke taint forces the `processing` grade in `honeyGrade`, so a tainted lot is not sold at a premium grade.
- Treatment withdrawal is tracked on the colony, and `get_bee_treatment_guard` publishes the window.

## Gaps for an agent

- **The food-safety residue read probes a non-existent apiary-level field**: the apiary hold read in `food-safety.ts` (`apiarySaleBlocked`) consults an apiary-level hold that no writer sets (holds are per lot, `honeyLotHoldUntilTick`), so the read can miss a held lot or report a hold that does not exist (High - the prompt's caveat).
- There is no tool to deliberately send a held lot to processing; the hold must expire.

## Fix

Read the per-lot hold from the lot record (the same `lotHoldActive` the sale path uses) and drop the phantom apiary-level field; add a `process_held_honey` route if processing should be allowed during a hold.
