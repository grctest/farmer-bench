# Stage 5 — Milk and growth

## Intended behavior (design docs)

`lat.md/livestock.md#Dairy and processing` documents `dailyMilkKg`, `lactationCurveFraction`, `milkGrade`, `deriveMilkComponents`, `milkComponentPricing`, `milkSccDiscountFactor`, `dairyTankTick`, `tankDumpNotice`, `shouldDryOff` and calibrated Wood's lactation with 3.1%/3.8% component gates and SCC premium/penalty/rejection. `lat.md/livestock-systems.md#Nutrition and growth` documents `SPECIES_GROWTH_CURVES` and `weightAtAgeKg`; `lat.md/events-markets.md#Market report rhythm` documents `manage_markets bid/weight`.

## What works now

- Milk is produced nightly from `dailyMilkKg(...) * conversion * feed factor * (1-tankDumpShare) * TMR(1.1) * mastitis * discipline`, hard-stopped at `shouldDryOff` (305) or a fully dumped tank (`src/farmbench/engine/livestock-tick.ts:640-648,810-828,894`).
- `manage_livestock { action:'collect', product:'milk' }` gates on parlor/robot, withdrawal, per-head and SCC/temperature (`registry-livestock.ts:490-658`), prices components via `deriveMilkComponents` + `milkComponentPricing` (`:649-657`), mints a real `lb` lot and posts an inventory/`livestock_sales` entry (`:659-747`).
- `sell_product { product:'milk' }` revalidates the same unified gate and settles cash (`registry-livestock-sales.ts:289-350,426-471`).
- Cold-chain failure is real: `dairyTankTick` warms the persisted tank, `tankDumpNotice` emits `COOLER_FAILURE`/`WARM_TANK`, and collect/sale return `COOLER_FAILURE`/`SCC_DUMPED`.
- Feedlot growth now accrues in herd detail: `GROWTH_RATIO.feedlot = 7.0` (`livestock.ts:392-396`) and `cohortGrowthPotentialKg` capped at 1.5 kg/day to 650 kg (`livestock-health.ts:155-173,199-212`); applied at `livestock-tick.ts:738-758`. Seed-1 probe: 380 -> 382.57 kg in 25 days. v1's "static forever" is no longer accurate. (F6 partially fixed)

## What is broken / missing now

1. **Calibrated dairy constants are dead.** `CALIBRATED_DAIRY` (85-100 lb peak, 3.1%/3.8% bases, 100k/350-500k/750k SCC bands, Class III 1750-1950c/cwt), `woodLactationYieldLbPerDay`, `sccPriceAdjustmentCentsPerCwt` and `dairyDryOffDue` exist in `src/farmbench/engine/calibrated-livestock.ts:119-235` but are only re-exported by `dairy-operations.ts:3-10`. Live code uses hardcoded `peakYieldKg: 27` (`registry-livestock.ts:600`, `registry-livestock-sales.ts:316`), the simpler `1-exp(-5d/305)` curve (`dairy-operations.ts:31-39`) and a provisional SCC grid (`:344-414`). (F5)
2. **Component/SCC multiplier applied twice** — at collect (`registry-livestock.ts:659-665`) and again at sale (`registry-livestock-sales.ts:464-471`). (F18)
3. **SCC units disagree** — live limit is 400 (0-1000 scale) vs calibrated 100,000-750,000 cells/mL. (F5/F18)
4. **Tank ambient is not weather-driven.** `livestock-tick.ts:640-646` omits `ambientC`, so `nextTankTempC` uses fixed `TANK_TEMP_AMBIENT_C = 20` (`dairy-operations.ts:79-92`); `milkSpoilageShare` (`:179-195`) has no callers. (F18)
5. **No beef-cow growth.** `GROWTH_RATIO` has no `beef_cow_calf`/`dairy_cow` entry, so those herds never gain weight; only feedlot/swine/broiler do. (F6 residual)
6. **`manage_markets weight` vocabulary** accepts `cattle`/`hog` only (`tools/registry/market-rhythm.ts:63-67`); probe `{species:'feedlot'}` -> `VALIDATION_ERROR`. (L3)
7. **Processing payout is far below purchase price** at realistic weights (`markets.ts:1342-1375` uses a 500 kg fallback and 62% dressing for feedlot), so calf-to-finish does not pay back in one season. (F6)

## Exact fixes

- In `dailyMilkKg` and both collect/sale call sites, derive peak from `CALIBRATED_DAIRY.peakYieldLbPerDay`, use `woodLactationYieldLbPerDay`, and use `dairyDryOffDue` (day 245) for dry-off.
- Use `sccPriceAdjustmentCentsPerCwt` in `milkComponentPricing` after normalizing SCC units; apply `netMultiplier` at settlement only.
- Pass `dailyWeather(...).tMaxC` into `dairyTankTick` and call `milkSpoilageShare` from the product calculation.
- Add cattle growth curves for `beef_cow_calf`/`dairy_cow` (or route all species through `weightAtAgeKg`) and calibrate feedlot purchase/carcass prices.
- Accept `feedlot`/`beef_cow_calf`/`dairy_cow` aliases in `market-rhythm.ts#weight`.
