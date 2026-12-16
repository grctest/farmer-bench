# Stage 4 — Grade downgrade

**Question:** confirm `GRADE_DISCOUNTS` is applied to the settled price of a
downgraded lot.

## What the source shows

- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` prices `sample` at
  0.15 (15% haircut) and `high moisture` at 0.12.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` applies the
  grade through `qualityAdjustedPriceCents` to the market quote, and
  `spotQuoteForLot` feeds `sellSpotLot`.
- The elevator ticket applies `gradeDiscountFromPriceCents` with the same table.
- `worstGrade` resolves a stack of grades to the deepest discount, so sample
  cannot be upgraded by a second label.

## Verdict

**Works.** A sample-grade downgrade is a 15% discount in the price that settles.
No gap.

## Evidence

Source-verified: `engine/grade-discounts.ts#GRADE_DISCOUNTS`,
`engine/market-sale-paths.ts#settledLotPriceCents`,
`#worstGrade`, `engine/elevator.ts#buildSettlementTicket`.
