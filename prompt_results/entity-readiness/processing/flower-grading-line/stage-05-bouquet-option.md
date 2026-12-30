# Stage 5 — The bouquet value-added option

## Question

Is there an optional bouquet assembly step that consumes graded bunches plus packaging,
adds its own labour/cost, produces a distinct value-added finished good with its own
price, is reachable through an exact tool schema, cannot be minted free of input bunches,
and prices from source state?

## Evidence matrix

| Gate | Tool / source symbol | Evidence class | Result |
|---|---|---|---|
| Line profile | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES.bouquet` | source-verified | `capitalCents 1,800,000`, `capacityKgPerDay 160`, `labourMinutesPerKg 40`, `energyCentsPerKg 60`, `yieldRatio 0.92`, `shelfLifeDays 10`, `grade 'bouquet'`, `inputProductId 'flower'`, aliases `cut_flowers`/`sunflower_flowers`, `salePriceCentsPerKg 4,200` |
| Build | `build_processing_line` (`kind: 'bouquet'`) → `#buildProcessingLine` (`:785`) | source-verified | single registration; posts capital; `ALREADY_INSTALLED` / `INSUFFICIENT_FUNDS` guards |
| Process | `process_value_added_batch` (`tools/registry/value-added-processing.ts:116`) → `#processValueAddedBatch` (`:945`) | source-verified | requires an owned line; refuses `cull` via `UNSOUND_LOT_GRADES`, refuse/dispose via `disposeRefusedLotForProcessing`; consumes only an existing inventory lot; cannot mint without input |
| Price | `#finishedGoodPriceCentsPerKg` (`:211`) | source-verified | `processed_bouquet` → 4,200¢/kg engine register (no caller price) |
| Output good | `outputLotId` `VAL-LOT-<lineId>-...`, `productId 'processed_bouquet'`, `unit 'kg'` | source-verified | distinct finished good; copies source `storageQuality` and grade |
| Packaging | `packaged` boolean on `process_value_added_batch` | source-verified | +7 shelf-life days, 3¢/raw kg `PACKAGING_COST_CENTS_PER_KG`; optional and not forced by the bouquet profile |
| Grade carry | `finishedGrade` (`:1150`) | source-verified | `flowerSource && source.grade` keeps the persisted florist grade; a graded bouquet prices on that grade |
| Sale outlets | `sell_direct` (finished-price branch) / `sell_product` → `sellFinishedGoodLot` | source-verified | bouquet accepted at the engine price; grade haircut applied via `gradeMultiplier`/`GRADE_DISCOUNTS` |
| Test evidence | `tests/unit/engine/enh-bouquet-grade.test.ts` | committed-artifact | pins that a `florist_a` bouquet sells above a `florist_c` bouquet at the same quantity |

## Trace

- **Reachable**: `build_processing_line` (bouquet) → `process_value_added_batch(lineId, lotId)`
  (a flower bunch lot) → `sell_direct`/`sell_product` on `processed_bouquet`.
- **Cull guard**: the handler disposes a cull flower lot before processing; the engine also
  refuses `UNSOUND_LOT_GRADES` (which includes `cull`).
- **Caveat**: the bouquet line is a standalone value-added line, not a sub-stage of the
  intended `flower_grading_line`, and it consumes any flower bunch lot, not specifically a
  bench-graded/packed one.

## Status

- **Outcome: functional in source** (reachable, caller-proof price, defined input/cost,
  no free minting); it does not require the bench to have run first (FG-05) and there is no
  packing stage on the bench (FG-07).
- Evidence class: `source-verified` + `committed-artifact` (test); runtime unprobed.

