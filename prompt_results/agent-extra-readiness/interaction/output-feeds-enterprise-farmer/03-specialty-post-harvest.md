# Stage 3 — Specialty post-harvest

**Status: WORKS.** Specialty processing mints one graded lot without duplicating the source.
*Evidence: source-verified.*

`src/farmbench/engine/postharvest.ts#processHarvestLot` (397) rejects unknown lines,
non-positive or non-safe-integer raw quantity (413-415), and non-ornamental lots on a
flower line (418-420). A partial pass mints a collision-checked `*-GRADED` id with a
dated life; `pruneProcessedDays` bounds the processed-mass map. `lat.md/crop-operations.md#Specialty
post-harvest and protected cultivation` states that a zero-quantity raw lot is refused and
the graded lifecycle is complete. (committed-artifact + source-verified.)

No double-mint path found: the raw lot is consumed once through the same
`consumeInventoryQuantity` authority and the output id is uniqueness-checked. No defect.
