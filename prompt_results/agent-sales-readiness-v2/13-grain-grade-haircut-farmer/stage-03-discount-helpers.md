# Stage 3 - Discount helpers

Compare `qualityAdjustedPriceCents`, `gradeDiscountFromPriceCents` and
`GRADE_DISCOUNTS`; do they agree numerically and does either reach a live sale?

## Trace

All three live in `src/farmbench/engine/market-sale-paths.ts`:

- `GRADE_DISCOUNTS` (line 368) is a forward of the one canonical table in
  `src/farmbench/engine/grade-discounts.ts:21`.
- `gradeDiscountRate(grade)` = table row or `DEFAULT_GRADE_DISCOUNT` (line 380).
- `gradeDiscountFromPriceCents(grade, price, qty)` =
  `round(price * qty * rate)` (line 385).
- `qualityAdjustedPriceCents(price, grade)` = `round(price * (1 - rate))`
  (line 398).

Numerically they are consistent: the haircut amount from the first equals
`price*qty - qualityAdjustedPriceCents(price,grade)*qty` (up to rounding).
They read the same table, so they cannot disagree on the rate.

Live callers (searched `src/`):
- `qualityAdjustedPriceCents`: `settledLotPriceCents` (market-sale-paths.ts:562),
  `marketing-contracts.ts:1217`.
- `gradeDiscountFromPriceCents`: `settlementTicketForLot`
  (`elevator.ts:1067`), logistics quote (`tools/registry/logistics.ts:1839`).
- `GRADE_DISCOUNTS`: forwarded by elevator (`CANONICAL_GRADE_DISCOUNTS`),
  consumed by `gradeMultiplier` (market-sale-paths.ts:736), crop-quality
  (`crop-quality.ts:894`), etc.

## Evidence matrix

| Helper | Live caller chain | Reaches cash? | Source | Evidence |
|---|---|---|---|---|
| `qualityAdjustedPriceCents` | settledLotPriceCents -> sell_spot -> sellSpotLot | yes | market-sale-paths.ts:562; markets-tool-sell-spot.ts:607; markets.ts:851 | source-verified |
| `gradeDiscountFromPriceCents` | settlementTicketForLot (dead), logistics quote | via ticket/quote only | elevator.ts:1067; logistics.ts:1839 | source-verified |
| `GRADE_DISCOUNTS` | every rate helper | yes (indirect) | grade-discounts.ts:21 | source-verified |

## Assessment

They agree numerically. Only `qualityAdjustedPriceCents` is on the spot cash path;
`gradeDiscountFromPriceCents` reaches an elevator ticket and a logistics quote.
The alias `gradeDiscountCents` is exported with **different meanings** from
market-sale-paths.ts:394 (returns cents) and elevator.ts:348 (returns the rate).
