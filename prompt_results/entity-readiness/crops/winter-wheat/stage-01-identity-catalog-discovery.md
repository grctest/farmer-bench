# Stage 01 - Identity, catalog and discovery (`winter_wheat`)

- **Verdict:** Fully functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** catalog id `winter_wheat`, name `Winter wheat`; `loadCropCatalog`/`findCropDefinition`; `CROP_IDS`; `get_crop_guide`/`get_field_status`; `seedPopulationForCrop` 1.35M seeds/ac; stubble/storage/`straw_yielding`; GDD 0/25/1,650; `vernalization = TRUE` (only crop); 80 bu/ac ceiling; `year_offset = 1` harvest discoverable; straw byproduct registered as a sellable lot.

## Claimed behaviour

Winter wheat should be one canonical catalog row with a unique vernalized GDD basis, a cross-year harvest definition the agent can see, and a real straw product.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `get_crop_guide` `src/farmbench/tools/registry/observability.ts#getCropGuide`; `get_field_status` via `buildObservation` |
| Catalog row | Pass | `src/farmbench/catalog/data/crops/winter_wheat.json` - 0/25/1650, `vernalization_included: true`, Aug 25 - Oct 5 (optimal Sep 1-20), 1,350,000 seeds/ac, 0.85 stand, Jul 5-20 harvest `year_offset: 1`, 80 bu/ac, 600c/bu, 90 lb/ac N reference, flags `stubble_crop`,`storage_sensitive`,`straw_yielding` |
| Canonical id | Pass | `src/farmbench/catalog/schemas.ts#CROP_IDS` includes `winter_wheat` |
| Loader/guard | Pass | `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#findCropDefinition` |
| Seed population | Pass | `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`: 1,350,000 seeds/ac, band 800,000-2,200,000, final stand 1,147,500 |
| GDD uniqueness | Pass | 0/25/1650 is winter wheat's own triple |
| Vernalization uniqueness | Pass | only `winter_wheat.json` sets `vernalization_included: true`; `winter_wheat` is the only long-day crop (`lat.md/crops.md`) |
| Year-offset discovery | Pass | `get_crop_guide` publishes the harvest window and `harvestHorizon` with `requiresMultiYear` and `enablingTool: 'season --days 730'` (`src/farmbench/tools/registry/observability.ts`, lines 1889-1903) |
| Straw byproduct | Pass (source) | `applyHarvestCompletion` mints `L-<order>-STRAW` (`productId: 'straw-bedding'`) for `straw_yielding`; product exists in `src/farmbench/catalog/data/products/bedding.json` |
| Varieties | Pass | `src/farmbench/engine/varieties.ts#VARIETIES.winter-wheat-early` gdd 1,650, matching the catalog |

## Trace

`plant_field` -> `TOOL_REGISTRY` -> `src/farmbench/runner/dispatcher.ts#availableToolsForState` -> `#normalizeToolArgKeys`/`#validateToolArgs` -> `invokeTool` -> `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` -> `src/farmbench/catalog/crops.ts#findCropDefinition` -> `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` -> `src/farmbench/engine/phenology.ts#createCropStand` (sets `vernalizationIncluded` for winter wheat) -> persisted stand -> `buildObservation` -> `get_field_status`.

## Findings

No identity finding. The horizon consequences of `year_offset: 1` are reported at stages 06, 07 and 08 (WW-01, WW-03).

## Notes

The catalog `harvest` block is `date_range` with `year_offset: 1`, and `src/farmbench/engine/run-config.ts#HARVEST_HORIZON_REQUIREMENTS.winter_wheat` records the 730-day requirement. No runtime probe.
