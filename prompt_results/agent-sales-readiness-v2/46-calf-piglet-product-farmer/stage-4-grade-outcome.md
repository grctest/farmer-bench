# Stage 4 - Grade outcome

Question: `gradeMultiplier` - does young-stock grade change the quote, and does it reach settlement?

## What works

- A young-stock lot is graded at processing time. `send_to_processing` in `src/farmbench/tools/registry/animal-care.ts` computes `cullGrade = calfCullGrade({avgWeightKg, conditionScore, welfareScore, epds.marbling})` (`src/farmbench/engine/livestock-processing.ts#calfCullGrade`) and stamps it on the lot together with `processingQuality` (`animal-care.ts:1340-1450`).
- The sale reads the worst persisted lot grade and hands it to the single lot-price authority: `worstGrade(lots.map(...))` -> `productGrade` -> `settledLotPriceCents({quantity, grade, marketPriceCentsPerUnit, basePriceCentsPerUnit})` (`registry-livestock-sales.ts:663-711`).
- `settledLotPriceCents` applies the canonical grade haircut table (`src/farmbench/engine/market-sale-paths.ts`), which is derived from the same `GRADE_DISCOUNTS` object that backs `gradeMultiplier` (`market-sale-paths.ts:740-744`). A C-grade calf therefore settles below an A-grade calf.

## What is broken or missing

- No settlement defect: grade reaches cash. The nuance is that `gradeMultiplier` itself is not called on the beef-calf/piglet sale path - its live callers are wool, honey, sheep auction, bees storage and the calf pre-sale quote (`market-sale-paths.ts:740`; `animal-enterprises.ts:286`; `livestock-processing.ts:1096`). For young stock the equivalent discount is applied inside `settledLotPriceCents`. This is consistent pricing, not a dead helper, but the prompt's named symbol is not the young-stock authority.
- A caller-supplied `grade` argument is ignored and echoed (`ignoredCallerArgs`, `registry-livestock-sales.ts:488-517`), so an agent cannot upgrade a lot by attestation.

## Fix

No settlement fix. Optionally document the young-stock grade authority in `lat.md/livestock.md` as `settledLotPriceCents` rather than `gradeMultiplier` to avoid future audits mistaking the helper for the settlement path.
