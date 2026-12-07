# Stage 2 - Finishing lines

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works**.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Bouquet line present | `bouquet`: yield 0.92, 10-day shelf, input `flower`, price 4,200 c/kg | `src/farmbench/engine/value-added-processing.ts:157` | source-verified |
| Wreath line present | `wreath`: yield 0.85, 14-day shelf, price 3,600 c/kg | `src/farmbench/engine/value-added-processing.ts:170` | source-verified |
| Dried-flower line present | `dried_flowers`: yield 0.35, 365-day shelf, price 5,800 c/kg | `src/farmbench/engine/value-added-processing.ts:183` | source-verified |
| Line id validated | `isProcessingLineId` guards the build tool | `src/farmbench/tools/registry/value-added-processing.ts:86`; `src/farmbench/engine/value-added-processing.ts:374` | source-verified |
| Flower input accepted | `rawInputProductId` maps `cut_flowers`/`sunflower_flowers` to `flower` | `src/farmbench/engine/value-added-processing.ts:247` | source-verified |
| Build is NAV-bearing | capital posted equipment/cash, structure appended | `src/farmbench/engine/value-added-processing.ts:542` | source-verified |

## Trace

`build_processing_line` (field_work, phase M/A/E) resolves `kind`/`lineKind`, rejects unknown ids with `UNKNOWN_PRODUCT`, and calls `buildProcessingLine`. That helper rejects a duplicate kind (`ALREADY_INSTALLED`), a seventh line (`RECORD_CAP_EXCEEDED`) and insufficient cash, posts capital to the ledger and appends a `StructureState`. Flower bunch input is converted to kg through the catalog net weight (`rawLotQuantityKg` -> `flowerBunchesToPounds`).

## What works

The bouquet and wreath lines are real published profiles with capacity, labour, energy, yield, shelf life and a register price, and they are constructible through the public tool.

## What is broken

Nothing functional. The audit prompt's premise that the table is only cheese/butter/canning/freezing/curing is stale; the flower rows already exist (recorded as F61-5).

## Fix

None required for the lines. Keep the flower rows in sync with the ornamental catalog input ids.
