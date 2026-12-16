# Stage 3 — Grade multiplier

**Question:** check `gradeMultiplier` on the sale path; is the shell grade
actually consumed?

## What the source shows

- For eggs, `sellLivestockProduct` computes
  `productGrade = worstGrade([settledLotGrade, apiaryHoneyGrade])` (honey is null
  for eggs) and passes it to `settledLotPriceCents`.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` applies
  `qualityAdjustedPriceCents(marketPrice, grade)`, which reads the canonical
  `GRADE_DISCOUNTS` table.
- `#gradeMultiplier(grade)` is the same table expressed as a multiplier and is
  used by the apiary, wool, sheep auction and honey paths; for eggs the discount
  is applied through `qualityAdjustedPriceCents` rather than a direct
  `gradeMultiplier` call.

## Verdict

**Works.** The egg grade is consumed by the settlement price through the shared
table; `gradeMultiplier` itself is used by other product outlets.

## Evidence

Source-verified: `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`,
`engine/market-sale-paths.ts#settledLotPriceCents`, `#gradeMultiplier`.
