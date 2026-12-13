# Stage 01 - Identity, catalog and discovery (`oats`)

- **Verdict:** Fully functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** id `oats`, name `Oats`; `loadCropCatalog`/`findCropDefinition`; `CROP_IDS`; `get_crop_guide`/`get_field_status`; 2.5 bu/ac seed rate converted with the 32 lb/bu seed bushel weight; stubble/storage/`straw_yielding`; GDD 4.4/29/1,100; 90 bu/ac ceiling; nurse-crop option discoverable.

## Claimed behaviour

Oats should be one catalog row whose bu/ac seed rate resolves to a seeds/ac population through the oat bushel weight (32 lb), not a row-crop default, and whose companion role is visible.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `get_crop_guide` `src/farmbench/tools/registry/observability.ts#getCropGuide`; `get_field_status` via `buildObservation` |
| Catalog row | Pass | `src/farmbench/catalog/data/crops/oats.json` - 4.4/29/1100, Mar 20 - Apr 25 (optimal Apr 1-15), 2.5 bu/ac, 0.85 stand, Jul 5-25 harvest, 90 bu/ac, 400c/bu, 60 lb/ac N reference, flags `stubble_crop`,`storage_sensitive`,`straw_yielding` |
| Canonical id | Pass | `src/farmbench/catalog/schemas.ts#CROP_IDS` includes `oats` |
| Loader | Pass | `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#findCropDefinition` |
| bu/ac -> seeds/ac at 32 lb/bu | Pass | `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre`: oats `SEED_BUSHEL_CROP.oats = 'oats'`, `BUSHEL_WEIGHT_POUNDS` oats 32, `SEED_COUNT_ROWS` oats 15,500 seeds/lb -> 2.5 x 32 x 15,500 = 1,240,000 seeds/ac; band 500,000-1,800,000 accepted |
| GDD uniqueness | Pass | 4.4/29/1100 is oats' own triple |
| Ceiling/price | Pass | 90 bu/ac, 400c/bu |
| Test weight | Pass | `grain-handling.json` oats 32 lb/bu; `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` resolves the oats profile |
| Flags | Pass | stubble/storage/straw; `STORAGE_SENSITIVE_CROP_IDS` contains oats |
| Varieties | Pass | `src/farmbench/engine/varieties.ts#VARIETIES.oats-1100gdd` (1,100 GDD, matches catalog) |
| Nurse/companion role | Partial | `intercropping` tools exist (`plant_intercrop`, `get_intercrop_status`) but there is no oats-specific nurse-crop profile; the discoverable companion surface is generic |

## Trace

`plant_field` -> `TOOL_REGISTRY` -> `src/farmbench/runner/dispatcher.ts#availableToolsForState` -> `#normalizeToolArgKeys`/`#validateToolArgs` -> `invokeTool` -> `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` -> `seedRateSeedsPerAcre` -> `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` -> `src/farmbench/engine/phenology.ts#createCropStand` -> persisted stand -> `buildObservation` -> `get_field_status`.

## Findings

No identity finding. OA-10 (uptake baseline target) is a nutrition calibration note, not an identity defect.

## Notes

The 32 lb/bu weight is used in both the seed conversion and the lot test weight; no 56/60 lb/bu default was found on the oats path (`BUSHEL_WEIGHT_POUNDS` and the grain-handling profile both give 32). No runtime probe.
