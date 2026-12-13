# Stage 01 - Identity, catalog and discovery (`sorghum`)

- **Verdict:** Fully functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** id `sorghum`, name `Sorghum (millet)`; `loadCropCatalog`/`findCropDefinition`; `CROP_IDS`; `get_crop_guide`/`get_field_status`; 70,000 seeds/ac; stubble/storage flags; GDD 10/38/1,300; 110 bu/ac ceiling; 450c/bu; **no `WATER_STRESS_KY` entry** and generic fallback; no seed/programme alias collapses it into corn.

## Claimed behaviour

Sorghum should be one canonical row with a unique high-heat GDD basis and a 56 lb/bu handling profile, distinct from corn.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `get_crop_guide` `src/farmbench/tools/registry/observability.ts#getCropGuide`; `get_field_status` via `buildObservation` |
| Catalog row | Pass | `src/farmbench/catalog/data/crops/sorghum.json` - 10/38/1300, May 15 - Jul 5 (optimal May 25 - Jun 20), 70,000 seeds/ac, 0.85 stand, Sep 15 - Oct 31 harvest, 110 bu/ac, 450c/bu, 100 lb/ac N reference, flags `stubble_crop`,`storage_sensitive` |
| Canonical id | Pass | `src/farmbench/catalog/schemas.ts#CROP_IDS` includes `sorghum` |
| Loader | Pass | `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#findCropDefinition` |
| Seed population | Pass | `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`: 70,000 seeds/ac, band 40,000-150,000, final stand 59,500 |
| GDD uniqueness | Pass | 10/38/1300 is sorghum's own triple |
| Ceiling/price | Pass | 110 bu/ac, 450c/bu (distinct from corn's 460c spot reference) |
| Handling profile | Pass | `src/farmbench/catalog/data/grain-handling.json` sorghum 56 lb/bu, severe 18%, safe 13-13.5% |
| Flags | Pass | stubble/storage; `STORAGE_SENSITIVE_CROP_IDS` contains sorghum |
| Varieties | Pass | `src/farmbench/engine/varieties.ts#VARIETIES.sorghum-1300gdd` matches the catalog GDD |
| Specialty programme | Pass | `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS.ip_sorghum` (40c/bu, SKU `seed-sorghum`) |
| No corn alias | Pass | separate catalog id, seed product `seed-sorghum`, market crop `sorghum` (`src/farmbench/engine/markets.ts#marketCrop` maps only `corn_early` -> corn and `winter_wheat` -> wheat) |

## Trace

`plant_field` -> `TOOL_REGISTRY` -> `src/farmbench/runner/dispatcher.ts#availableToolsForState` -> `#normalizeToolArgKeys`/`#validateToolArgs` -> `invokeTool` -> `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` -> `src/farmbench/catalog/crops.ts#findCropDefinition` -> `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` -> `src/farmbench/engine/phenology.ts#createCropStand` -> persisted stand -> `buildObservation` -> `get_field_status`.

## Findings

No identity finding. The prompt's "no `WATER_STRESS_KY` entry" premise is stale: the current source has an explicit `sorghum` entry (see stage 04 and verification).

## Notes

`get_crop_guide` publishes the sorghum final planting day explicitly (`catalogCrop.id === 'sorghum'` special case in `getCropGuide`). No runtime probe.
