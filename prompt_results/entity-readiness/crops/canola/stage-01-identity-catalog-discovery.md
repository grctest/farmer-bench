# Stage 01 - Identity, catalog and discovery (canola)

**Stage question:** Is `canola` a single, discoverable spring-type catalog entity with a unique 5/30/1,100 GDD basis, the 5.5 lb/ac seed rate, a 60 bu/ac and 1,050c/bu bushel basis, the `fs25_boosted` pollination flag, storage sensitivity and a distinct oil programme?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass (static identity) | source-verified |
| Repeatable & economical | N/A (identity stage) | source-only |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Catalog row `id: canola`, `name: Canola/rapeseed (spring type)` | `src/farmbench/catalog/data/crops/canola.json:2-3` | source-verified | present |
| GDD base 5, upper 30, 1,100 C-days, season basis, no vernalization | `canola.json:4-10` | source-verified | present |
| Planting window Mar 15 - Apr 15, optimum Apr 1-15 | `canola.json:11-31` | source-verified | present |
| Seed rate 5.5 lb/ac, 0.65 final stand, 7 L/ha reference | `canola.json:33-43` | source-verified | present |
| Harvest window Jul 25 - Aug 15 | `canola.json:45-58` | source-verified | present |
| Yield ceiling 60 bu/ac | `canola.json:59-62` | source-verified | present |
| Base price 1,050 cents, unit `bu` | `canola.json:64-68` | source-verified | present |
| Pollination effect `fs25_boosted` | `canola.json:71` | source-verified | present |
| Flags `pollination_dependent`, `storage_sensitive` | `canola.json:72` | source-verified | present |
| N reference 80 lb/ac | `canola.json:103` | source-verified | present |
| `CROP_IDS` includes `canola` | `src/farmbench/catalog/schemas.ts:51` | source-verified | present |
| Specialty + storage-sensitive identity sets include `canola` | `src/farmbench/catalog/crops.ts:225`, `:252` | source-verified | present |
| Seed count 110,000 seeds/lb; 5.5 lb/ac = 605,000 seeds/ac in the 300k-1.2M band | `src/farmbench/catalog/seed-populations.ts:71`, `:116-120`, `:229` | source-verified | accepted |
| 50 lb/bu bushel weight | `src/farmbench/core/units.ts:36` | source-verified | present |
| `canola_oil` identity-preserved programme with `seed-canola`, oil-quality spec, 120c/bu premium | `src/farmbench/engine/specialty-contracts.ts:923-942` | source-verified | present |
| Spring-type varieties (early 1,000 GDD, full 1,100 GDD) | `src/farmbench/engine/varieties.ts:165-185` | source-verified | present |
| Oilseed handling profile: 50 lb/bu, 10-15% harvest, 8-9% ideal, 13% severe | `src/farmbench/catalog/data/grain-handling.json` (`crop_id: canola`) | source-verified | present |
| Grain header scope includes canola | `src/farmbench/catalog/data/equipment.json` (`grain_header_20ft`) | source-verified | present |
| `get_crop_guide` / `get_field_status` registered | `src/farmbench/tools/registry/observability.ts:460-462`, `:1633-1635` | source-verified | present |

## End-to-end trace

`loadCropCatalog` -> `parseCropCatalog` -> `findCropDefinition` -> `seedPopulationForCrop` (`seed-populations.ts:229`) -> `get_crop_guide` / `get_field_status` -> agent sees window, stages, GDD, pollination flag, bushel price.

## Source-verified specifics

- The spring type has `vernalization_included: false`, so no chilling requirement is applied; this is correct for a spring canola.
- Canola is **not** a stubble crop (its flags omit `stubble_crop`), and it is deliberately absent from `MULCH_BONUS_CROPS` (`src/farmbench/engine/timing-curves.ts:1141-1150`) - an intentional difference from sunflower, not a defect.
- `canola` is not a flower id, so it never enters the ornamental paths.

## Gaps

- None at identity level. The `markets.ts` fallback literal is a Low drift finding (CAN-05), overridden by the catalog in live runs (`src/farmbench/engine/scenario.ts:637-644`).
