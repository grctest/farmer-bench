# Verification — `corn_early`

## Fixed evidence setup

Seed `42`; ruleset `standard`; scenario "standard diversified farm"; observability `full`;
livestock `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365
(730 for year-boundary). Prompt's seed sweep and `realism_v1` frost-pocket runs: **not re-probed**.
No tests, lint, typecheck, `lat check` or provider were run.

## Verified in source

1. Catalog: `corn_early.json` GDD 10/30/1250, plant Apr 10–May 25 (opt Apr 15–May 5), harvest
   Sep 5–Oct 15, ceiling 195, 460¢/bu, 33,500 seeds/ac, 0.955 stand, N reference 150.
2. `seed-populations.ts`: `SEED_BUSHEL_CROP.corn_early = 'corn'`; band 25k–45k.
3. `timing-curves.ts`: calibrated window 105–125 with late tiers from 126; `REPLANT_TRIGGERS` has
   no `corn_early`; `FLOWERING_HEAT_RULES` has no `corn_early` but `floweringHeatGroup` maps it to
   corn.
4. `yield.ts`: `waterStressCropIdFor` maps `corn_early → corn`.
5. `drying.ts`: `grainHandlingCropIdFor` maps `corn_early → corn`; no `corn_early` grain-handling
   profile exists in `grain-handling.json`.
6. `calibrated-finance.ts`: APH 187.2, final planting day 155.
7. `varieties.json`: `corn_early_95rm` has `crop_id: corn`, maturity −8, yield 96%, disease 55%,
   seed premium −4%.
8. `crop-completion.ts`: stand target uses catalog GDD 1250; variety disease resistance scales pest
   weight.

## Could not verify

- Frost-escape comparison `corn` vs `corn_early` at seed 42 (no runtime).
- Alert coverage and every sale outlet.
- Replay/idempotency.

## Queries used

Symbol greps over `src/farmbench` for `corn_early`, `REPLANT_TRIGGERS`, `floweringHeatGroup`,
`waterStressCropIdFor`, `grainHandlingCropIdFor`, `varietySeedCostCentsPerAcre`; reads of the five
crop JSONs, `grain-handling.json`, `varieties.json`, `timing-curves.ts`, `phenology.ts`,
`crop-completion.ts`.

## Arithmetic

- −8-day maturity offset is a variety trait (`varieties.json:8`); the crop-level earliness is the
  1250 vs 1425 GDD target and the earlier calendar windows.
- APH 187.2 = 195 × 0.96 (`calibrated-finance.ts:130-152`).
