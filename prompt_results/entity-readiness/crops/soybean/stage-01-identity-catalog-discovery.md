# Stage 01 - Identity, catalog and discovery (`soybean`)

- **Verdict:** Fully functional
- **Evidence class:** source-verified (catalog JSON + loader/registry reads); runtime **not re-probed**.
- **Prompt contract:** catalog id `soybean`, display name `Soybeans`; `loadCropCatalog`/`findCropDefinition`; `CROP_IDS`; `get_crop_guide`/`get_field_status`; `seedPopulationForCrop` 140,000 seeds/ac; row/stubble/pollination(light)/storage flags; GDD 10/30/1,200 and 70 bu/ac unique; specialty programme resolves through `SPECIALTY_PROGRAMME_TERMS` to an approved SKU.

## Claimed behaviour

One soybean row identifies the crop everywhere: a 10 C base / 30 C upper / 1,200 C-day maturity, a May 10 - Jun 25 planting window (optimum May 20 - Jun 5), Sep 25 - Nov 15 harvest, 140,000 seeds/ac at a 0.875 final stand, a 70 bu/ac ceiling, 1,150c/bu spot, a 40 lb/ac N credit and a 30 lb/ac N reference. It is row/stubble, lightly pollination-dependent and storage-sensitive, and it has IP and high-oleic programmes.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `get_crop_guide` `src/farmbench/tools/registry/observability.ts#getCropGuide` (order 7.5, domain `observe`, phase `*`); `get_field_status` reads `buildObservation` |
| Catalog identity | Pass | `src/farmbench/catalog/data/crops/soybean.json` - id/name/GDD/window/seed/yield/price/N fields as claimed |
| Canonical id set | Pass | `src/farmbench/catalog/schemas.ts#CROP_IDS` includes `soybean`; `#isCatalogCropId` membership |
| Loader | Pass | `src/farmbench/catalog/crops.ts#loadCropCatalog` validates every row; `#findCropDefinition` guards on `isCatalogCropId` first |
| Seed population | Pass | `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`: 140,000 seeds/ac (count form), band 90,000-220,000 planted, stand 0.875 -> 122,500 |
| GDD uniqueness | Pass | Soybean is 10/30/1200; only soybean has that triple (`soybean.json` vs sibling rows) |
| Ceiling/price | Pass | 70 bu/ac, 1,150c/bu - values are soybean's own row, not defaults |
| Pollination/storage flags | Pass | flags `row_crop`,`stubble_crop`,`pollination_dependent`,`storage_sensitive`; `pollination_effect: light`; loader cross-check `src/farmbench/catalog/loader.ts` requires flag/effect agreement; `src/farmbench/catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS` mirrors it |
| Varieties | Pass (Low drift SBA-08) | `src/farmbench/engine/varieties.ts#VARIETIES` has `soybean-2.0mg` (1300 GDD) and `soybean-2.8mg` (1450); `#varietiesForCrop` filters by cropId |
| Programmes | Pass | `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` has `ip_soybean` (50c/bu, SKU `seed-soybean`) and `high_oleic_soybean` (75c/bu, `seed-soybean`, segregated storage obligation) |
| Observation | Pass | `get_crop_guide` publishes planting/optimal/harvest windows, run-day conversions, GDD stages, seed rates, flags, varieties, programme list and the 60 lb/bu handling profile; field status publishes predicted flowering |

## Trace

`plant_field` (domain `crops`) -> `src/farmbench/tools/registry.ts#TOOL_REGISTRY` -> `src/farmbench/runner/dispatcher.ts#availableToolsForState` -> `#normalizeToolArgKeys`/`#validateToolArgs` -> `invokeTool` -> `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` -> `src/farmbench/catalog/crops.ts#findCropDefinition` -> `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` -> `src/farmbench/engine/phenology.ts#createCropStand` -> persisted `FarmState.fields[].cropStand` -> `src/farmbench/engine/observe.ts#buildObservation` -> `get_field_status`.

## Findings

- SBA-08 (Low): the guide publishes variety GDD 1,450 for `soybean-2.8mg`, but planting clamps the target to catalog 1,200 +/- 10% (`src/farmbench/engine/crop-completion.ts#VARIETY_GDD_TARGET_BAND_FRACTION` = 0.1, `#clampVarietyGddTarget`), so 1,450 settles as 1,320.
- SBA-06/SBA-07 are assigned to stage 10 (programme settlement).

## Notes

The catalog `handling_class` for soybean is `grain`, not `oilseed` (the prompt calls it a 60 lb/bu oilseed profile); the 60 lb/bu test weight is correct and is read from `src/farmbench/catalog/data/grain-handling.json`. No runtime probe of the guide/status tools was made.
