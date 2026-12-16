# Stage 6 — Settlement

Question: are final moisture and heat damage reflected in delivered bushels and revenue?

## What works

- **source-verified** aeration rewrites the lot moisture and the `storageQuality.moisturePct` copy together, so Night pricing and the sale path read the same number; a moisture-harvest lot counts shrink when dried below its starting moisture (`quantity = qty × (100 − old)/(100 − new)`).
- **source-verified** `effectiveGradeForLot` is the single grade authority at every outlet and `settledLotPriceCents` applies the canonical discount, so moisture and grade haircuts reach revenue once.
- **source-verified** the aeration fan cost and the dryer fuel cost post balanced ledger entries immediately.

## Gaps

- Aeration's grade update uses `grainGradeAfterDrying` and `gradeValueRetention`, a second grade path beside `effectiveGradeForLot`; the two can disagree on an unusual grade.
- Rewetting (moisture rises) leaves quantity unchanged, so the water mass is added for free - the lot gains weight without a ledger or shrink adjustment.

## Fix

- Route the post-aeration grade through `effectiveGradeForLot` and adjust quantity symmetrically when moisture rises (or refuse rewetting).
