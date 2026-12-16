# Stage 4 — Grade gate

Question: does crossing the sample-grade threshold force `sample` in `effectiveGradeForLot` at every outlet, ignoring a caller label?

## What works

- **source-verified** `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` is 50 and `effectiveGradeForLot` returns `'sample'` when the composed risk (own + co-stored) reaches it, after refusal, bruise and chilling caps.
- **source-verified** every outlet prices the persisted lot through `effectiveGradeForLot`/`settledLotPriceCents` (spot, direct, elevator, futures, drying, insurance per lat.md `crop-operations`), so a caller grade cannot bypass it.
- **source-verified** `cropQualityRefusal` can also cap grade from moisture, splits, foreign material, DON and malting evidence before the index is read.

## Gaps

- The gate is a hard step at 50 with no partial discount below it; a lot at 49 pays full grade.
- The sample grade applies at the outlet, but the `dry_batch`/aeration actions can lower the index; there is no outlet message telling the agent the bin conditions that would clear it.

## Fix

- Add a graded dockage band (e.g. 35–50 scales the discount) and an outlet refusal message naming `dry_batch`/`aerate` as enabling tools.
