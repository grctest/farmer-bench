# Stage 1 — Identity, catalog and discovery (distinct from oilseed `sunflower`)

Evidence class: **source-verified** (no runtime probe). Gates E/R/X/F/O/S/P.

## Gate summary

| Gate | Result | Note |
|---|---|---|
| Exposed | pass | one catalog row + one `CROP_IDS` row; guide/status tools registered once |
| Reachable | pass | discovered by `get_crop_guide`, `get_field_status`, market/buyer catalogs |
| Executed | pass | loaders resolve the row; no placeholder/shadow registration |
| Effective | pass | bunch unit (`bunch`, `bunch/ac`) drives seed, yield, price, sale |
| Observable/recoverable | pass | guide publishes gdd/price/pollination/handling; status publishes stand |
| Settled/durable | pass | lot unit/grade/price persist and are invariant-checked |
| Repeatable/economical | pass (static) | three-cut plan persisted; economics provisional (see stage 13) |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Separate catalog ids | `src/farmbench/catalog/schemas.ts#CROP_IDS` (`sunflower`, `sunflower_flowers` both present) | source-verified |
| Flower set is exactly two ids | `src/farmbench/catalog/schemas.ts#FLOWER_CROP_IDS`; `engine/flower-contract.ts#isFlowerCropId` rejects oilseed | source-verified |
| Display name / category / annual life | `catalog/data/crops/sunflower_flowers.json` (`name`, `category: flowers`, `stand_life_years: 1`) | source-verified |
| Bunch yield & price fields are real | `sunflower_flowers.json#yield_ceiling` = 5,400 bunch/ac; `#base_price` = 900¢/bunch; `engine/flower-contract.ts#FLOWER_SALE_UNIT`/`FLOWER_YIELD_UNIT` | source-verified |
| Bloom maturity & cut windows | `sunflower_flowers.json#cutting` (`maturity_stage: flowering`, 3 windows in Jul/Aug/Sep, `expected_cuts_per_year: 3`); `#gdd.basis: per_cut`, `base_c: 6.7` | source-verified |
| Celsius GDD / flowering stage authority | `engine/phenology.ts#stageForStandGdd` (flower stands hold `flowering`), `#predictedFloweringDayFor`, `#STAGE_GDD_FRACTIONS` | source-verified |
| Loaders resolve the row | `catalog/crops.ts#loadCropCatalog`/`parseCropCatalog`; `findCropDefinition` used by `get_crop_guide` | source-verified |
| Dedicated seed & plug SKU | `catalog/data/products/seed.json#seed-sunflower_flowers`, `#plug-sunflower_flowers`; `catalog/seed-populations.ts#seedPopulationForCrop` | source-verified |
| Distinct varieties | `catalog/data/varieties/varieties.json` (`sunflower_flowers_ornamental_early/tall`); `engine/varieties.ts#varietiesForCrop` | source-verified |
| No `SEED_BUSHEL_CROP` alias | `catalog/seed-populations.ts#SEED_BUSHEL_CROP` (flower ids absent) | source-verified |
| No water-stress alias | `engine/yield.ts#waterStressCropIdFor` returns the flower id itself | source-verified |
| Bunch quote, not 25¢/lb | `engine/markets.ts#MARKET_PRICE_UNITS` and `#DEFAULT_PRICE_PROFILES` (`sunflower_flowers` 900 bunch; `sunflower` 25 lb) | source-verified |
| Bushel outlets fail closed | `engine/market-sale-paths.ts#bushelOnlyCropBlock`, `#bushelOnlyLotBlock`; `tools/registry/markets-tool-sell-spot.ts` | source-verified |
| Ornamental handling profile | `catalog/data/grain-handling.json` (`handling_class: ornamental`, null test-weight/moisture gates, 1.2 lb/bunch, 8 stems/bunch) | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_crop_guide` (`tools/registry/observability.ts#getCropGuide`, `crop`/`crop_id` aliases); `get_field_status`; `get_market_prices`. Schemas are closed with alias keys; no caller-supplied identity authority.
- **Registration & availability:** registered once in the tool registry; `TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas` publish the same entry (`tools/registry.ts` spreads each entry set once). No shadow/duplicate `sunflower_flowers` tool.
- **Handler:** `getCropGuide` resolves `catalogCrop` and publishes `catalogDetail` (name, seed rates, final-stand fraction, GDD, harvest months, yield ceiling, base price/unit, `pollinationEffect`, N reference, flags, varieties, handling profile).
- **Engine mutation:** none (read-only discovery); catalog parse leaves `FarmState` untouched.
- **Scheduler/Night caller:** none for identity; growth/market paths consume the loaded id (stages 4, 9, 10).
- **Persisted state & invariants:** `cropStand.cropId` and `inventory[].productId` carry the literal id; `state/invariants.ts` requires a cut ledger on every flower stand (lines 1141–1177) and validates lot units against storage (lines 876–880).
- **Observation/alert:** `get_crop_guide` publishes `bulletin.stages` (`planted…bloom…` for per-cut crops), gdd, price and pollination; `get_field_status` publishes `flowerCutting` (cuts, expected cuts, GDD to next cut, `enablingTool: harvest_field`).
- **Ledger/NAV settlement:** not at this stage; sale path in stage 10.
- **Exact source symbols:** `catalog/schemas.ts#CROP_IDS`, `#FLOWER_CROP_IDS`; `catalog/crops.ts#loadCropCatalog`; `engine/flower-contract.ts#isFlowerCropId`, `#FLOWER_SALE_UNIT`, `#FLOWER_YIELD_UNIT`.

## Findings

- OS-08 (Low): `get_crop_guide` does not surface `cutting.windows`/`maturity_stage` (see `findings-and-fixes.md`); identity and bunch fields are otherwise fully discovered.
- OS-09 (Informational): catalog magnitudes are `estimate`/`low`.

**Stage verdict: fully functional** (identity separation source-verified; no alias).
