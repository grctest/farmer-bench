# Verification — sorghum

## What I verified (source-verified)

- `WATER_STRESS_KY.sorghum = { overall: 0.65 }` versus corn `{ overall: 1.3, VT_R1: 1.5 }`
  (`src/farmbench/engine/yield.ts:196`, `:207`).
- `waterStressCropIdFor('sorghum') === 'sorghum'` and `waterStressStageFor` returns `'overall'`
  for every sorghum stage (`yield.ts:233`, `:278`).
- `etDeficitYieldFactor` clamps the factor to [0,1] (`yield.ts:308`–`323`).
- The live Night path calls `etWaterQualityFactor` (`src/farmbench/engine/agronomy.ts:1939`), which
  consumes the Ky counterfactual (`agronomy.ts:166`–`245`).
- The legacy `waterStressFactor` is advisory with no production caller
  (`src/farmbench/validity/authority-map.ts:136`).
- Sorghum heat-dome rule at 38 °C (`src/farmbench/engine/crop-zones.ts:1484`,
  `agronomy.ts:1903`).
- Sorghum has its own grain-handling profile (`grain-handling.json:115`) resolved by
  `grainHandlingCropIdFor` (`drying.ts:108`).
- Settlement enforces persisted lot truth over caller labels (`market-sale-paths.ts:474`).

## What I could not verify

- No dispatcher probe: runtime behaviour is **not re-probed**.
- Harvest horizon, storage Night pass, replay/idempotency and 365/730-day rollover were not traced
  end to end.
- The exact planting/harvest tool schemas were not enumerated.

## Queries used

`rg` over `src/farmbench` for: `sorghum`, `WATER_STRESS_KY`, `waterStressFactor`,
`waterStressCropIdFor`, `waterStressStageFor`, `etDeficitYieldFactor`, `kyForCropStage`,
`waterStressKyDiagnostics`, `safeStorageMoisture`, `grainNightShrinkLoss`, `mycotoxinRiskIndex`,
`settledLotPriceCents`, `plantingFrostStandFails`, `grainHandlingCropIdFor`.

## Evidence-class summary

- source-verified: drought curve and call site, heat rule, handling profile, settlement gate.
- committed-artifact: catalog values (`sorghum.json`).
- runtime-probed: none.
- historical: none relied upon.

## Fixed identity

seed 1, ruleset `standard`, opening scenario "standard diversified farm", observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`,
horizon 365 days (730 for year-boundary claims), `realism_v1` for hot/dry and frost-tail seams.

## Enhancement pass

What was re-verified in current source (runtime not re-probed):

- S1 confirmed: `WATER_STRESS_KY.sorghum = { overall: 0.65 }` (`yield.ts:207`); the stage map
  returns `overall` at `yield.ts:278` (the finding cited `:275`); catalog peak `sorghum.json:70`.
- S2 confirmed: `waterStressFactor` exported at `yield.ts:94`; `authority-map.ts:135-142` still
  classes it advisory-no-caller.
- NEW-01: `HEAT_DOME_REQUIRED_HOT_DAYS = 1` (`events.ts:531`) feeds the flowering heat overlay
  (`agronomy.ts:1810-1822`) and the stand kill (`agronomy.ts:1902-1913`), whose comment claims five
  consecutive days (`:1908-1910`); sorghum's threshold is 38 °C (`timing-curves.ts:646-652`).

What could not be re-verified: dispatcher behaviour, harvest horizon, storage Night settlement,
replay/idempotency and the 365/730-day rollover - unchanged from the original pass.

Queries used: grep for `HEAT_DOME_REQUIRED_HOT_DAYS`, `FLOWERING_HEAT_RULES`,
`floweringHeatGroup`, `WATER_STRESS_KY`, `waterStressStageFor`, `waterStressFactor`,
`kyForCropStage`, `etDeficitYieldFactor`; reads of `agronomy.ts:180-259,1770-1829,1870-1929`,
`timing-curves.ts:600-729`, `yield.ts:60-99,180-299`, `crop-zones.ts:1440-1529`,
`authority-map.ts:120-159`, `sorghum.json`.

Evidence classes: source-verified for all re-checked claims; committed-artifact for catalog values;
no runtime-probed or historical claims added.
