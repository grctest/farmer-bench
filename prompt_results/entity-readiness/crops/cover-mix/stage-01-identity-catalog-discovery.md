# Stage 1 — Identity, catalog and discovery

**Result: fully functional.** All applicable gates pass on source evidence.

## Evidence matrix

| Claim | Exact source symbol / file | Class |
|---|---|---|
| Catalog id/name | `src/farmbench/catalog/data/crops/cover_mix.json` (`id`, `name`) | source-verified |
| `loadCropCatalog` scans `data/crops/*.json`, checks filename↔id | `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#parseCropCatalog` | source-verified |
| `findCropDefinition` resolves `cover_mix` (canonical-id guard) | `src/farmbench/catalog/crops.ts#findCropDefinition`, `#isCatalogCropId` | source-verified |
| `CROP_IDS` includes `cover_mix` | `src/farmbench/catalog/schemas.ts#CROP_IDS` (line 59) | source-verified |
| `interseed_allowed: true`, unique to this crop | `cover_mix.json` `planting.interseed_allowed`; plant tool guard at `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` (lines 728–743) | source-verified |
| GDD 0/25 °C, 750 °C-days, no vernalization | `cover_mix.json` `gdd`; `src/farmbench/engine/phenology.ts#gddForDay` | source-verified |
| `yield_ceiling: null`, `base_price: null` | `cover_mix.json` | source-verified |
| `nitrogen_credit_lb_ac: 38`, `soil_service_credit_cents_ac: 5000` | `cover_mix.json`; consumed in `src/farmbench/engine/crop-operations.ts#COVER_MIX_NITROGEN_CREDIT_LB_AC`, `#COVER_MIX_SERVICE_CREDIT_CENTS_AC` | source-verified |
| `cover_crop` handling class, all moisture/sale fields null | `src/farmbench/catalog/data/grain-handling.json` (`crop_id: cover_mix`, `handling_class: cover_crop`); `src/farmbench/catalog/grain-handling.ts#GrainHandlingProfileSchema` | source-verified |
| Three seed rows 18,000 / 60,000 / 25,000 seeds/lb | `src/farmbench/catalog/seed-populations.ts#SEED_COUNT_ROWS` (lines 74–76) | source-verified |
| Blend 70/16/7 lb/ac, 0.6 stand fraction, null fs25 rate | `cover_mix.json` `planting.seed_rates`, `typical_final_stand_fraction`, `fs25_reference_seed_rate`; `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` | source-verified |
| `get_crop_guide` exposes window, stages, blend, credits, unsellable, interseed flag | `src/farmbench/tools/registry/observability.ts#getCropGuide`, `coverMixBulletin` (lines 1861–1885) | source-verified |
| `get_field_status` exposes cover-mix window/stage/next tool | `src/farmbench/tools/registry/observability.ts#getFieldStatus`, `coverMix` bulletin (lines 1122–1163) — **only when `field.cropStand.cropId === 'cover_mix'`** (see stage 7/8 and CM-03) | source-verified |

## Complete trace

- **Exposed/Reachable:** `get_crop_guide` and `get_field_status` are single
  registrations at `phase: '*'`, read-only, provider-visible
  (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`,
  `#availableToolsForState`). No placeholder/shadow entry for either.
- **Executed:** guide handler resolves the crop through `findCropDefinition` and
  publishes `plantingWindow`, `seedRates`, `nitrogenCreditLbAc`,
  `serviceCreditCentsAc`, `unsellable: true`, `harvestMeans:
  'termination_or_grazing'`, `economicLoop`, `terminationWindow` (days 60–151),
  `interseedAllowed`. Field-status handler publishes the stand bulletin described
  in stage 7.
- **Effective:** catalog load rejects duplicate ids, ambiguous GDD units
  (`src/farmbench/catalog/crops.ts#assertCanonicalGddUnits`), and out-of-band seed
  populations (`src/farmbench/catalog/seed-populations.ts#assertSeedPopulations`).
  For cover_mix: 70×18,000 + 16×60,000 + 7×25,000 = 2,260,000 planted seeds/ac,
  inside the 1–5 M accepted band; final stand 1,356,000.
- **Settled/durable:** catalog identity is the authority consumed by
  `crop-operations.ts`, `crop-zones.ts`, `forage.ts`, `observe-views.ts`,
  `transfers-night.ts`.
- **Repeatable:** pure loaders; no per-run state.

## Findings

- **CM-07 (Low):** every cover_mix provenance row is `estimate`/`low` (calendar,
  GDD, seeding, seed rate, yield, economics, nitrogen). Source-verified; disclose
  as provisional. Prior audit's CM-01 is unchanged.
- The `get_field_status` bulletin coverage gap is tracked as **CM-03 (Medium)**
  in stages 7/8, not as a stage-1 catalog defect.
