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

## Enhancement pass

What was re-verified in current source (runtime not re-probed):

- T1 is **invalidated**: `wetHoldingClockAtHarvest` returns no clock when the profile's safe-storage
  moisture is null (`drying.ts:1275-1283`) and potato's root profile is null
  (`grain-handling.json:269-290`); the two stamping sites are `crop-completion-harvest.ts:1491-1509`
  and `tools/registry/storage.ts:2127-2158`. Root/produce holding settles through
  `produceHoldingLoss` (`crop-quality.ts:753-801`) instead. `clearWetClockIfDry` (`drying.ts:119-140`)
  still excludes root profiles, but no potato lot reaches it with a clock.
- T2 confirmed; the stage guard is `yield.ts:272-273` (not `:272`) and the Ky row is `yield.ts:199`.
- T3 confirmed; `elevator.ts:916-920` and `:1034-1042` still use bushel-named parameters for a
  unit-agnostic product.
- NEW-01: harvest applies the 0.8 contract fallback (`crop-completion-harvest.ts:734-747`) while
  `contractSaleMode` returns `no_contract` for potato (`timing-curves.ts:1069-1090`) and
  `settledLotPriceCents` refuses the sale (`market-sale-paths.ts:566-593`).

What could not be re-verified: dispatcher behaviour of the potato tools, the cellar temperature
clock, and the runtime cash outcome - unchanged from the original pass.

Queries used: grep for `clearWetClockIfDry`, `wetHoldingHours`, `wetHoldingClockAtHarvest`,
`potatoCureOutcome`, `potatoBlightPressure`, `tuber_initiation_bulking`, `contractSaleMode`,
`CONTRACT_SALE_STRICT_CROPS`, `postharvestProduceGrade`; reads of `drying.ts:100-179,1240-1419`,
`crop-quality.ts:120-239,720-819,2100-2159,2540-2769`, `yield.ts:180-299`,
`crop-completion-harvest.ts:650-769,1440-1519`, `market-sale-paths.ts:100-229,540-619`,
`elevator.ts:880-1069`, `grain-handling.json:185-314`, `timing-curves.ts:1020-1119`.

Evidence classes: source-verified for all re-checked claims; committed-artifact for catalog values;
no runtime-probed or historical claims added.
