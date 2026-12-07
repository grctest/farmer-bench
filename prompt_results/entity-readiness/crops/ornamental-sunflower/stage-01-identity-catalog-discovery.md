# Stage 01 — Identity, catalog and discovery, distinct from oilseed `sunflower` (`sunflower_flowers`)

## Stage question
Is `sunflower_flowers` a separate catalog crop (not an alias of `sunflower`) with a bloom window, Celsius GDD, `flowering` maturity, a stem/bunch unit and bunch price, a seed/plug identity, and no bushel/test-weight/oilseed alias?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | `CROP_IDS` includes the id; catalog row loads |
| Reachable | Pass | source-verified | `findCropDefinition` resolves |
| Executed | Pass | source-verified | loader parses row |
| Effective | Pass | source-verified | units/basis consumed by engine |
| Observable & recoverable | Pass (partial) | source-verified | field status; guide omits cut plan |
| Settled & durable | n/a | — | identity |
| Repeatable & economical | n/a | — | identity |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Distinct id in `CROP_IDS` | `src/farmbench/catalog/schemas.ts:44`, entry `:60` | source-verified | true |
| Flower id set | `src/farmbench/catalog/schemas.ts:68` | source-verified | true |
| Catalog row (3 cuts, flowering maturity, bunch/ac, bunch price, fs25_boosted) | `src/farmbench/catalog/data/crops/sunflower_flowers.json` | committed-artifact | true |
| GDD Celsius per-cut | same: `base_c=6.7`, `upper_c=38`, `to_maturity_c_days=720`, `basis="per_cut"` | committed-artifact | true |
| Seed population row | `src/farmbench/catalog/seed-populations.ts:173` | source-verified | true |
| Seed/plug SKUs | `src/farmbench/catalog/data/products/seed.json:262` (`seed-sunflower_flowers`), `:294` (`plug-sunflower_flowers`) | committed-artifact | true |
| Varieties | `src/farmbench/catalog/data/varieties/varieties.json:115,125` | committed-artifact | true |
| Transplant programme | `src/farmbench/engine/transplants.ts:58` | source-verified | true |
| **No water-stress alias to oilseed** | `src/farmbench/engine/yield.ts:235` returns the crop id itself, not `sunflower` | source-verified | true |
| **No seed bushel alias** | `src/farmbench/catalog/seed-populations.ts:89` (`SEED_BUSHEL_CROP` excludes flowers) | source-verified | true |
| **Market unit is bunch, not lb/bu** | `src/farmbench/engine/markets.ts:256,388-394` | source-verified | true |
| **Bushel-only gates reject the bunch** | `src/farmbench/engine/market-sale-paths.ts:289-300` | source-verified | true |
| **Ornamental handling, not oilseed self-heating** | `src/farmbench/catalog/data/grain-handling.json` `sunflower_flowers` profile `handling_class="ornamental"`; decay branches flower first at `crop-quality.ts:1227-1232` | source-verified | true |
| Display name | catalog `"Ornamental sunflowers (cut stems)"` vs prompt "Ornamental/sunflower cut flowers" | source-verified | drift (Low) |
| Crop guide omits cut plan | `src/farmbench/tools/registry/observability.ts:1633-1860` | source-verified | gap |

## End-to-end trace (identity)
`get_crop_guide`/`get_field_status` → `observability.ts` → `findCropDefinition` → `sunflower_flowers.json`. Seeding: `plant_crop` → `isCropId` → `CROP_IDS` → seed SKU. Sale: `sell_direct`/`settle_florist_demand` → `isFlowerLot`/`isFlowerCropId` → bunch unit. Mass paths: `bushelOnlyLotBlock` rejects.

## Source-verified specifics
- `sunflower_flowers` and `sunflower` are separate `CROP_IDS` entries with separate catalog rows, seed SKUs, and handling classes. `waterStressCropIdFor('sunflower_flowers')` returns `'sunflower_flowers'`, not `'sunflower'`.
- Oilseed `sunflower` keeps its lb/bu and self-heating paths; the flower id is explicitly diverted to the ornamental branch.

## Gaps
- OS-NAME-01 (Low) display-name drift.
- OS-GUIDE-01 (Low) guide omits cut windows/expected cuts.
