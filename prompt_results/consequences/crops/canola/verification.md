# Verification — canola

## Verified (source-verified)

- Catalog values (`canola.json`): 5.5 lb/ac, 0.65 stand, 60 bu/ac, 1,050¢/bu, water peak
  `flowering`, pollination `fs25_boosted`.
- Ky `{ overall: 0.95, flowering: 1.2 }` and stage map (`yield.ts:202`, `:266`).
- Legume +2% quality credit excluded (`crop-quality.ts:629`, `:665`, `field-history.ts:69`).
- `LEGUME_N_CREDIT_LB_AC` keys exclude canola (`crop-zones.ts:174`).
- Hive requirement/sensitivity (`bees.ts:628`, `:650`).
- Pod-shatter curve and its two call sites (`crop-quality.ts:2079`, `crop-completion-harvest.ts:601`,
  `:1155`).
- Oilseed handling profile (`grain-handling.json:138`) and settlement gate
  (`market-sale-paths.ts:474`).

## Not verified

- Runtime behaviour is **not re-probed**.
- Exact planting population caller, specialty-oil outlets, harvest horizon and 365/730-day rollover.

## Queries used

`rg` over `src/farmbench` for: `canola`, `canolaShatter`, `shatter`, `LEGUME`, `legumeNCreditForCrop`,
`pollinationSensitivity`, `settledLotPriceCents`, `WATER_STRESS_KY`.

## Evidence-class summary

source-verified (code + catalog); committed-artifact (catalog thresholds); runtime-probed: none;
historical: none relied upon.

## Fixed identity

seed 1, ruleset `standard`, opening scenario "standard diversified farm", observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`,
horizon 365 days (730 for year-boundary claims), `realism_v1` for crusting/small-seed storage seams.
