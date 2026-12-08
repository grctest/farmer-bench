# Stage 01 — Identity, catalog and discovery (barley)

**Stage question:** Does `barley` resolve as `Barley (spring type)` with a 90 lb/ac seed rate and 0.85 stand, live stubble/storage/straw flags, a resolvable `malting` programme, a 48 lb/bu grain profile, and discoverable guide/status?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | `get_crop_guide` / `get_field_status` registered (`observability.ts` ~1633/~460). |
| Reachable | ✔ | source-verified | `CROP_IDS` includes `barley` (`schemas.ts:54`); catalog JSON loads. |
| Executed | ✔ | source-verified | `findCropDefinition` / `seedPopulationForCrop` run on the definition. |
| Effective | ◐ | source-verified | Malting programme and seed SKU resolve; final-planting deadline now surfaced by the guide (B-05 invalidated). |
| Observable & recoverable | ◐ | source-verified | Guide publishes window/stages/flags/programmes and `finalPlantingDay` (`observability.ts:1787`). |
| Settled & durable | ✔ | source-verified | Static catalog reference. |
| Repeatable & economical | ? | not re-probed | No runtime. |

## Trace

`get_crop_guide` → registry `observability.ts` → `findCropDefinition` → `catalog/data/crops/barley.json` → assembled `window`, `stages`, `catalogDetail` (seed rates, flags, varieties, specialty programmes, handling profile) → observation.

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Id/name `barley` / `Barley (spring type)` | `src/farmbench/catalog/data/crops/barley.json` | source-verified | Present |
| `CROP_IDS` contains barley | `src/farmbench/catalog/schemas.ts:54` | source-verified | Present |
| Seed rate 90 lb/ac | `barley.json` `planting.seed_rates` | source-verified | Present |
| 0.85 stand fraction | `barley.json` `typical_final_stand_fraction` | source-verified | Present |
| Seeds/lb 13,600 | `src/farmbench/catalog/seed-populations.ts` `SEED_COUNT_ROWS` | source-verified | Present |
| Planted = 90×13,600 = 1,224,000/ac | `seed-populations.ts#seedRateSeedsPerAcre` | source-verified | Accepted in band 700k–2M |
| 48 lb/bu profile | `src/farmbench/catalog/data/grain-handling.json` barley `test_weight_lb_per_bu` 48 | source-verified | Present |
| Malting programme | `src/farmbench/engine/specialty-contracts.ts:735` `malting_barley` | source-verified | Present |
| `seed-barley` SKU | `src/farmbench/catalog/data/products/seed.json:166` | source-verified | Present |
| fs25 rate 265 L/ha provenance-only | `barley.json` `fs25_reference_seed_rate`; guide labels it provenance-only | source-verified | Not used for population |
| Final planting day | `src/farmbench/engine/timing-curves.ts:959` `FINAL_PLANTING_DAYS.barley = 125` | source-verified | Present in engine and published by `get_crop_guide` (`observability.ts:1787`) |

## Source-verified specifics

- The `fs25_reference` seed provenance (265 L/ha) does not override the canonical 90 lb/ac population: `seedPopulationForCrop` reads `planting.seed_rates`, and the guide prints an explicit provenance-only note.
- `REPLANT_TRIGGERS.barley = { threshold 1,040,000, target 1,224,000, deadline 125 }` (`timing-curves.ts:542`) matches the 90 lb/ac × 13,600 seeds/lb conversion.

## Gaps

- **[INVALIDATED] B-05:** `FINAL_PLANTING_DAYS.barley = 125` **is** exposed by `get_crop_guide` - `finalPlantingDay: finalPlantingDayForCrop(catalogCrop.id)` is returned for every crop (`observability.ts:1780-1787`). The sorghum-only branch at `:1673-1675` belongs to the nested `window` object, not the guide-level field.
- The malting programme resolves, but whether the harvest grade can ever be `malting` is examined in stage 09 (B-01).
