# Stage 01 - Identity, catalog and discovery (sunflower)

**Stage question:** Is `sunflower` a single, discoverable OILSEED catalog entity with a unique GDD basis, 22,000 seeds/ac, a 2,200 lb/ac and 25c/lb pound basis, the `fs25_boosted` pollination flag, a storage profile and a distinct oil programme?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass (identity is static catalog truth) | source-verified |
| Repeatable & economical | N/A (identity stage) | source-only |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Catalog row `id: sunflower`, `name: Sunflowers` | `src/farmbench/catalog/data/crops/sunflower.json:2-3` | source-verified | present |
| GDD base 6.7, upper 38, 1,200 C-days, season basis, no vernalization | `sunflower.json:4-10` | source-verified | present |
| Planting window May 1 - Jun 15, optimum May 10-30 | `sunflower.json:11-31` | source-verified | present |
| Seed rate 22,000 seeds/ac, 0.9 final stand, 143 L/ha reference | `sunflower.json:33-43` | source-verified | present |
| Harvest window Oct 1 - Nov 10 | `sunflower.json:45-58` | source-verified | present |
| Yield ceiling 2,200 lb/ac | `sunflower.json:59-62` | source-verified | present |
| Base price 25 cents, unit `lb` | `sunflower.json:64-68` | source-verified | present |
| Pollination effect `fs25_boosted` | `sunflower.json:71` | source-verified | present |
| Flags `row_crop`, `stubble_crop`, `pollination_dependent`, `storage_sensitive` | `sunflower.json:72-77` | source-verified | present |
| N reference 50 lb/ac | `sunflower.json:108` | source-verified | present |
| `CROP_IDS` includes `sunflower` | `src/farmbench/catalog/schemas.ts:50` | source-verified | present |
| Specialty + storage-sensitive identity sets include `sunflower` | `src/farmbench/catalog/crops.ts:223`, `:259` | source-verified | present |
| Seed-population count 6,000 seeds/lb and 12k-40k band | `src/farmbench/catalog/seed-populations.ts:84`, `:163-167` | source-verified | 22,000 within band |
| `sunflower_oil` identity-preserved programme with `seed-sunflower`, oil spec, 120c/bu premium | `src/farmbench/engine/specialty-contracts.ts:857-880` | source-verified | present |
| Varieties for the crop (early 1,100 GDD, full 1,250 GDD) | `src/farmbench/engine/varieties.ts:140-161` | source-verified | present |
| Oilseed handling profile: 28-32 lb/bu, 15-25% harvest, 8-10% ideal, 15% severe | `src/farmbench/catalog/data/grain-handling.json` (`crop_id: sunflower`) | source-verified | present |
| `get_crop_guide` and `get_field_status` registered | `src/farmbench/tools/registry/observability.ts:460-462`, `:1633-1635` | source-verified | present |

## End-to-end trace

`loadCropCatalog` -> `parseCropCatalog` (`src/farmbench/catalog/crops.ts`) -> `findCropDefinition` -> `seedPopulationForCrop` (`seed-populations.ts:229`) -> `get_crop_guide` (`observability.ts:1633`) / `get_field_status` (`observability.ts:460`) -> agent reads window, stages, GDD, pollination flag and price unit.

## Source-verified specifics

- The oilseed `sunflower` is distinct from the ornamental `sunflower_flowers`; the flower contract's `isFlowerCropId` rejects oilseed sunflower because its base price is per pound (`lat.md/flowers.md:17`).
- `sunflower` is a `stubble_crop`, so it is in `MULCH_BONUS_CROPS` (`src/farmbench/engine/timing-curves.ts:1146`) - unlike `canola`, which is not.
- Market state is seeded from the catalog price in a live run (`src/farmbench/engine/scenario.ts:637-644`), so the pound price (25) is the runtime base, not the stale `DEFAULT_PRICE_PROFILES` fallback (2,000) at `src/farmbench/engine/markets.ts:318-321`.

## Gaps

- None at identity level. The `markets.ts` fallback literal is a Low observability/catalog drift finding (SUF-07), not an identity failure, because live runs override it from the catalog.
