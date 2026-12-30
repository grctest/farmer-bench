# Stage 1 — Identity, catalog and discovery

**Outcome:** fully functional (source-verified), with Low findings SB-10 (two
variety authorities) and SB-06 (`weatherYearFor` dead export).

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Catalog id `soybean`, name `Soybeans` loaded | source-verified | `src/farmbench/catalog/data/crops/soybean.json`; `catalog/crops.ts#loadCropCatalog`, `#findCropDefinition` | pass |
| `CROP_IDS` includes `soybean` | source-verified | `catalog/schemas.ts#CROP_IDS` (17-id closed union) | pass |
| GDD 10/30 °C, 1,200 °C-days, `basis: season`, no vernalization | source-verified | `crops/soybean.json` gdd block | pass |
| Ceiling 70 bu/ac, spot 1,150 ¢/bu, N reference 30 lb/ac, N credit 40 lb/ac | source-verified | `crops/soybean.json`; `engine/nutrient-recommendations.ts#SOYBEAN_NITROGEN_CREDIT_LB_AC` | pass |
| Flags `row_crop`, `stubble_crop`, `pollination_dependent`, `storage_sensitive`; `pollination_effect: light` | source-verified | `crops/soybean.json`; `catalog/crops.ts#isStorageSensitiveCrop`; loader pollination-flag parity check | pass |
| Seed population 140,000 seeds/ac; final stand 122,500 (0.875) | source-verified | `catalog/seed-populations.ts#seedPopulationForCrop`, `#SEED_POPULATION_BANDS.soybean` | pass |
| Harvest window Sep 25–Nov 15 (`date_range`, year_offset 0); planting May 10–Jun 25; optimum May 20–Jun 5 | source-verified | `crops/soybean.json` | pass |
| Engine varieties `soybean-2.0mg`, `soybean-2.8mg` | source-verified | `engine/varieties.ts#VARIETIES`, `#varietiesForCrop` | pass (see SB-10) |
| Catalog variety `soybean_early_group_1` accepted by `plant_field` | source-verified | `catalog/data/varieties/varieties.json`; `tools/registry-work-order-planting.ts` | SB-10 |
| Specialty programmes `ip_soybean` (+50 ¢/bu) and `high_oleic_soybean` (+75 ¢/bu), approved SKU `seed-soybean`, isolation/cleanout/off-type docs | source-verified | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | pass |
| `get_crop_guide` exposes window, stages/GDD targets, base price, handling profile, flags, pollination, N credit, varieties, specialty programmes, provenance gaps | source-verified | `tools/registry/observability.ts#getCropGuide` | pass |
| `get_field_status` exposes crop id/stage, predicted flowering, water stress, harvest window, seven-day predicted harvest moisture | source-verified | `tools/registry/observability.ts#getFieldStatus`; `tools/registry/w3-read-tools.ts#predictedHarvestMoistureFor` | pass |

## End-to-end trace

- **Tool/schema**: `get_crop_guide` (order 7.5, phase `*`, domain `observe`,
  read-only, provider schema generated closed from `fallbackArgKeysFor`);
  `get_field_status` (order 1.5, phase `*`).
- **Registry/availability**: both in `observabilityToolEntries` and admitted by
  `tools/registry.ts#providerVisibleTools` / `availableToolsForState` with no
  state prerequisite.
- **Handler**: `getCropGuide` calls `findCropDefinition`; `getFieldStatus`
  reads `field.cropStand` and the catalog definition.
- **Engine reads**: `loadCropCatalog` → `CropDefinition`; `seedPopulationForCrop`;
  `varietiesForCrop`; `SPECIALTY_PROGRAMME_TERMS`.
- **Observation**: windows, stages, yield ceiling, base price, handling
  profile, flags, pollination sensitivity, specialty programmes and
  `provenanceGaps` are all returned.
- **Settlement/NAV**: read-only; no mutation.
- **Invariants**: catalog cross-reference/flag parity enforced at bundle load.

## Notes

- The 1,200 °C-day value is shared with sunflower (explicit catalog row, not a
  default fallback); the 70 bu/ac ceiling is soybean-unique among saleable
  grains.
- Soybean provenance is `confidence: low` on calendar, GDD, seeding, yield,
  economics and nitrogen. `get_crop_guide` publishes the provenance and
  `provenanceGaps`, so the published magnitudes stay surfaced as estimates.
- SB-10: `get_crop_guide` lists only the engine variety list, while
  `plant_field` also accepts the catalog `soybean_early_group_1`.
- SB-06: the prompt's newly exported `weather.ts#weatherYearFor` still has no
  caller.

