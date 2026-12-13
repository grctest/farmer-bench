# Stage 2 - Seed populations and planting rates

Each flower crop must resolve a real population row, a seeds-per-unit figure must be published, varieties must be rankable, and the population must reach the persisted stand.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Population row per flower crop | Pass | source-verified | `src/farmbench/catalog/seed-populations.ts:168-175`: `cut_flowers` 30,000-80,000, `sunflower_flowers` 12,000-35,000, basis `planted` |
| Rows validate at load | Pass | source-verified | `#assertSeedPopulations:267-282` called from `src/farmbench/catalog/crops.ts:110` |
| Seeds-per-acre conversion | Pass for seed SKUs | source-verified | `#seedRateSeedsPerAcre:203-221` handles `seeds/ac`, `lb/ac`, `bu/ac`; the 45,000/18,000 seeds/ac crop rates match the catalog notes |
| Plug unit conversion | **Absent** | source-verified | Unit `cell` hits the `rate.unit !== 'bu/ac'` return `null` (`seed-populations.ts:217`); no cells-to-plants metadata exists |
| Distinct varieties exposed | Pass | source-verified | `src/farmbench/engine/varieties.ts#varietiesForCrop`, `#rankVarieties`; flower rows in `varieties.json` |
| Population reaches the stand | Partial | source-verified | `src/farmbench/engine/crop-completion.ts#createCropStand` call at `:1100-1148` receives `populationFactor` (`:1116`) and `targetPlantsPerAcre` only from the caller or the canola branch (`:1029-1032`, `:1117-1121`) |
| Flower band drives the stand target | **No** | source-verified | The band is read only for validation/warnings in `src/farmbench/tools/registry-work-order-planting.ts:981-1008`, `1039-1048` |

## Full trace

- **Public tool:** `plant_field`/`create_plant_work_order`; `get_seed_population_guide`.
- **Handler:** `registry-work-order-planting.ts:880-1140`.
- **Mutation:** `WorkOrderEffectData` (`seedExpenseCents`, target population), then `CropStand` at completion (`crop-completion.ts:1100-1148`).
- **Night caller:** `runScheduler` completes the order; crop development reads the stand.
- **Observation:** population warning string (`registry-work-order-planting.ts:1042-1048`); seed guide (`w3-read-tools.ts:381`).
- **Ledger effect:** seed expense at planting (`registry-work-order-planting.ts:1655-1664`).
- **Source symbols:** `seedPopulationForCrop`, `seedRateSeedsPerAcre`, `seedPopulationBandFor`, `createCropStand`, `varietiesForCrop`, `rankVarieties`.
- **Evidence class:** source-verified.

## Analysis

The bands exist and gate load, and the seed-rate conversion is real for seed units. The stand link is thinner than the brief asks: only canola writes a catalog-derived `targetPlantsPerAcre`; for flowers the band is a warning, and the stand's target population is whatever the caller declares (or nothing). A plug has no conversion at all, so its population can never be computed.

## Stage findings

- **FLW-02 (Medium):** the flower population row does not set the persisted stand target.
- **FLW-01 (High):** plug populations are not representable.
