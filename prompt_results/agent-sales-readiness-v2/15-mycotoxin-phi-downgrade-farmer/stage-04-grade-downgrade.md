# Stage 4 - Grade downgrade

Confirm `GRADE_DISCOUNTS` is applied to the settled price of a downgraded lot.

## Trace

`settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:474`)
resolves the effective grade before pricing:

- DON >= 50 -> `sample`; malting with germination < 95 -> `feed`;
  bruise >= 25 -> `sample`; bruise >= 10 -> `US No. 2`; severe moisture ->
  `sample` (`:481-520`).
- `cropQualityRefusal` can cap further or refuse to zero (`:524-548`).
- The grade is priced by `qualityAdjustedPriceCents(marketPrice, grade)`
  (`:562-565`), which reads `GRADE_DISCOUNTS`
  (`src/farmbench/engine/grade-discounts.ts:21`).
- That price flows to `sell_spot` (`markets-tool-sell-spot.ts:607`) and cash
  (`markets.ts:950-979`).

For `sample` the rate is 0.15, so a downgraded lot pays 85% of the quote before
counterparty terms and docks.

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Grade resolution | DON/bruise/germ/moisture | market-sale-paths.ts:481-520 | source-verified |
| Refusal matrix | `cropQualityRefusal` | market-sale-paths.ts:524-548 | source-verified |
| Discount applied | `qualityAdjustedPriceCents` | market-sale-paths.ts:562 | source-verified |
| Table | `GRADE_DISCOUNTS` (sample 0.15) | grade-discounts.ts:21-65 | source-verified |
| Cash | sellSpotLot | markets.ts:950-979 | source-verified |

## Assessment

Yes - the downgrade reaches the settled price and cash. Correctly wired.
