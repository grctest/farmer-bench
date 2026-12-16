# Stage 5 — Quality multiplier

**Question:** find live callers of `gradeMultiplier` on the persisted honey grade;
does it reach the settlement price?

## What the source shows

- `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` maps a grade to `1 - GRADE_DISCOUNTS[grade]` clamped to `[0.25, 1.5]`; it has live callers in wool (`animal-enterprises.ts`, `animal-care.ts`), apiary harvest (`registry-apiary-harvest.ts`), honey storage (`registry-livestock-bees-storage.ts`), sheep auction and carcass sales.
- In the honey product sale, `honeyGradeMultiplier: gradeMultiplier(apiaryHoneyGrade)` is reported in the result data (line ~1560), but the **settlement** price applies the honey grade through
  `worstGrade → settledLotPriceCents → qualityAdjustedPriceCents`, not through that field.
- `registry-apiary-harvest.ts` uses `gradeMultiplier` to keep the worst of stored and fresh grades when writing the lot.

## Verdict

**Works with a readout caveat (F2, Low).** The reported `honeyGradeMultiplier` is a display value; the actual haircut is applied by the shared settlement helper. They use the same table, so they agree, but an agent reconciling the reported field against cash must understand it is not the posted term.

## Fix

Label the field `honeyGradeMultiplierReadout` or include the settled per-unit
price beside it in the same result.

## Evidence

Source-verified: `engine/market-sale-paths.ts#gradeMultiplier`,
`tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`,
`tools/livestock/registry-apiary-harvest.ts`.
