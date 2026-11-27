# Stage 5: Grade multipliers

**Auditor question.** Are gradeMultiplier and GRADE_MULTIPLIERS consumed by animal-product sales?

## Design claim

The published band table must actually price wool, fish and carcass lots, not just be exported.

## Source-verified evidence

`engine/market-sale-paths.ts#GRADE_MULTIPLIERS` (`:305-313`) is frozen from `GRADE_DISCOUNTS` (the canonical `grade-discounts.ts` table re-exported at `:128-129`); `gradeMultiplier` (`:316-319`) clamps to `[0.25,1.5]`. Live consumers: `tools/livestock/registry-livestock-sales.ts:514-535` (all catalog livestock lots → `baseRevenueCents:975`), `tools/registry/markets.ts#send_to_processing:1245` (feedlot carcass), `tools/livestock/registry-livestock-bees-storage.ts:69-74`, `tools/livestock/registry-apiary-harvest.ts`. Fish uses a separate `FISH_GRADE_MULTIPLIER` table by design; it still goes through the canonical `settledLotPriceCents` quote floor.

## Runtime / artifact evidence

Pure-helper probe printed the full table: `A=1, B=0.9, C=0.72, US No.1=1, processing=0.4`, unknown grade `=0.95` (default 5% haircut).

## Verdict

**WORKS — band values are read and reach cash. No dead-code seam remains here; the residual issue is that fish bands live in a second table.**

## Fix

If a single grade vocabulary is required, derive `FISH_GRADE_MULTIPLIER` from `GRADE_DISCOUNTS` too; publish both tables in observation.

