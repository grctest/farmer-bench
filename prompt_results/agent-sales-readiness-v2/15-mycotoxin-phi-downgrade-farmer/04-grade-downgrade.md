# Stage 4 - Grade downgrade: is `GRADE_DISCOUNTS` applied to the settled price?

## What the loop needs

A downgraded grade (sample from PHI/mycotoxin, heat damaged, sprouted, light test weight) must reduce the cash the buyer pays, not just the label.

## Source trace

- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` is the single table (`sample` 0.15, `high moisture` 0.12, `heat_damaged` 0.3, `feed` 0.12, `US No. 3` 0.05, ...), forwarded as `CANONICAL_GRADE_DISCOUNTS` by `src/farmbench/engine/elevator.ts` and as `GRADE_DISCOUNTS` by `src/farmbench/engine/market-sale-paths.ts`.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` applies the grade-adjusted quote; `src/farmbench/engine/markets.ts#spotQuoteForLot` builds the authoritative quote from `effectiveGradeForLot` and `settledLotPriceCents`.
- `src/farmbench/engine/markets.ts#sellSpotLot` validates the price against the quote: caller prices never settle (lines 1031-1038), and a `sample` grade always settles at the engine quote.
- `settle_elevator` (`src/farmbench/tools/registry/logistics.ts`) prices the settled lot through `settledLotPriceCents` (lines 1754-1791) and prints the grade haircut as a ticket line (`gradeDiscountFromPriceCents`, `ticketGradeDiscountCents` in `elevator.ts:1185`).

## What works

- One table is shared by every outlet; a downgrade always cuts payable cash. There is no second discount table to drift.
- Caller-supplied prices are rejected or ignored (`ignoredArgs` includes `priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu` in `settle_elevator`).

## What is broken or missing

- No defect in the table application. The only gap is context: the agent sees the grade but not the exact cents the haircut will cost until the sale result (`gradeDiscountCents` / `canonicalGradeHaircutCents` are result fields). A pre-sale quote with the haircut would close that.

## Fix

Add the grade-adjusted quote and expected haircut cents to the saleable-lot observation (same helper `settledLotPriceCents`).
