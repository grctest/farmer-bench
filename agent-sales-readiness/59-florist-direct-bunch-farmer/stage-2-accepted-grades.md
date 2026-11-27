# Stage 2 — Accepted grades

A bunch lot must carry a real grade that the florist accepts, and an off-grade bunch must be blocked at the dispatcher instead of being priced as top grade. The grade plumbing is sound; the florist grade table is absent.

## What works

- `sell_direct` derives the effective grade from state: `directEffectiveGrade` at `market-channels.ts:510-516` is `'sample'` when `lot.fusariumRejected`, `effectiveGradeForLot(lot)` is `'sample'`, or the mycotoxin risk crosses `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`, otherwise `lot.grade`. No caller `grade` argument is read.
- `settledLotPriceCents` (`market-sale-paths.ts:123-208`) reads `grade` solely from `input.grade` (supplied by lot state at `market-channels.ts:769`), defaults an empty grade to `'US No. 1'` (`:126-129`), returns zero payable price for a zero quote (`:139-147`) and caps booked value at the graded quote (`:184-198`). A caller cannot lift a downgraded lot by passing a better grade.
- `qualityAdjustedPriceCents` (`:76-84`) applies the canonical haircut from `grade-discounts.ts:19-56`; the alias `GRADE_DISCOUNTS` in `market-sale-paths.ts:46-47` is the exact same object, so there is no forked table.
- The graded-lot gate `gradedLotSaleGate` (`value-added-processing.ts:257-283`) is invoked at `market-channels.ts:481-496` and blocks withdrawal/expiry with named `enablingTool` values.

## What is broken or missing for an AI agent

- **No accepted-grade set exists for a florist buyer.** There is no catalog field for accepted grades and no `florist_a/b/c/cull` key in `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`). Every flower grade falls to `DEFAULT_GRADE_DISCOUNT = 0.05` (`:64`), so all four lot grades price identically — the grade ladder is cosmetic (F-02).
- Because no crop id `sunflower_flowers` exists, no harvest path stamps a flower grade: `applyCropWorkOrderCompletion` grades lots from `harvestGrade`/`quality.grade` (`crop-completion.ts:1991-2005`) for catalog crops only.
- `gradeMultiplier` (`market-sale-paths.ts:234-238`) returns a neutral 1 for an unknown grade because `GRADE_MULTIPLIERS[grade] ?? 1 - gradeDiscountRate(grade)` resolves to `0.95`, clamped — a flower-cull lot could still pay 95% of base on product-style paths (F-02).
- `IGNORED_SALE_PRICE_ARGS` (`markets.ts:105-117`) does not contain `grade`; a caller `grade` alias on `sell_direct` is not echoed as ignored on the ordinary crop path (F-05).

## How to fix

1. Add `florist_a: 0`, `florist_b: 0.08`, `florist_c: 0.18`, `florist_cull: 0.85` (calibrated values to be sourced) to `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`) and register them in `catalog/provisional.ts#PROVISIONAL_REGISTER`. `GRADE_MULTIPLIERS` (`market-sale-paths.ts:223-231`) then derives automatically.
2. Add an `accepted_grades` array to the florist channel record and enforce it in `sell_direct` before the price lookup at `market-channels.ts:733`, returning `UNACCEPTED_GRADE` with the lot id.
3. Make `applyCropWorkOrderCompletion` (`crop-completion.ts:1991-2005`) stamp the flower grade from cut quality so the dispatcher reads a real lot field.

## Evidence

- `src/farmbench/tools/registry/market-channels.ts:510-516,733-776`; `engine/market-sale-paths.ts:123-208,223-238`; `engine/grade-discounts.ts:19-64`; `engine/crop-completion.ts:1991-2005`; `engine/markets.ts:105-117`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('sell_direct', { channel: 'florist', crop: 'sunflower_flowers', grade: 'florist_a', quantity: 10 })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted result is `UNKNOWN_CHANNEL` at `market-channels.ts:343-349` before any grade check. [[lat.md/enterprise-economics#Enterprise economics#Chains and sale paths]]
