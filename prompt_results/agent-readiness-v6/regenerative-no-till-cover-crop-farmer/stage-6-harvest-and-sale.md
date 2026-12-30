# Stage 6 — Harvest and sale

| Field | Value |
|---|---|
| Seed | `1` |
| Ruleset | `realism_v1` (standard difficulty, full observability, `cellM: 1` zones + grid) |
| Opening scenario | Canonical `buildStartingState`: `F-001` (40 ac, 2 strip zones), flock `H-001`, cash `10,000,000 c` |
| Horizon | 365-day crop year (1,460 ticks) |
| Evidence class | `source-verified` (runtime not re-probed) |

## Scope

`harvest_field`, storage/drying as applicable, and `sell_spot`; verify rotation/amendment/cover effects reach grade/yield/value, lot identity, delivery gates, and cash exactly once.

## Verdict for this stage

**Source-supported (source-verified).** Harvest maturity/window/frost gates, rotation/amendment/cover effects on realized quality and yield, lot minting, quality-based grade and the engine-priced spot sale all exist and are single-shot. No runtime probe was performed. The only relevant defect is the cost attribution gap (F22-01), which affects `get_field_budget` variance, not sale proceeds.

## End-to-end trace

| Step | Detail | Evidence |
|---|---|---|
| Harvest booking | `harvest_field` (`src/farmbench/tools/registry/field-work.ts:655`, phase `*`, closed schema; whole-field and zone scope) → `createHarvestWorkOrder` (`src/farmbench/tools/registry-work-order-harvest.ts:168`). Refuses: no crop (`NO_CROP`), failed stand (`CROP_FAILED`), immature stand (`CROP_NOT_MATURE`), untrafficable (`FIELD_NOT_TRAFFICABLE`), unpriced crop (`UNPRICED_CROP`), closed harvest window, pending field crop work, prevented-planting encumbrance, and frost-sensitive harvest without `frostOverride` (`FROST_RISK`). | source-verified |
| Harvest completion | `runScheduler` → `applyCropWorkOrderCompletion` (`src/farmbench/engine/crop-completion.ts:1743`) → `applyHarvestCompletion` (`src/farmbench/engine/crop-completion-harvest.ts`), or `applyZoneDECommit` for zoned harvests. It evaluates `harvestQualityOverlay`, `harvestGradeForCrop` (`src/farmbench/engine/crop-quality.ts:2922`), `harvestToInventory`, harvest nutrient export (`settleCropNutrientsAtHarvest`, `crop-nutrients.ts:328`), field-history update/pollination value, and `upsertHarvestSummary`. | source-verified |
| Rotation effect | `refinedRotationQualityFactor` multiplies `physicalQuality` in `createAgronomySystem` (`agronomy.ts:2071`; `crop-quality.ts:680`), and `rotationPenaltyForFieldZone`/`zonedRotationPenaltyFactor` cover zone-aware cases (`field-history.ts:540,562`). Planting history is written by `withFieldHistoryOncePerCropYear` at plant completion (`crop-completion.ts:1621`). | source-verified |
| Amendment / cover effect | `amendmentUptakeFactor` (quality), `amendmentWaterFactor` (water quality), slow release (`amendmentNitrogenCreditPerTick`) and `intercropFactor` all compose into the stand's cumulative quality before harvest. Cover termination's `applyNutrients` returns N to the soil that the next stand's `applyCropNutrientUptake` reads. | source-verified |
| Grade / yield / value | `harvestGradeForCrop` derives the grade from moisture + test weight with the crop's top-grade floor; `harvestQualityOverlay` sets quantity/value factors; `harvestToInventory` mints the lot (refuses cover crops and unpriced crops, applies header loss/dockage) and `spotQuoteForLot`/`settledLotPriceCents` price the persisted lot. | source-verified |
| Lot identity | Each harvest order mints `L-<order.id>-...` (stalks/deterministic ids); a replayed completion is idempotent through the order-id-derived lot id and effect data. | source-verified |
| Storage / drying | Optional: `manage_storage` (aerate, dry, set drying temp), `store_grain`, `store_root_crop`; moisture convenience/scale-shrink/drying-fee happen at `sell_spot` (`markets-tool-sell-spot.ts:496-520`) or through the storage/drying seam. `grainHandling` profiles drive the elevator drying gate. | source-verified |
| Sale | `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:123`, domain `markets`, phase **`E` only**) → `sellSpotLot` (`src/farmbench/engine/markets.ts`). Caller price keys are in `IGNORED_SALE_PRICE_ARGS` and echoed; the engine quote is authoritative. Delivery/standing and buyer gates apply; a `sample` grade always settles at the engine quote. | source-verified |
| Cash once | `sellSpotLot` posts the cash/crop-sales ledger entry once on the lot id and decrements inventory; replayed sale calls cannot re-sell the same lot. | source-verified |
| Observable | `get_field_status` returns `yieldLimiters`, `qualitySplit`, `pollinationPct` and harvest explain; after harvest `manage_harvest status` returns `harvestSummaries` (`src/farmbench/tools/registry/harvest-logistics.ts`). `get_storage_status` publishes lot risk. | source-verified |

## Findings touched

- F22-01 (Medium): only the two harvest-repair postings carry `fieldId`, so the harvest/plan realized cost is understated in `get_field_budget`.
- F22-B (Medium): grazed-and-terminated cover over-credits N to the next stand's soil pool.
- F22-04 (Medium) / F22-07 (Low): affect the repeat season, not this year's sale.

## Regression scenarios

- Positive: on a mature corn stand, `harvest_field` completes, a lot is minted once, `sell_spot` at phase `E` pays the engine quote, and the second `sell_spot` for the same lot cannot double-credit cash.
- Negative: `harvest_field` before `mature` returns `CROP_NOT_MATURE`; `sell_spot` in morning returns `PHASE_NOT_ALLOWED`; a caller-supplied `priceCents` does not change proceeds and appears in `ignoredArgs`.
