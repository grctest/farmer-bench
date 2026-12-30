# Stage 01 — Identity, catalog and discovery (distinct from oilseed `sunflower`)

**Stage verdict:** Fully functional (one Low name-drift finding, F-10).
**Evidence class:** source-verified. No runtime probe.

## Scope

Verify `sunflower_flowers` is a first-class catalog id with its own seed/plug
SKU, bunch sale unit, bunch price, Celsius GDD, `flowering` maturity, and that
nothing aliases it onto the oilseed `sunflower` bushel/pound/test-weight
profile.

## Trace

| Element | Detail | Evidence |
|---|---|---|
| Catalog id | `sunflower_flowers` in the closed `CROP_IDS` tuple and the 2-member `FLOWER_CROP_IDS` set (`src/farmbench/catalog/schemas.ts#CROP_IDS`, `#FLOWER_CROP_IDS`) | source-verified |
| Catalog row | `src/farmbench/catalog/data/crops/sunflower_flowers.json`: `category: flowers`, `stand_life_years: 1`, `cutting.expected_cuts_per_year: 3`, `cutting.maturity_stage: flowering`, windows Jul 5–25 / Aug 5–25 / Sep 5–25, `gdd {base_c: 6.7, upper_c: 38, to_maturity_c_days: 720, basis: per_cut}`, `yield_ceiling 5,400 bunch/ac`, `base_price 900 bunch`, `pollination_effect: fs25_boosted`, flags `row_crop, pollination_dependent, ornamental` | source-verified |
| Loader | `src/farmbench/catalog/crops.ts#loadCropCatalog` → `parseCropCatalog`; `findCropDefinition` resolves it; bundle assembly enforces an exact canonical crop registry and per-cut flower schema (`crop.gdd.basis === 'per_cut'`, `cutting.windows.length === expected_cuts_per_year`) | source-verified |
| Seed / plug | `src/farmbench/catalog/data/products/seed.json` → `seed-sunflower_flowers` (12 c/seed, 18,000 seeds/ac note) and `plug-sunflower_flowers` (60 c/cell, 50-cell tray) | source-verified |
| Population row | `src/farmbench/catalog/seed-populations.ts` `SEED_POPULATION_BANDS.sunflower_flowers` (12,000–35,000 seeds/ac, basis planted); `seedPopulationForCrop`, `seedPopulationBandFor` | source-verified |
| Varieties | `src/farmbench/catalog/data/varieties/varieties.json` has `sunflower_flowers_ornamental_early` and `..._tall`; resolved by `src/farmbench/engine/varieties.ts#varietiesForCrop` | source-verified |
| Handling profile | `src/farmbench/catalog/data/grain-handling.json` profile `sunflower_flowers` has `handling_class: ornamental`, `moisture_kind` non-grain, `net_weight_lb_per_unit: 1.2`, `stems_per_unit: 8`, `safe_storage_temperature_c {2,5}`, `safe_storage_relative_humidity_pct {88,95}`, `test_weight_lb_per_bu: null`, `safe_storage_moisture_pct: null` | source-verified |
| No oilseed alias | `SEED_BUSHEL_CROP` has no flower row; `src/farmbench/engine/yield.ts#waterStressCropIdFor('sunflower_flowers')` returns `'sunflower_flowers'` (own `WATER_STRESS_KY` row); `src/farmbench/engine/markets.ts#MARKET_PRICE_UNITS` maps it to `bunch`; `marketPriceUnit` resolves `bunch`; `bushelOnlyLotBlock`/`bushelOnlyCropBlock` refuse bunch lots at every bushel path | source-verified |
| Tool exposure | `get_crop_guide` (`src/farmbench/tools/registry/observability.ts`) returns `catalogDetail` for the id (name, seed rates, GDD, harvest months, yield ceiling, price, pollination, varieties); `get_field_status` returns `crop.id`, `stage`, `flowerCutting` | source-verified |
| Persisted state | `cropStand.cropId = 'sunflower_flowers'`, `yieldUnit = 'bunch'`, `flowerCutting` (`src/farmbench/engine/flower-contract.ts#FlowerCuttingState`) | source-verified |
| Observation / alert | `get_crop_guide` stages list from `STAGE_GDD_FRACTIONS`; `get_field_status` `flowerCutting` | source-verified |
| Ledger / NAV | Not applicable at identity | n/a |
| Invariants | `src/farmbench/engine/state/invariants-advanced-systems.ts#flowerCutLedgerError` requires a `flowerCutting` ledger on every flower stand | source-verified |

## Verified reality

- Distinct identity is real: no alias routes `sunflower_flowers` through oilseed
  bushel, test-weight, drying or self-heating logic. `grain-handling.json` and
  `crop-quality.ts#harvestQualityOverlay` stamp `moisturePct: null` and
  `testWeight: null` on the flower lot.
- `get_crop_guide` exposes the bloom stage ladder, GDD target, harvest months,
  yield ceiling, bunch price and pollination flag.
- The cut **window dates** and `expected_cuts_per_year` are not exposed by
  `get_crop_guide` (F-05, stage 08).
- The catalog display name is "Ornamental sunflowers (cut stems)" rather than
  the prompt's "Ornamental/sunflower cut flowers" (F-10, Low).

## Findings

- F-05 (Medium) — cut windows not exposed (stage 08).
- F-10 (Low) — display-name drift.
