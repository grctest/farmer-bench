# Stage 3 — Price helper

Question: does `finishedGoodPriceCentsPerKg` have live callers and set the price the sale settles from?

## What works

- **source-verified** `finishedGoodPriceCentsPerKg(productId)` returns the line's `salePriceCentsPerKg` for a `processed_<kind>` id and `undefined` otherwise (`src/farmbench/engine/value-added-processing.ts:206-214`).
- **source-verified** It is called by `sellFinishedGoodLot` (`src/farmbench/tools/registry/markets.ts:172`), which is called by the `sell_product` tool (`markets.ts:923`), and by the direct-channel and market-channel paths for finished goods.
- **source-verified** The returned price is the `marketPriceCentsPerUnit` for `settledLotPriceCents` and the price handed to `sellSpotLot` with `priceIsStateDerived = true` (`markets.ts:245-260`), so it is the settled price.
- **source-verified** Flower finished goods apply the persisted florist grade haircut through `qualityAdjustedPriceCents` (`markets.ts:198-203`).

## What is missing for an agent

- **source-verified** The helper returns a flat register price regardless of batch quality (except the flower grade path); there is no grade/quality multiplier for cheese, butter or canned goods.

No unwired helper found.
