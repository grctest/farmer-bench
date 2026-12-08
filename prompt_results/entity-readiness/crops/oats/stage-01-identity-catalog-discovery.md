# Stage 01 — Identity, catalog and discovery (oats)

**Stage question:** Does `oats` resolve as a first-class catalog crop with a correct 2.5 bu/ac seed rate at 32 lb/bu, stubble/storage/straw flags, unique GDD basis, and discoverable guide/field status?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | `get_crop_guide` and `get_field_status` are registered `OrderedToolDefinition`s in `src/farmbench/tools/registry/observability.ts` (guide at ~1633, field status at ~460). |
| Reachable | ✔ | source-verified | `CROP_IDS` includes `oats` (`src/farmbench/catalog/schemas.ts:48`); catalog loader reads `catalog/data/crops/oats.json`. |
| Executed | ✔ | source-verified | `findCropDefinition` and `seedPopulationForCrop` operate on the loaded definition; no shadow registration found. |
| Effective | ◐ | source-verified | Seed conversion uses 32 lb/bu; the final-planting deadline is surfaced in `cropGuide`, but the nurse profile is not (O-03). |
| Observability & recoverable | ◐ | source-verified | Guide publishes window, stages, seed rates, flags, varieties, specialty programmes and handling profile; `finalPlantingDay` is published in `cropGuide` for every crop (`observability.ts:1787`). |
| Settled & durable | ✔ | source-verified | Catalog is static reference data; no settlement. |
| Repeatable & economical | ? | not re-probed | No runtime executed. |

## Trace

`get_crop_guide` (public) → registry entry `observability.ts` → `findCropDefinition` over `context.catalog.crops` → catalog JSON `oats.json` → response assembles `window`, `stages` from `STAGE_GDD_FRACTIONS`, `catalogDetail` (seed rates, flags, varieties, specialty programmes) → observation only, no ledger/NAV.

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Catalog id/name `oats` / `Oats` | `src/farmbench/catalog/data/crops/oats.json` | source-verified | Present |
| `CROP_IDS` contains `oats` | `src/farmbench/catalog/schemas.ts:48` | source-verified | Present |
| Seed rate 2.5 bu/ac | `oats.json` `planting.seed_rates` | source-verified | Present |
| 32 lb/bu seed bushel weight | `src/farmbench/core/units.ts:34` (`BUSHEL_WEIGHT_POUNDS.oats = 32`) | source-verified | Present |
| Seeds/lb 15,500 | `src/farmbench/catalog/seed-populations.ts` `SEED_COUNT_ROWS` | source-verified | Present |
| Planted population = 2.5×32×15,500 = 1,240,000/ac | `seed-populations.ts#seedRateSeedsPerAcre` | source-verified | Arithmetic accepted within band 500k–1.8M |
| GDD 4.4/29/1100, no vernalization | `oats.json` `gdd` | source-verified | Present |
| Flags stubble/storage/straw | `oats.json` `flags` | source-verified | Present |
| Variety resolves | `src/farmbench/engine/varieties.ts:98` (`oats-1100gdd`) | source-verified | Present |
| Food-grade programme | `src/farmbench/engine/specialty-contracts.ts:779` (`food_grade_oats`) | source-verified | Present |
| `seed-oats` SKU exists | `src/farmbench/catalog/data/products/seed.json:70` | source-verified | Present |
| Nurse profile `oats_nurse` | `src/farmbench/engine/intercropping.ts:64` | source-verified | Present but not enumerated in guide |
| Guide publishes final planting day | `src/farmbench/tools/registry/observability.ts` `get_crop_guide` (`cropGuide.finalPlantingDay` at `:1787`, returned at `:1941`) | source-verified | Published for every crop (the `window` object's sorghum-only copy at `:1673-1675` is redundant) |

## Source-verified specifics

- The bu/ac → seeds/ac bridge is crop-specific: `SEED_BUSHEL_CROP.oats = 'oats'` and `BUSHEL_WEIGHT_POUNDS.oats = 32`, so the 32 lb/bu basis is used rather than a 56/60 lb default.
- Replant target matches the same conversion: `REPLANT_TRIGGERS.oats = { threshold 1,054,000, target 1,240,000, deadline 130 }` (`timing-curves.ts:535`).
- The fs25 reference rate (340 L/ha) is provenance-only; `get_crop_guide` labels it "provenance-only FS25 rate; not used for planted population".

## Gaps

- ~~**O-02:** `FINAL_PLANTING_DAYS.oats = 120` (`timing-curves.ts:958`) is not exposed by `get_crop_guide`, unlike sorghum.~~ **Invalidated in the enhancement pass:** `cropGuide.finalPlantingDay` is populated for every crop (`observability.ts:1787`).
- **O-03:** `oats_nurse` is a generic `IntercropId`; the guide's intercrop text is generic and does not name the available companion profiles.
