# Verification — `cut_flowers`

## What was and was not executed

- **No runtime probe was run.** No fixed-seed public-dispatcher probe was
  authorized by the operator.
- **No** tests, lint, typecheck, `lat check`, full check or live provider was
  executed.
- Every claim in this folder is **source-verified** against the current tree or
  **committed-artifact** from the shipped JSON catalogs. There is **no**
  `runtime-probed` evidence in this report.
- Prior contents of this folder were treated as historical leads only and were
  fully re-derived.

## Source-derived checks

### Catalog identity and units

- `src/farmbench/catalog/data/crops/cut_flowers.json`: `category: 'flowers'`,
  `stand_life_years: 1`, `cutting.expected_cuts_per_year: 4`,
  `maturity_stage: 'flowering'`, windows Jun 1–20 / Jul 1–20 / Aug 1–20 / Sep
  1–20, `gdd.base_c: 5`, `upper_c: 30`, `to_maturity_c_days: 650`,
  `basis: 'per_cut'`, `planting.window` Apr 1–May 20, `optimal_window` Apr
  10–May 5, `seed_rates: [{quantity: 45000, unit: 'seeds/ac'}]`,
  `typical_final_stand_fraction: 0.82`, `yield_ceiling: 12000 bunch/ac`,
  `nitrogen_reference_lb_ac: 130`, `base_price: 650 c/bunch`,
  `water_sensitivity_peak: 'flowering'`, `pollination_effect: 'light'`,
  `flags: ['row_crop','pollination_dependent','ornamental']`. All provenance is
  `estimate`/`low` confidence.
- `src/farmbench/catalog/schemas.ts`: `CROP_IDS` includes `cut_flowers`;
  `FLOWER_CROP_IDS = ['cut_flowers','sunflower_flowers']`.
- `src/farmbench/engine/flower-contract.ts`: `FLOWER_SALE_UNIT = 'bunch'`,
  `FLOWER_GRADES = ['florist_a','florist_b','florist_c','cull']`,
  `FLOWER_STEMS_PER_BUNCH.cut_flowers = 10`,
  `FLOWER_NET_WEIGHT_LB_PER_BUNCH.cut_flowers = 0.8`.
- Run-day conversions (`runDayFromCalendarDate`): Apr 1 = 32, May 20 = 81;
  Jun 1–20 = 92–111; Jul 1–20 = 122–141; Aug 1–20 = 153–172; Sep 1–20 = 184–203.
  These are the values passed to `flowerCutWindowAllows`.

### Live caller chains verified in source

| Symbol | Live? | Caller path |
|---|---|---|
| `flowerHarvestReady` | yes | `phenology.ts#flowerStandHarvestReady` → booking (`registry-work-order-harvest.ts:245`), zoned readiness (`crop-zones.ts:969`), completion (`crop-completion.ts:1408`) |
| `flowerCutWindowAllows` | yes | `flowerHarvestReady` |
| `flowerCutCycleForYear` | yes | `flowerStandHarvestReady`, `advanceFieldCrop` (day-365), `harvestZone`, `crop-valuation` |
| `evaluateFlowerQuality` | yes | `crop-quality.ts#harvestQualityOverlay` (line 970) |
| `advanceFlowerQuality` | yes | `crop-quality.ts#advanceStoredCropQuality` (line 1375) |
| `persistedFlowerSaleGrade` | yes | `settleFloristDemand`, `market-channels.ts#directSaleEffectiveGrade`, `disposeFlowerLot`, `flowerEnterpriseBudget` |
| `flowerCoolingGate` / `flowerLotCoolingGate` | yes | `holdFlowers`, `applyFlowerHarvestCompletion`, zoned commit, `settleFloristDemand`, `sell_direct` |
| `flowerCoolerCapacityGate` | yes | `holdFlowers`, `flowerCoolerAlerts` |
| `settleFloristDemand` | yes | `settle_florist_demand` tool (`diversification.ts:683`) |
| `disposeFlowerLot` | yes | `market-channels.ts:268`, `value-added-processing.ts:78`, `community.ts:261` |
| `advanceFlowerEnterpriseNight` | yes | `labor-system.ts:566` |
| `postFlowerCoolerOperatingCost` | yes | `market-system.ts:572` |
| `growingCropValueCents` | yes | NAV computation (`computeNav`) |
| `plantingDateYieldFactor` | yes | `crop-completion.ts:856`, `crop-zones.ts:517` |
| `floweringHeatYieldFactor` | yes | `crop-kill-gates.ts:166` → `agronomy.ts:2062` |
| `rotationPathogenPressure` | yes | `crop-quality.ts:712` and `:1957` |
| `FROST_CROP_HARDINESS_C` | yes | frost kill gate; `cut_flowers: 2` |
| `nitrogenStressFactor` | yes | `crop-nutrients.ts:260` |
| `CROP_POLLINATION.cut_flowers` | yes | `bees.ts#pollinationFactor` → `agronomy.ts:1435` |
| `FROST_HARDINESS_PROVISIONAL_CROP_IDS` | no reader for `cut_flowers` | only `perennial-blocks.ts` reads the array; disclosure missing (F-08) |
| `FLOWER_CUT_SPECIALTY` | no caller | not consulted by `postFlowerCutLabour` (F-09) |
| `frostHardinessIsProvisional` | no caller | F-08 |

### Decay arithmetic (recomputed from source)

- Cooler mode (3.5 °C, 92.5 % RH): `temperaturePenalty = clamp((3.5−4)×0.18, 0, 3) = 0`;
  `humidityPenalty = 0`; `decayPerDay = 1.0`.
- No-cooler mode (24 °C, 55 % RH): `temperaturePenalty = clamp(20×0.18, 0, 3) = 3`;
  `humidityPenalty = clamp(25×0.03, 0, 2) = 0.75`; `decayPerDay = 4.75`.
- Grade step thresholds in `advanceFlowerQuality`: `cull` at `remaining <= 0`
  or `damagePct >= 75`; `florist_c` at `remaining < 35 %` of initial or
  `damagePct >= 45`; `florist_b` at `remaining < 65 %` of initial or
  `damagePct >= 25`.
- Grade haircuts: `florist_a 0`, `florist_b 0.08`, `florist_c 0.22`, `cull 0.65`
  (`GRADE_DISCOUNTS`).
- Cooler operating cost: `temperatureLoad = 1 + (10 − 3.5)×0.1 = 1.65`;
  `energyCents = round(900 × 1.65) = 1,485`;
  `humidityLoad = 1 + (92.5 − 80)/100 = 1.125`;
  `handlingCents = round(200 × 1.125) = 225`; total **1,710 c/day**.
- Cut labour hours: 12 h/ac (`FLOWER_CUT_HOURS_PER_ACRE.cut_flowers`), capped at
  24; `flowerCutHoursValueFactor = 24 / (24 + hours)` = 0.667 at 1 acre, 0.5 at
  ≥2 acres.

### Replay and year-boundary assertions (source-derived)

- Once-only guards verified: `flowerCutPostingKey` (labour dedupe),
  `onceKey = ${yearIndex}:${cropId}:${day}` (settlement dedupe),
  `flowerCoolerOperatingOnceKey` (daily cost dedupe),
  `lastFlowerDecayOrdinal` (nightly decay dedupe),
  `recordNightNotice` (notice id upsert),
  `withFieldHistoryOncePerCropYear` (history once per crop-year).
- `flowerDemand.settlements` is keyed by year and never pruned;
  `flowerDemandRolloverSnapshot` explicitly pins `settlementKeys`,
  `settledBunches`, `culledBunches` for a crop year.
- `advanceFieldCrop` day-365 Night resets `flowerCutting.cutsThisYear` to 0 for
  a continuing stand (F-10 shows the annual stand is not cleared) and writes the
  unharvested carry-over marker.
- `computeNav` reads `inventory[].valueCents` and `finance.cashCents`
  (recomputed from `ledger`), so a write-down or disposal changes NAV exactly
  once.
- No double-post path found in `settleFloristDemand`, `disposeFlowerLot`,
  `sell_direct` or `postFlowerCutLabour`.

## Non-re-probed statement

Per the prompt, runtime behaviour was **not** re-probed, and no test, lint,
typecheck, `lat check`, full check or live provider was run. Every assertion
about runtime shape (tick order, clamp outcome, ledger balance) is derived from
reading the function bodies listed above, not from executing them.

## File fingerprints (this pass)

Recorded for reproducibility of the audit snapshot:

| File | sha256 |
|---|---|
| `src/farmbench/engine/flower-contract.ts` | `c898ed037a49d6c571632579e705c8ff9a259ce713d8da1d4892759789112a6a` |
| `src/farmbench/engine/flower-quality.ts` | `bbc7b11ab7ccb0f9d4cfff46601a66747b27b5ee78026399ec5913524adf6186` |
| `src/farmbench/engine/flower-enterprise.ts` | `a6c26aa1b5683d0a5f15ef6d0e5f9df5fd10edd2c572e4dd690bfee4c3a61fc7` |
| `src/farmbench/engine/crop-completion.ts` | `88ca44f51d14cb881c2aa691c83b5ce3c4ec12dd7a832163c74beb468e7b638d` |
| `src/farmbench/engine/crop-zones.ts` | `998790a1d901e9fa736e8ea06991e696838d1771c9381f127e3d2880833969af` |
| `src/farmbench/engine/phenology.ts` | `cad6acaa3dcafaf4b1b3bfd976ae66dd20131fcdc6a303da37aaa6f1d487c835` |
| `src/farmbench/engine/infrastructure-assets.ts` | `f7762567b8e1264cb3aa17d700b5c48c3d3dc7e71d78e5c5a9a50da80008dea0` |
| `src/farmbench/engine/crop-quality.ts` | `bdf1acb2e7113b1cd12a5cc4eedbc14808db98a3a57be65031b75cb81b70d7d5` |
| `src/farmbench/engine/crop-zone-commit.ts` | `5567a7d7da0921da3571ceec0cf1155febe53f6d31d1bf3a2482d78a5255e4e4` |
| `src/farmbench/engine/market-sale-paths.ts` | `3b90315d346ca6a3479af07b74877c18ab1ea74f4571c47e1b75152400d69a16` |
| `src/farmbench/engine/grade-discounts.ts` | `ef46551b726cf7f7ec7b830673f6dcffe9547db63ddee3e3b0728330a78f5a5b` |
| `src/farmbench/tools/registry/storage.ts` | `529ad5d68f11df148ea75dee3fbaacbe210f99cb6d89150f3d9ef21316876db6` |
| `src/farmbench/tools/registry/diversification.ts` | `0a503a66fc90127329083634c25d8ac2390235e40ad9921a51bfce752419bddb` |
| `src/farmbench/tools/registry/market-channels.ts` | `74988c281b7415b41d5ee01b3bd5165a7688e07bcac60ddab60b1813a6eb9d69` |
| `src/farmbench/catalog/data/crops/cut_flowers.json` | `ab8fe0e5047ae5b8197346398a0993aaef75846a36faa9b455c5a6d2cb93593a` |
| `src/farmbench/catalog/data/markets/markets.json` | `5f74f11e4185cea2d34c890edc6076823588d6b9af16123a425f898ce9f6e066` |
