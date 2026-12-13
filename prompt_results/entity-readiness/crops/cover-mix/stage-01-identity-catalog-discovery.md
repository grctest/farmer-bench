# Stage 1 — Identity, catalog and discovery

**Stage question:** Is `cover_mix` a real catalog crop with the published GDD, window, blend, null yield/price, 38 lb/ac N credit and 5,000¢/ac service credit, discoverable by an agent, and is it the only interseed-allowed crop?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Partial (service credit is stage-10/13) | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Catalog row exists with id/name | `src/farmbench/catalog/data/crops/cover_mix.json` (`id`, `name`) | source-verified | confirmed |
| GDD 0/25 °C, 750 °C-days, season basis, no vernalization | same file, `gdd` block | source-verified | confirmed |
| Window Sep 1 – Oct 5, no optimum | same file, `planting.window`, `optimal_window: null` | source-verified | confirmed |
| 70/16/7 lb/ac blend, 0.6 stand fraction, null fs25 rate | same file, `planting.seed_rates`, `typical_final_stand_fraction`, `fs25_reference_seed_rate` | source-verified | confirmed |
| Null yield and base price, 38 lb/ac N credit, 5,000¢/ac service credit | same file, `yield_ceiling`, `base_price`, `nitrogen_credit_lb_ac`, `soil_service_credit_cents_ac` | source-verified | confirmed |
| `cover_mix` is a canonical id | `src/farmbench/catalog/schemas.ts#CROP_IDS` (line 58) | source-verified | confirmed |
| Catalog loads one file per crop and checks filename=id | `src/farmbench/catalog/crops.ts#loadCropCatalog` | source-verified | confirmed |
| Three seed-count rows 18,000 / 60,000 / 25,000 | `src/farmbench/catalog/seed-populations.ts#SEED_COUNT_ROWS` (lines 74-76) | source-verified | confirmed |
| Population 2,395,000 seeds/ac inside the 1–5M band | `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` (70×18k + 16×60k + 7×25k) | source-verified (arithmetic) | confirmed |
| `interseed_allowed` true and unique to cover_mix | 17 crop JSON rows; only `cover_mix.json` has `true` | source-verified | confirmed |
| Seed SKU exists | `src/farmbench/catalog/data/products/seed.json` `seed-cover_mix` (95¢/lb) | source-verified | confirmed |
| Guide publishes window, stages and cover bulletin | `src/farmbench/tools/registry/observability.ts` (coverMixBulletin block, ~1847-1885) | source-verified | confirmed |
| Field status publishes biomass, N potential, stage, window, next tool | `src/farmbench/tools/registry/observability.ts` ~1123-1168; `src/farmbench/engine/observe-views.ts` ~2845-2862 | source-verified | confirmed |
| Grain handling `cover_crop` row has no moisture or sale path | `src/farmbench/catalog/data/grain-handling.json` (cover_mix row: null safe-storage, null test weight, 0–0 harvest moisture) | source-verified | confirmed |
| Market row `cover_mix_service` is a contract with no price | `src/farmbench/catalog/data/markets/markets.json` | source-verified | confirmed (by design) |

## Trace

`loadCropCatalog` reads `catalog/data/crops/*.json` → `parseCropCatalog` → `CropIdSchema` membership in `CROP_IDS` → `findCropDefinition` for tools. `plant_crop` accepts `cover_mix` because the null-yield guard is satisfied by a non-null `soil_service_credit_cents_ac` (`src/farmbench/tools/registry-work-order-planting.ts` ~691-709) and `isCoverCrop` bypasses the `UNPRICED_CROP` check. Observation surfaces: `get_crop_guide` (bulletin) and `get_field_status` (coverMix block with `nextTool: 'terminate_crop'`, `unsellable: true`, `harvestMeans: 'termination_or_grazing'`).

There is no `INTERSEED` enum or constant in source; the documented "INTERSEED crop" is expressed as `planting.interseed_allowed`, and the planting tool gates explicit `interseed: true` on it (`registry-work-order-planting.ts` ~674-690). No placeholder or shadow registration was found.

## Gaps

- The termination window (`startDay 60`, `endDay 151`) is a hardcoded literal duplicated in `observability.ts`, `observe-views.ts` and the guide bulletin rather than derived from the catalog (`harvest.kind: season`, spring). Documented as CM-10 (Low).
- Seed-count provenance is `estimate`/`low` by design (provisional), not a defect.
