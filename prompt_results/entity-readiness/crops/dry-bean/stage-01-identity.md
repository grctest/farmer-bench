# Stage 1 — Identity, catalog and discovery

## Scope

Verify that `dry_bean` ("Dry beans") is a first-class catalog crop with its window, GDD
basis, 105,000 seeds/ac and 0.875 final-stand fraction, `storage_sensitive` flag, 60 lb/bu
grain profile, 170 final planting day, and that `get_crop_guide` / `get_field_status`
publish it.

## Evidence matrix

| Claim | Evidence | Source anchor |
|---|---|---|
| Catalog id `dry_bean`, name `Dry beans` | source-verified | `src/farmbench/catalog/data/crops/dry_bean.json` |
| `CROP_IDS` includes `dry_bean` | source-verified | `src/farmbench/catalog/schemas.ts` (`CROP_IDS`) |
| `loadCropCatalog` / `findCropDefinition` resolve it | source-verified | `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#findCropDefinition` |
| GDD 10/30 °C, 1,100 °C-days, no vernalization | source-verified | `dry_bean.json` `gdd` |
| Planting window May 15 – Jun 20, optimum May 25 – Jun 5 | source-verified | `dry_bean.json` `planting.window` / `optimal_window` |
| Harvest window Sep 20 – Oct 20 | source-verified | `dry_bean.json` `harvest.window` |
| 105,000 seeds/ac, `typical_final_stand_fraction` 0.875 | source-verified | `dry_bean.json#planting` |
| Yield ceiling 2,000 lb/ac, base price 35 ¢/lb, N reference 40 lb/ac | source-verified | `dry_bean.json` |
| `storage_sensitive` flag mirrored by `STORAGE_SENSITIVE_CROP_IDS` | source-verified | `src/farmbench/catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS`, `#isStorageSensitiveCrop`, `parseCropCatalog` mirror check |
| Grain profile 16–22 % harvest, 15–16 % ideal, 15 % safe, 22 % severe, 60 lb/bu | source-verified | `src/farmbench/catalog/data/grain-handling.json` (`crop_id: "dry_bean"`) |
| 35 °C drying-air ceiling | source-verified | `src/farmbench/engine/drying.ts#DRY_BEAN_MAX_DRYING_AIR_TEMP_C`, `#maxDryingAirTempCForCrop` |
| Final planting day 170 | source-verified | `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS` (source: `NON_RMA_FINAL_PLANTING_DAYS`) |
| Seed count 3,500 seeds/lb; band 60,000–180,000 seeds/ac | source-verified | `src/farmbench/catalog/seed-populations.ts#seedCountRow`, `#SEED_POPULATION_BANDS` |
| `get_crop_guide` publishes stage alias map `pod fill → grain_fill` | source-verified | `src/farmbench/tools/registry/observability.ts#getCropGuide` |
| 0.875 final-stand fraction now priced into yield | source-verified | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (`yieldPopulationFactor = planterPopulationFactor * finalStandFraction`) |

## Trace

- **Exposed** — one catalog row, `CROP_IDS` membership, registered `get_crop_guide`
  (order 7.5, phase `*`) and `get_field_status` (order ~5) in the `observe` domain.
- **Reachable** — both tools are read-only `observe` entries available in every phase.
- **Executed** — `loadCropCatalog` parses the JSON, `findCropDefinition` resolves by id;
  the `storage_sensitive` identity is mirrored to the engine through
  `isStorageSensitiveCrop`.
- **Effective** — the grain profile drives the harvest moisture band, drying gate and
  test weight; the 0.875 stand fraction is applied to `yieldPotentialPerAcre` (this
  closes the earlier caveat that only canola took the haircut).
- **Observable** — `get_crop_guide` derives stage targets from the catalog and publishes
  the `pod fill → grain_fill` alias; `get_field_status` publishes the window, stage and
  predicted flowering.
- **Settled and durable** — catalog identity is static; no ledger effect.
- **Repeatable and economical** — identity is seed-independent.

## Verdict

**Fully functional** (source-verified). No runtime probe.
