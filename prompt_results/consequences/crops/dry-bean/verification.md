# Verification — dry bean

## Verified (source-verified)

- Catalog values (`dry_bean.json`): 2,000 lb/ac, 35¢/lb, water peak `pod set`, `storage_sensitive`.
- Ky `{ overall: 0.9, 'pod set': 1.15 }` and stage map (`yield.ts:210`, `:281`).
- Pod-shatter deadline/max and the acres defect (`crop-quality.ts:2093`–`2114`).
- Sclerotinia timing grade (`crop-quality.ts:2050`) consumed at `crop-completion-harvest.ts:1064`.
- Grain handling profile (`grain-handling.json:160`) and severe moisture default
  (`market-sale-paths.ts:502`).
- Settlement gate (`market-sale-paths.ts:474`) and ticket arithmetic (`elevator.ts:916`).

## Not verified

- Runtime behaviour is **not re-probed**.
- `DRY_BEAN_MAX_DRYING_AIR_TEMP_C` / `maxDryingAirTempCForCrop` values, buyer outlets, harvest
  horizon and 365/730-day rollover.

## Queries used

`rg` over `src/farmbench` for: `dryBeanPodShatter`, `DRY_BEAN_SHATTER`, `sclerotiniaTimingGrade`,
`sclerotiniaDiseasePressure`, `clearWetClockIfDry`, `settledLotPriceCents`, `WATER_STRESS_KY`.

## Evidence-class summary

source-verified (code + catalog); committed-artifact (catalog thresholds); runtime-probed: none;
historical: none relied upon.

## Fixed identity

seed 1, ruleset `standard`, opening scenario "standard diversified farm", observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`,
horizon 365 days (730 for rotation/pathogen and year-boundary claims), `realism_v1` for zone/weather
seams.
