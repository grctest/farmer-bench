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
