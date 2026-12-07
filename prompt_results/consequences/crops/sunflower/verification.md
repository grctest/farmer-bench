# Verification — sunflower

## Verified (source-verified)

- Catalog values in `sunflower.json` (GDD 6.7/38/1200, 2,200 lb/ac, 25¢/lb, flags,
  water peak `seed fill`, pollination `fs25_boosted`).
- Ky `{ overall: 0.85, flowering: 1.15 }` and stage map (`yield.ts:203`, `:266`).
- Hive requirement/sensitivity (`bees.ts:629`, `:650`, `:655`).
- Sclerotinia timing grade (`crop-quality.ts:2050`) consumed at harvest
  (`crop-completion-harvest.ts:1064`).
- Oilseed grain-handling profile and lb↔bu Night shrink conversion (`drying.ts:392`).
- Settlement gate and ticket arithmetic (`market-sale-paths.ts:474`, `elevator.ts:916`).

## Not verified

- Runtime behaviour is **not re-probed**.
- Specialty contract outlets, bird-damage caller, harvest horizon and 365/730-day rollover.
- Exact tool schemas.

## Queries used

`rg` over `src/farmbench` for: `sunflower`, `WATER_STRESS_KY`, `waterStressStageFor`,
`pollinationSensitivity`, `sclerotiniaTimingGrade`, `sclerotiniaDiseasePressure`,
`grainNightShrinkLoss`, `settledLotPriceCents`, `buildSettlementTicket`.

## Evidence-class summary

source-verified (code + catalog); committed-artifact (catalog thresholds); runtime-probed: none;
historical: none relied upon.

## Fixed identity

seed 1, ruleset `standard`, opening scenario "standard diversified farm", observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`,
horizon 365 days (730 for year-boundary claims), `realism_v1` for pollination/head-rot seams.
