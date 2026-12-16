# Stage 4 — Grade outcome

Question: does `gradeMultiplier`: change the young-stock quote, and does it reach settlement?

## What works

- **source-verified** `gradeMultiplier` (`src/farmbench/engine/market-sale-paths.ts:744-748`) clamps a catalog grade multiplier to 0.25..1.5, falling back to `1 - gradeDiscountRate(grade)` for unknown grades.
- **source-verified** It is used to enforce that a caller-declared honey grade cannot exceed the state grade (`registry-livestock-sales.ts:230`: `gradeMultiplier(declared) <= gradeMultiplier(stateGrade)`), and it is reported for honey (`:1560`).
- **source-verified** For general product settlement, the grade haircut enters through `settledLotPriceCents` with the persisted lot grade, and the resulting `settledUnitCents` is what the revenue multiplies (`:1210-1235`, `:1470-1500`).
- **source-verified** `productQualityMultiplier` is a readout computed from `settledUnitCents / quotedBase` times the egg shell factor, echoed in the result, but not a separate settlement base.

## What is broken

- **source-verified** For honey, `gradeMultiplier` is a display field (`honeyGradeMultiplier`) next to the settlement; the actual honey price haircut is applied inside the settled lot price. So the named helper decorates the readout rather than pricing directly.
- **source-verified** There is no young-stock-specific grade band; a calf/piglet lot uses the generic grade table.

Fix: expose the grade discount applied inside `settledLotPriceCents` so the readout and settlement cannot look like two different multipliers.
