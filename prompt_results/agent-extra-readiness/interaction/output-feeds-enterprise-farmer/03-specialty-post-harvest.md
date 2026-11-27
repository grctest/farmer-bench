# Stage 3 — Specialty post-harvest

Persona step: process a specialty lot through a graded line and verify one sellable lot without duplicating the source.

## Source-verified live chain

`src/farmbench/tools/registry/crop-animal-expansion.ts:106` → `src/farmbench/engine/postharvest.ts#processHarvestLot` (397–…). The handler:
- rejects a zero/non-integer source quantity (`INVALID_QUANTITY`, 413),
- enforces line kind and daily capacity (`NON_ORNAMENTAL_LOT`, `CAPACITY_EXCEEDED`),
- computes trim loss and premium from `POSTHARVEST_LINES` profile (449–461),
- allocates a collision-checked graded id: base `<lot>-GRADED`, then `<base>-<line>-<year>-<day>-<n>` for repeat passes (473–481),
- either removes the source lot (full consume) or reduces its quantity/value (partial), then inserts the graded lot (490–505),
- posts `labor`/`utilities` debits and `cash` credit (507–522), updates `processedKg` day map with `pruneProcessedDays`.

`lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` documents that `processHarvestLot` rejects zero-quantity raw lots and mints a positive-quantity `*-GRADED` lot priced from `GRADE_DISCOUNTS`.

## What works / what is broken

- **Works**: one graded lot per pass, unique ids even for repeat partial passes, real cash posting, source cleared on full consumption. No zero-quantity residue is created by this handler.
- **Broken / missing**: a partial pass leaves the raw lot alive with a reduced `valueCents`; a second pass on the remainder produces another graded lot. Unlike value-added batches there is no `DUPLICATE_BATCH` guard here, but each lot is independently sellable and provenance is preserved, so this is a legitimate split rather than a mint bug. The docs do not state the partial-split policy.
- **Fix**: document the partial-pass split in `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation`; optionally stamp `gradedFromLotId` on each graded lot (currently only the id encodes lineage) so downstream sale gating can detect over-processing.
