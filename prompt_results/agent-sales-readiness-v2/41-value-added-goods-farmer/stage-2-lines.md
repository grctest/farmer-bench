# Stage 2: Lines

Are `PROCESSING_LINES` the real published yields, costs, prices and shelf-life bands in use?

## Design intent

lat.md/crop-operations#Value-added processing: processing consumes a raw lot and mints a graded finished lot.

## Source-verified evidence

- `PROCESSING_LINES` (`src/farmbench/engine/value-added-processing.ts:44-185`) defines capital, capacity, labour, energy, `yieldRatio`, `shelfLifeDays`, `grade`, `inputProductId` and `salePriceCentsPerKg` for cheese/butter/canning/freezing/curing/bouquet/wreath/dried flowers.
- Live consumers: `:195-203` price lookup, `:507,515` line creation, `:587` batch processing. Prices are explicitly provisional (`estimate/low`, comment at `:37-42`).

## Verdict

WORKS — the published register is the live authority, but all price bands are provisional estimates.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
