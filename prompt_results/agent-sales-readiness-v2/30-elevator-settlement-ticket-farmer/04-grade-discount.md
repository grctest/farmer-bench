# Stage 4 — Grade discount

Question: does `gradeDiscountFromPriceCents` agree numerically with the discount applied by the
live ticket path?

## What works

- **source-verified** `gradeDiscountFromPriceCents(grade, price, quantity)` =
  `round(price * quantity * gradeDiscountRate(grade))` (`src/farmbench/engine/market-sale-paths.ts:384-390`), using the canonical `GRADE_DISCOUNTS` object (`grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS`).
- **source-verified** It is on the live ticket path: `settle_elevator` computes
  `canonicalGradeHaircutCents` with it from the raw quote and the post-mixing grade
  (`logistics.ts:1879-1884`) and publishes it beside the printed `gradeDiscountCents`
  (`logistics.ts:2105-2106`).
- **source-verified** The price itself is grade-adjusted through `settledLotPriceCents` with the same
  `effectiveGrade` (`logistics.ts:1785`), so the canonical table drives both the price and the
  published haircut.
- **source-verified** `_downgraded` grades are deliberately absent from the table and fall through
  `DEFAULT_GRADE_DISCOUNT` 5% (`elevator.ts` comment at the `CANONICAL_GRADE_DISCOUNTS` re-export).

## What is broken

- **source-verified** The printed `gradeDiscountCents` is not the canonical haircut: it is derived as
  `ticketGross - shrink - round(paidBu * priceBeforeCertification)` (`logistics.ts:1885-1896`),
  which folds in whatever settled-value and quality factors changed the price. The two numbers can
  differ while both are labelled a grade discount, so the agent sees two different "discounts" on one
  ticket.

Fix: label the derived line `price_vs_raw_quote` and keep `gradeDiscountCents` reserved for the
canonical table value, or reconcile and explain the delta.
