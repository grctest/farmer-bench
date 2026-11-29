# Findings and fixes — The flower value-added farmer

Re-run against current source on 2026-11-29. Control: seed **1** (recorded, not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, horizon **365 days / 1460 ticks**; runtime **not runtime-probed**. Labels: source-verified / committed-artifact / historical. Economics reported separately and not verifiable from source. No fix applied during this audit.

## Resolved in current source (now-fixed / do not re-report) — source-verified

- **VA-05 — FIXED.** `getLotProvenance` (`tools/registry/quotes.ts:554-595`) now resolves a finished lot's `processedFromLotId` to the raw `bunch` lot, reports `sourceLotId: rawBunchLot?.id` and includes `traceabilityLotId` of the raw lot (`:571-595`). Finished-good lineage reaches a raw stem lot in one read.
- **AUD-03 — FIXED.** `buyerStandingBlock(state, channelId)` before pricing (`market-channels.ts:359`).

## VA-06 — Medium — finished-good prices provisional in-code, not catalog rows (still reproduces)

**source-verified / committed-artifact.** `PROCESSING_LINES[*].salePriceCentsPerKg` (`engine/value-added-processing.ts:44-188`) is an in-code register; `finishedGoodPriceCentsPerKg` (`:195-201`) reads it. The module comment (`:37-41`) still states the product catalog has no `processed_*` rows, and a scan of `catalog/data/products/` confirms none. Catalog edits cannot reprice bouquets/wreaths/dried stems.

**Fix (exact symbol):** add `processed_bouquet`/`processed_wreath`/`processed_dried_flowers` rows in `src/farmbench/catalog/data/products/` and resolve `finishedGoodPriceCentsPerKg` (`src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg`) from the catalog. **Positive regression:** a catalog price edit changes realized finished-good cash. **Negative:** price unchanged, proving the in-code register is authoritative.

## VA-04 — Medium — packaging state engine-only, not exposed via public tool (partially resolved)

**source-verified.** `packagingState` and `PACKAGED_SHELF_LIFE_BONUS_DAYS` now exist in `engine/value-added-processing.ts:391,285`; `processValueAddedBatch(state, lineId, lotId, clock, packaged = false)` adds a packaging cost and 7-day shelf-life bonus when `packaged` (`:590,674,727-731`). However the public tool entry `process_value_added_batch` calls it with only four arguments (`tools/registry/value-added-processing.ts:50-59`), so `packaged` is always false from the agent surface. The prior "no packaging state" finding is half-resolved: the engine mechanic is real but unreachable.

**Fix (exact symbol):** accept a `packaged` argument in `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` (the `process_value_added_batch` invoke) and pass it through to `engine/value-added-processing.ts#processValueAddedBatch`. **Positive regression:** a packaged bouquet posts a packaging charge and retains grade 7 days longer than an unpackaged control. **Negative:** both batches have identical shelf life/cash because `packaged` cannot be set.

## AUD-02 — Medium — flowering heat rule has no flower branch (still reproduces)

**source-verified.** `floweringHeatGroup` (`engine/crop-zones.ts:1343-1377`) and `FLOWERING_HEAT_RULES` (`engine/timing-curves.ts:595-653`) have no flower key, so raw-stem supply quality under heat is only generically modeled.

**Fix (exact symbol):** add flower branches in `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` and keys in `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES`. **Positive regression:** hot bloom lowers raw-stem grade. **Negative:** unchanged.

## AUD-01 — Low — stale prompt premise (not a source defect)

**source-verified / committed-artifact.** `FLOWER_CROP_IDS` (`catalog/schemas.ts:68`), `PROCESSING_LINES` bouquet/wreath/dried profiles (`value-added-processing.ts:44-188`), and `CHANGELOG.md:7` confirm the enterprise. Prior reports are **historical** leads only.

**Fix (exact symbol):** regenerate the premise of the scenario prompt (out of scope here); keep `lat.md/flowers.md` as the map. **Positive:** source scan resolves every cited flower/VA symbol. **Negative:** pre-flower commit resolves none.
