# Stage 4 — Grade downgrade

Check: Confirm `GRADE_DISCOUNTS` is applied to the settled price of a downgraded lot.

## What works

Yes. `GRADE_DISCOUNTS` (`grade-discounts.ts:21-65`) is forwarded through `market-sale-paths.ts:128-129`; `qualityAdjustedPriceCents` (`:158-166`) reads it and `settledLotPriceCents` calls it at `:215`. `spotQuoteForLot` (`markets.ts:721-791`) uses that price and `sellSpotLot` pays it (`:857-910`). `sample` = 0.15, `processing` = 0.6, `sprout_damaged` = 0.25 (`grade-discounts.ts:45,44,48`).

## What is broken or missing for an AI agent

Specialty-contract downgrades can end with `_downgraded`, absent from the table and therefore priced at the 5% default (`lat.md/marketing-channels#Specialty contracts`), so some downgrades are worth less than the named sample band. No seed-1 cash delta was measured.

## How to fix

Add every emitted downgrade label to `GRADE_DISCOUNTS` or relabel contaminated lots to `sample`, and assert the settled price delta in a counterfactual test.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
