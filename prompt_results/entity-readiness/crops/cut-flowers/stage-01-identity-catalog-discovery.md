# Stage 01 — Identity, catalog and discovery (`cut_flowers`)

## Stage question
Is `cut_flowers` a real, discoverable catalog crop with a seed/plug identity, a Celsius per-cut GDD basis, a `flowering` maturity stage, four published cuts, and a bunch unit/price that all resolve through the loader and public tools?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | `CROP_IDS` includes `cut_flowers`; catalog row loads; `get_crop_guide`/`get_field_status` accept it |
| Reachable | Pass | source-verified | `findCropDefinition` resolves the row; planting tool validates via `isCropId` |
| Executed | Pass | source-verified | catalog JSON parsed by `loadCropCatalog` |
| Effective | Pass | source-verified | `gdd.basis='per_cut'`, `maturity_stage='flowering'`, `base_price.unit='bunch'` consumed by engine |
| Observable & recoverable | Pass (partial) | source-verified | field status shows cut counter; crop guide omits cut plan |
| Settled & durable | n/a | — | identity stage |
| Repeatable & economical | n/a | — | identity stage |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| `cut_flowers` is a canonical crop id | `src/farmbench/catalog/schemas.ts:44` (`CROP_IDS`), entry at `:59` | source-verified | true |
| Flower ids form a closed set | `src/farmbench/catalog/schemas.ts:68` (`FLOWER_CROP_IDS`) | source-verified | true |
| Catalog row exists with 4 cut windows | `src/farmbench/catalog/data/crops/cut_flowers.json` (`cutting.expected_cuts_per_year=4`, `maturity_stage="flowering"`, 4 windows Jun–Sep) | committed-artifact | true |
| GDD is Celsius per-cut | same file `gdd.base_c=5`, `upper_c=30`, `to_maturity_c_days=650`, `basis="per_cut"` | committed-artifact | true |
| Bunch unit and price | same file `yield_ceiling.unit="bunch/ac"`, `base_price.unit="bunch"`, `amount_cents=650` | committed-artifact | true |
| Seed population row | `src/farmbench/catalog/seed-populations.ts:168` (`cut_flowers` 30k–80k seeds/ac) | source-verified | true |
| Seed and plug SKUs | `src/farmbench/catalog/data/products/seed.json:246` (`seed-cut_flowers`), `:278` (`plug-cut_flowers`) | committed-artifact | true |
| Varieties | `src/farmbench/catalog/data/varieties/varieties.json:95,105` | committed-artifact | true |
| Transplant/plug programme | `src/farmbench/engine/transplants.ts:52` | source-verified | true |
| Display name | catalog row `name="Annual cut flowers (mixed bedding)"` vs prompt "Cut flowers — repeat-cut bouquet flowers" | source-verified | drift (Low) |
| Crop guide does not publish cut windows | `src/farmbench/tools/registry/observability.ts:1633-1860` publishes `gdd`, `harvestMonths`, `yieldCeiling`, price unit, but not `cutting` | source-verified | gap |

## End-to-end trace (identity)
public tool `get_crop_guide`/`get_field_status` → schema accepts any crop string → handler `observability.ts:1633` / `:460` → catalog lookup `findCropDefinition` → catalog row `cut_flowers.json` → no engine mutation (read) → observation returns gdd/harvest/price → ledger/NAV n/a → invariant none. Planting path: `plant_crop` → `isCropId` membership → `CROP_IDS` → seed SKU resolution.

## Source-verified specifics
- `cut_flowers` is a full member of the crop catalog, not just a constant.
- The unit is `bunch`, and the bushel-only gates treat it as non-bushel (`src/farmbench/engine/market-sale-paths.ts:289-300`).
- No caller-supplied label can substitute identity: planting uses `isCropId`, sale uses `isFlowerLot`/`isFlowerCropId`.

## Gaps
- Display name drift (Low, CF-NAME-01).
- `get_crop_guide` omits the four cut windows / expected cuts / maturity stage (Low, CF-GUIDE-01).
