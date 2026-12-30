# 03 — Discount helpers

## What the persona needs

The two grade helpers must agree numerically with `GRADE_DISCOUNTS` and at least one must be on the live payment path.

## Docs intent

- [[enterprise-economics#Chains and sale paths]]: `settledLotPriceCents` makes the graded market quote the authoritative payable price; `GRADE_DISCOUNTS` comes from the canonical table.
- [[events-markets#Markets and prices]]: `sell_spot` settles the explicitly graded lot by id and no caller price moves cash.

## Source trace

- `GRADE_DISCOUNTS` in [market-sale-paths.ts:408](/workspace/farmer-bench/src/farmbench/engine/market-sale-paths.ts:408) is a direct re-export of `NEUTRAL_GRADE_DISCOUNTS` from [grade-discounts.ts:15](/workspace/farmer-bench/src/farmbench/engine/grade-discounts.ts:15); `CANONICAL_GRADE_DISCOUNTS` is the same object.
- `qualityAdjustedPriceCents` in [market-sale-paths.ts:438](/workspace/farmer-bench/src/farmbench/engine/market-sale-paths.ts:438): `round(price * (1 - rate))`.
- `gradeDiscountFromPriceCents` in [market-sale-paths.ts:425](/workspace/farmer-bench/src/farmbench/engine/market-sale-paths.ts:425): `round(price * quantity * rate)`.
- Callers:
  - `qualityAdjustedPriceCents` → `settledLotPriceCents` ([market-sale-paths.ts:742](/workspace/farmer-bench/src/farmbench/engine/market-sale-paths.ts:742)), which is called by `spotQuoteForLot` ([markets.ts:891](/workspace/farmer-bench/src/farmbench/engine/markets.ts:891)), `sell_spot`, `settle_elevator`, `markets-specialty`, `market-channels`, `lease-engine`, and livestock sales; also `marketing-contracts.ts:1415` for forward deliveries.
  - `gradeDiscountFromPriceCents` → `settle_elevator` at [logistics.ts:2027](/workspace/farmer-bench/src/farmbench/tools/registry/logistics.ts:2027).

## Fixed-seed runtime evidence (`--seed 1`)

Probe `bun /tmp/grade-probe.ts helpers`:

- Table identity: `market-sale-paths.GRADE_DISCOUNTS === grade-discounts.CANONICAL_GRADE_DISCOUNTS` → **true**; `DEFAULT_GRADE_DISCOUNT = 0.05`.
- 63 `(grade, price, quantity)` comparisons: **24 disagreements** between the two helpers.
  - `US No. 2 @ 501c × 1000`: `qualityAdjustedPriceCents=491` (exact total 491,000), `gradeDiscountFromPriceCents=10,020` (exact haircut 10,000), residual **+20c**.
  - `US No. 3 @ 837c × 1000`: adjusted `795` (795,000), haircut `41,850` vs exact 42,000, residual **-150c**.
  - All disagreements are rounding-order artifacts: per-unit rounding in `qualityAdjustedPriceCents` versus total rounding in `gradeDiscountFromPriceCents`.
- `GRADE_DISCOUNTS` is consumed by a payment calculation through `gradeDiscountRate` inside `qualityAdjustedPriceCents`, and by observation via `gradeDiscountResolution`/`gradeDiscountLadder`.

## What works

- One canonical table is used by every helper; no second table exists except one divergent hard-coded pair in `crop-zones.ts` (below).
- `qualityAdjustedPriceCents` is on the live cash path, so the table actually changes what settles.
- Grade prices from the probe are coherent: `460` (US No. 1) → `451` (US No. 2) → `437` (US No. 3) → `391` (sample) at a `460c` market quote.

## What is broken or missing for an agent

1. **The two helpers disagree numerically (Medium).** Because settlement prices per unit and the ticket computes the haircut on the total, the printed haircut does not equal `rawQuote × quantity − payable`; this shows up directly on the settlement ticket (see [05-settlement-ticket.md](05-settlement-ticket.md)).
2. **`gradeDiscountFromPriceCents` is not the payment authority (Medium).** Despite [[marketing-channels#Marketing channels#Elevator and freight]] calling it “the live grade discount”, the live cash price comes from `qualityAdjustedPriceCents` inside `settledLotPriceCents`. `gradeDiscountFromPriceCents` only fills the ticket's `grade_discount` line.
3. **A third divergent grade map exists in `crop-zones.ts` (Medium).** Lines 1442-1470 hard-code `sample: 0.12` and `high moisture: 0.06`, which can cap the payable below the canonical haircut when the booked zone value is the lower side of `settledLotPriceCents`.

## Fixes

- Make the two helpers one calculation: either return the per-unit rounded adjustment and multiply by quantity, or derive the ticket's gross from the raw quote and the discount from `rawQuote * quantity − payable`.
- Update [[marketing-channels#Marketing channels#Elevator and freight]] to name `qualityAdjustedPriceCents` (via `settledLotPriceCents`) as the payment authority and describe `gradeDiscountFromPriceCents` as ticket presentation.
- Remove the hard-coded `crop-zones.ts` dock overrides.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **both helpers reach live callers, but they disagree off-round and the second helper is ticketing-only; a third divergent table remains.**

