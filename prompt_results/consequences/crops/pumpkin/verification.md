# Verification — pumpkin

## Verified (source-verified)

- Catalog values (`pumpkin.json`): 25,000 lb/ac, 4¢/lb, 1.5 lb/ac, water peak `fruit set`,
  `pollination_dependent`, pollination `strong`.
- `pumpkinFrostInjuryPct` (cap 40) and `pumpkinFrostGradeCeiling` (`crop-quality.ts:2122`, `:2132`),
  consumed at `crop-quality.ts:1072`, `crop-completion-harvest.ts:684`, `observe-alerts.ts:1422`.
- Hive requirement/sensitivity (`bees.ts:627`, `:650`).
- Produce handling profile (`grain-handling.json:248`).
- Pumpkin absent from `WATER_STRESS_KY` (`yield.ts:195`) and `waterStressCropIdFor` returns
  `undefined` (`yield.ts:236`–`245`).
- `clearWetClockIfDry` excludes produce (`drying.ts:126`).
- Settlement gate (`market-sale-paths.ts:474`).

## Not verified

- Runtime behaviour is **not re-probed**.
- Chilling-injury clock, holding-life consumer, specialty contract outlets, harvest horizon and
  365-day rollover.

## Queries used

`rg` over `src/farmbench` for: `pumpkin`, `pumpkinFrost`, `pollinationSensitivity`,
`clearWetClockIfDry`, `settledLotPriceCents`, `WATER_STRESS_KY`.

## Evidence-class summary

source-verified (code + catalog); committed-artifact (catalog thresholds); runtime-probed: none;
historical: none relied upon.

## Fixed identity

seed 1, ruleset `standard`, opening scenario "standard diversified farm", observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`,
horizon 365 days (730 for year-boundary claims), `realism_v1` for zone/grid frost or humidity seams.
