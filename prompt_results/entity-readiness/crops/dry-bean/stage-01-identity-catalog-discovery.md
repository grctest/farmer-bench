# Stage 01 - Identity, catalog and discovery

**Verdict: Fully functional.** Identity, seed population, storage-sensitive flag, grain profile and final-planting date all resolve; no identity finding.

## Claim under test

Catalog ID `dry_bean`, display name `Dry beans`; `loadCropCatalog`/`findCropDefinition` load it; `CROP_IDS` includes it; `get_crop_guide`/`get_field_status` expose window, stages and forecast; `storage_sensitive` is a live branch; final planting day 170 is published; the grain profile is present (16-22% harvest, 15-16% ideal, 15% safe, 60 lb/bu, severe near 22%); the 105,000 seeds/ac population and 0.875 stand load distinctly from other pulses.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Catalog row / display name | Present | `catalog/data/crops/dry_bean.json` - `id: "dry_bean"`, `name: "Dry beans"` | source-verified |
| Loader resolves | Live | `catalog/crops.ts#loadCropCatalog`, `#findCropDefinition` | source-verified |
| `CROP_IDS` includes it | Live | `catalog/schemas.ts#CROP_IDS` | source-verified |
| Seed population | Live | `seed-populations.ts#seedPopulationForCrop`: `seeds/ac` rate 105,000 -> 105,000 planted, band 60,000-180,000, final stand 91,875, accepted; asserted at catalog load | source-verified |
| Distinct from other pulses | Present | Own catalog row, own seed rate and stand fraction (0.875); soybean is 90,000-220,000 at its own rate | source-verified |
| `storage_sensitive` live | Live | `catalog/crops.ts#isStorageSensitiveCrop` -> `STORAGE_SENSITIVE_CROP_IDS`; consumed by `crop-quality.ts#advanceStoredCropQuality`, `market-system.ts` grade ageing and `drying.ts#STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER` (1.25) | source-verified |
| Final planting day 170 | Present | `timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.dry_bean = 170`; `RMA_CROP_PROFILES` has no dry_bean, so the day comes from the non-RMA table | source-verified |
| Grain profile | Present | Grain handling dry_bean: `handling_class: "grain"`, harvest 16-22, ideal 15-16, drying gate 18, severe 22, safe 15, test weight 60/60, drying air < 35 C note | source-verified |
| Discovery `get_crop_guide` | Live | Publishes window, GDD target, stages, `stageAliasMap` (`pod fill -> grain_fill`), economics band | source-verified |
| Discovery `get_field_status` | Live | Stage, GDD, population, predicted flowering, Sclerotinia pressure, rotation pressure | source-verified |

## Trace

- Tools: `get_crop_guide`, `get_field_status` (observe, phase `*`), read-only.
- Registration: `tools/registry/observability.ts#observabilityToolEntries`; `TOOL_BY_NAME` rejects duplicates.
- Seed/population: `catalog/seed-populations.ts#seedPopulationForCrop` with the 3,500 seeds/lb count row.
- Profile: `catalog/grain-handling.ts` loader over `data/grain-handling.json`.

## Notes

- No dry-bean variety rows exist in the engine `VARIETIES` table or the catalog varieties JSON (DRY-09).
- The catalog seed rate is count-form, so no lb/ac conversion is needed at planting.
