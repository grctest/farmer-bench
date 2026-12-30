# Stage 1 — Identity, catalog and discovery

**Verdict: Fully functional** (source-verified). No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
| --- | --- | --- |
| Catalog id `cover_mix`, display name "Cover crop mixes (crimson clover / rye / radish)" | `src/farmbench/catalog/data/crops/cover_mix.json` | source-verified |
| `CROP_IDS` includes `cover_mix` | `src/farmbench/catalog/schemas.ts#CROP_IDS` | source-verified |
| Catalog loader loads it | `src/farmbench/catalog/crops.ts#loadCropCatalog` / `#findCropDefinition` | source-verified |
| GDD graph: base 0, upper 25, 750 °C-days, `basis: season`, `vernalization_included: false` | `cover_mix.json#gdd` | source-verified |
| Planting window Sep 1 – Oct 5, `optimal_window: null` | `cover_mix.json#planting` | source-verified |
| `interseed_allowed: true` and unique to cover_mix | all `src/farmbench/catalog/data/crops/*.json#planting.interseed_allowed` | source-verified |
| Seed blend rye 70 / crimson_clover 16 / oilseed_radish 7 lb/ac | `cover_mix.json#planting.seed_rates` | source-verified |
| `typical_final_stand_fraction: 0.6`; `fs25_reference_seed_rate: null` | `cover_mix.json#planting` | source-verified |
| `yield_ceiling: null`, `base_price: null`, `nitrogen_credit_lb_ac: 38`, `soil_service_credit_cents_ac: 5000` | `cover_mix.json` | source-verified |
| Seed count rows 18,000 / 60,000 / 25,000 seeds/lb for the three species | `src/farmbench/catalog/seed-populations.ts` (`SEED_COUNT_ROWS`) | source-verified |
| Population acceptance band 1M–5M seeds/ac; planted 2,395,000, final 1,437,000 (accepted) | `seed-populations.ts#seedPopulationForCrop`; arithmetic 70×18,000 + 16×60,000 + 7×25,000 | source-derived |
| `cover_crop` handling class with null moisture/drying/storage fields | `src/farmbench/catalog/data/grain-handling.json` row `cover_mix` | source-verified |
| `get_crop_guide` publishes `coverMixBulletin` (unsellable, harvestMeans, serviceCreditCentsAc, plantingWindow, seedRates, terminationWindow 60–151) | `src/farmbench/tools/registry/observability.ts#get_crop_guide` | source-verified |
| `get_field_status` publishes whole-field `coverMix` block (forage, N-credit potential, service credit, stage, termination window, nextTool) | `observability.ts#get_field_status` | source-verified |
| `get_seed_population_guide` returns summed population/band | `src/farmbench/tools/registry/w3-read-tools.ts#seedPopulationGuideTool` | source-verified |

## Trace

- **Tool/action:** `get_crop_guide` (read-only, phase `*`, domain `observe`) and `get_field_status` (read-only, phase `*`, domain `observe`).
- **Registration:** `src/farmbench/tools/registry/observability.ts` (`get_crop_guide` order 1.98, `get_field_status` order 2.x); no placeholder or shadow registration.
- **Availability predicate:** `phase: '*'`, always available.
- **Handler:** both invoke closures in `observability.ts`; `findCropDefinition(context.catalog.crops, 'cover_mix')`.
- **Engine mutation:** none (read-only).
- **Observation:** `get_field_status` enriches with `coverMix` only for `field.cropStand`. Zone rows show `cropId`/`stage` only (finding F5).
- **Ledger/NAV:** none at this stage.

## Gaps

- Species population rows are not exposed per component in `get_field_status` (F11).
- `get_crop_guide` stage bands use the grain ladder, not `coverMixStageForStand` (F12).
- Whole-field `get_field_status` `coverMix` block does not appear on the default zoned opening field (F5).

**Verdict: Fully functional.** Identity, discovery and catalog data are all present and consistent.
