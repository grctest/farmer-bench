# Verification — potato

## Verified (source-verified)

- Catalog values (`potato.json`): 550 cwt/ac, 1,200¢/cwt, water peak `tuber bulking`, `root_crop`.
- Ky `{ overall: 1.1, tuber_initiation_bulking: 1.25 }` and stage map (`yield.ts:199`, `:272`).
- `potatoCureOutcome` bounds and grade ladder (`crop-quality.ts:136`–`200`), consumed at
  `crop-quality.ts:917`; forecast at `:218`.
- `potatoBlightPressure` call site (`agronomy.ts:1487`).
- Root handling profile (`grain-handling.json:270`).
- `clearWetClockIfDry` excludes root (`drying.ts:126`).
- Settlement gate (`market-sale-paths.ts:474`) and ticket arithmetic (`elevator.ts:916`).

## Not verified

- Runtime behaviour is **not re-probed**.
- Machine-scope binding (`headerCoversCrop`/`checkMachineConfigure`), cellar temperature clock,
  contract outlets, harvest horizon and 365/730-day rollover.

## Queries used

`rg` over `src/farmbench` for: `potato`, `potatoCure`, `potatoBlight`, `clearWetClockIfDry`,
`settledLotPriceCents`, `WATER_STRESS_KY`.

## Evidence-class summary

source-verified (code + catalog); committed-artifact (catalog thresholds); runtime-probed: none;
historical: none relied upon.

## Fixed identity

seed 1, ruleset `standard`, opening scenario "standard diversified farm", observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`,
horizon 365 days (730 for rotation/pathogen and year-boundary claims), `realism_v1` for zone/weather
seams.
