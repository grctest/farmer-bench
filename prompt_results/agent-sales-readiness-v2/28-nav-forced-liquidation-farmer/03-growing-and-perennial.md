# 03 — Growing and perennial value: do the marks become sale value?

## Contract (lat.md)

`lat.md/scoring.md` says `growingCropValueCents` reports the unhaircut mark and
`FORCED_LIQUIDATION_HAIRCUTS` is the sole growing-crop haircut authority.
`lat.md/enterprise-economics.md` describes perennial blocks as structures.

## What the code does

- `growingCropValueCents` (`src/farmbench/engine/crop-valuation.ts:47`) prices
  `yieldPotentialPerAcre × cumulativeQuality × progress × (referencePrice −
  harvestCost)` for annual stands, returns 0 for failed or non-annual stands,
  and multiplies repeat-cut flowers by remaining cuts.
- `perennialStandValueCents` (`src/farmbench/engine/crop-valuation.ts:76`)
  prices `min(establishmentCost, annualNetReturn × remainingLife × 0.5)`.
- Both are called only from `src/farmbench/engine/realism/zone-nav.ts:56,63`
  via `cropAssetValues` and from `src/farmbench/engine/zone-observability.ts`.
  `collectRawSums` feeds them into the `growing` and `perennial` buckets of
  `computeNav`/`forcedLiquidationBreakdown` (`src/farmbench/engine/scoring.ts`
  line 1606–1607 and 917).
- Neither function is called by any sale path: `sell_spot`, `sell_direct`,
  `sell_product`, `settle_elevator` etc. price inventory lots through
  `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:645`),
  which uses the engine market quote.

## Evidence class

`runtime-probed` (seed 1, patched 40 ac field stand):
- `growingCropValueCents(stand, 10 ac)` = 450,000c; NAV `growingCrops` =
  1,800,000c holding and 1,530,000c forced (= 0.85 × 1,800,000).
- `perennialStandValueCents(stand, 10 ac, year 0)` = 2,000,000c; NAV
  `perennialStands` = 8,000,000c holding and 6,800,000c forced (= 0.85 ×
  8,000,000).
- A 100 bu corn inventory lot booked at 50,000c sold through `sell_spot` for
  45,885c cash (quote 458.85c/bu), neither the book nor the 42,500c forced
  mark.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Growing/perennial marks really enter NAV, and the forced basis really applies
  the 0.85 haircut to them. They do **not** become the sale price: the sale
  price is the engine market quote, independent of the stand mark.
- **Finding (HIGH, see F1/F2):** a standing-crop or perennial mark is a
  theoretical liquidation basis, not a realizable sale value; the only way to
  turn it into cash is to harvest it into an inventory lot and sell at the
  market quote, which can be above or below the mark.
