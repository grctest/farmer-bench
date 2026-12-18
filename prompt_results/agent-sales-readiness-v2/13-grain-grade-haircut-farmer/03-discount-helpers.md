# Stage 3 — Discount helpers

**Question:** compare `qualityAdjustedPriceCents`, `gradeDiscountFromPriceCents` and
`GRADE_DISCOUNTS`; do they agree numerically and does either reach a live sale?

## What the design docs say

- `lat.md/events-markets.md#Markets and prices` (lines 9–15): the grade-adjusted quote is
  the authoritative settlement price.
- `lat.md/enterprise-economics.md#Chains and sale paths` (lines 39–41): `GRADE_DISCOUNTS`
  comes from the canonical `grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` table.

## What the code shows

- Table: `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (lines 15–67) is a plain
  object literal; `#CANONICAL_GRADE_DISCOUNTS` (line 84) is the same object;
  `#DEFAULT_GRADE_DISCOUNT` = 0.05 (line 75).
- `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` (line 367) forwards the
  canonical object; `src/farmbench/engine/elevator.ts#CANONICAL_GRADE_DISCOUNTS` (line
  319) forwards it again. Identity holds by construction.
- `market-sale-paths.ts#qualityAdjustedPriceCents(price, grade)` (lines 397–405) =
  `max(0, round(price × (1 − rate)))` per unit.
- `market-sale-paths.ts#gradeDiscountFromPriceCents(grade, price, qty)` (lines 384–390) =
  `round(price × qty × rate)`, i.e. total cents. Note the argument order is the reverse of
  the sibling helper.
- Live callers (grep over `src/`):
  - `qualityAdjustedPriceCents`: `market-sale-paths.ts#settledLotPriceCents` line 572
    (the price that settles at `sell_spot`, `settle_elevator`, direct channels, forward
    delivery), `engine/marketing-contracts.ts` line 1275 (forward/deferred-pay
    delivery), `tools/registry/markets.ts` line 207 (finished flower goods).
  - `gradeDiscountFromPriceCents`: exactly one in-src caller,
    `tools/registry/logistics.ts` line 1895, whose result is returned as
    `canonicalGradeHaircutCents` (line 2121) in `settle_elevator` data. It is not posted.

## Helper probe (real modules, no test runner)

`bun -e` over a 4×4×3 grid of price {333, 500, 501, 777} × qty {1, 7, 13, 1000} × grade
{US No. 2, sample, high moisture}: **23 of 48 combinations diverge** between
`qualityAdjustedPriceCents(price, grade) × qty` and
`price × qty − gradeDiscountFromPriceCents(grade, price, qty)`. Examples:

| price | qty | grade | adjusted path | discount path | delta |
|---|---|---|---|---|---|
| 333 | 7 | US No. 2 | 2,282 | 2,284 | +2 |
| 333 | 1000 | US No. 2 | 326,000 | 326,340 | +340 |
| 501 | 1000 | US No. 2 | 491,000 | 490,980 | −20 |

Both directions occur. The rate is identical; only the rounding order differs.

## What works

- One canonical table, forwarded not restated, so the rates cannot drift.
- The per-unit helper is on the live settlement path at every grain outlet.

## What is broken or missing for an AI agent

- **Rounding divergence (Low, F5 in findings).** The two helpers can disagree by roughly
  half a cent per unit times quantity (340 cents observed at 1,000 bu). Today only the
  per-unit form prices cash, so no cash is wrong; but the elevator's
  `canonicalGradeHaircutCents` display and the settled price are computed from different
  roundings, so the receipt can disagree with the payment by cents even at neutral
  standing.
- **Argument-order trap (Low).** `(price, grade)` vs `(grade, price, qty)` invites a
  silent swap; a swapped call yields a nonsense discount rather than an error.

## How to fix

- Have `gradeDiscountFromPriceCents` delegate:
  `qty × qualityAdjustedPriceCents(price, grade)` or, better, return both from one
  function `{ pricePerUnit, totalDiscountCents }` computed once.
- Add a property assertion `price×qty − gradeDiscountFromPriceCents(g,p,q) ===
  q×qualityAdjustedPriceCents(p,g)` (currently false) or delete the total-cents helper
  from the payment-adjacent surface.

## Evidence

Source-verified: `engine/grade-discounts.ts#GRADE_DISCOUNTS`,
`engine/market-sale-paths.ts#GRADE_DISCOUNTS`, `#qualityAdjustedPriceCents`,
`#gradeDiscountFromPriceCents`, `#settledLotPriceCents`, `engine/elevator.ts` (table
forward), `engine/marketing-contracts.ts` (forward delivery),
`tools/registry/markets.ts` (finished goods), `tools/registry/logistics.ts`
(`settle_elevator`).
Helper-probe: `bun -e` on the real modules, 23/48 divergent combinations.
