# Findings and fixes — The flower value-added farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. No fix was applied.

## Resolved since the prior audit

- **VA-05 — RESOLVED.** `getLotProvenance` (`tools/registry/quotes.ts`) resolves `processedFromLotId` to the raw `bunch` lot and reports `sourceLotId`/`traceabilityLotId`.
- **VA-04 — RESOLVED (new since prior audit).** The public `process_value_added_batch` entry now reads `const packaged = input['packaged'] === true` and passes it to `processValueAddedBatch` (`tools/registry/value-added-processing.ts`); the packaging cost/shelf-life bonus is reachable from the agent surface. The prior "four-args only" premise is stale.
- **AUD-03 — RESOLVED.** `buyerStandingBlock` before pricing.

## Still open

### VA-06 — Medium — finished-good prices provisional in-code, not catalog rows

**source-verified.** `PROCESSING_LINES[*].salePriceCentsPerKg` (`engine/value-added-processing.ts`) is an in-code register read by `finishedGoodPriceCentsPerKg`; no `processed_*` product rows exist in `catalog/data/products/` (**committed-artifact**). Catalog edits cannot reprice bouquets/wreaths/dried stems.

**Fix (exact symbol):** add `processed_bouquet`/`processed_wreath`/`processed_dried_flowers` rows in `src/farmbench/catalog/data/products/` and resolve `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` from the catalog.

**Positive regression:** a catalog price edit changes realized finished-good cash; **Negative regression:** price unchanged, proving the in-code register is authoritative.

### AUD-02 — Medium — flowering heat rule has no flower branch

**source-verified.** `floweringHeatGroup` (`engine/crop-zones.ts:1391-1414`) branches only on corn/soybean/sorghum/sunflower/pumpkin/canola/small-grain and returns `undefined` for either flower id; `FLOWERING_HEAT_RULES` has no flower key. Hot bloom reaches grade only through generic sensitivity weights.

**Fix (exact symbol):** add flower branches in `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` and flower keys in `FLOWERING_HEAT_RULES`, then feed `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`.

**Positive regression:** a hot flowering window on `cut_flowers` lowers graded price versus a cool control at seed 1; **Negative regression:** grade and price are unchanged, proving the gate is dead.

## Premise / evidence note

AUD-01 (Low, premise drift, not a source defect): `FLOWER_CROP_IDS`, `flower-contract.ts`, the flower cooler asset and `CHANGELOG.md` confirm the enterprise is implemented; the fix is to regenerate the prompt premise (out of scope here), not source. Positive: a source scan resolves every cited flower symbol; negative: a pre-flower commit resolves none.
