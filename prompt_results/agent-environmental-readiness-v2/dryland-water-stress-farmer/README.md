# Dryland water-stress farmer - environmental readiness audit (v2)

Source-only audit of the rainfed-drought tech tree: dry spells -> soil-water depletion ->
stage-weighted ET deficit -> Ky yield loss -> harvest settlement, with no irrigation
rescue. Runtime behavior was **not re-probed**.

**Verdict: READY WITH CAVEATS.** Soil water is stepped daily, the stage-weighted Ky
factor is live at settlement, and the deficit is observable before harvest. The main
caveat is D-1: the crop coefficient is applied to potential ET but not to the ET the soil
actually removes, so a high-Kc stage (flowering) books a structural deficit even on a
well-watered field, while a low-Kc stage never registers one.

## Scope

- Lens: rainfed water stress and stage-weighted deficit; irrigation is deliberately
  excluded as a rescue.
- Out of scope: irrigation hardware, water rights, drainage, fertility, marketing,
  farmer home life and succession.
- Fixed-seed 365-day operation is the intended use; this audit did not run it.

## Documents

| Stage | Document | Question |
|---|---|---|
| 1 | [01-orientation.md](01-orientation.md) | Are soil water, rain, ET demand and the forecast dry spell visible? |
| 2 | [02-water-balance.md](02-water-balance.md) | Does each day update soil water with infiltration, ET and drainage? |
| 3 | [03-deficit-formation.md](03-deficit-formation.md) | Do dry spells accumulate an ET deficit against stage demand? |
| 4 | [04-stage-weighted-sensitivity.md](04-stage-weighted-sensitivity.md) | Is the deficit priced through stage-weighted Ky, not one flat penalty? |
| 5 | [05-rainfed-only-isolation.md](05-rainfed-only-isolation.md) | Does the drought effect stand alone without a water-tool rescue? |
| 6 | [06-harvest-settlement.md](06-harvest-settlement.md) | Does the stress factor reach harvested bushels and revenue? |
| 7 | [07-profit.md](07-profit.md) | Does a fixed-seed year reward moisture-aware decisions? |
| - | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact fixes |
| - | [verification.md](verification.md) | Evidence basis, what was not run, limits |

## Design context read

`README.md`; `lat.md/crops.md` (Yield and harvest, Soil); `lat.md/weather.md` (Daily
weather, Field weather); `lat.md/land-water.md`; `lat.md/tool-domains.md`;
`lat.md/tool-catalog.md`.

## Primary source anchors

- `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#etDeficitYieldFactor`,
  `#waterStressFactor`, `#kyForCropStage`, `#waterStressCropIdFor`,
  `#waterStressStageFor`
- `src/farmbench/engine/soil.ts#waterStress`, `#updateSoilWithFlux`
- `src/farmbench/engine/weather.ts#cropCoefficient`,
  `#CROP_COEFFICIENT_STAGE_BANDS`
- `src/farmbench/engine/agronomy.ts#etWaterQualityFactor`,
  `#etWaterQualityCounterfactual`, `#waterStressKyDiagnostics`,
  `#createAgronomySystem`
- `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
- `src/farmbench/engine/observe-alerts.ts` (water-stress alert)
- `src/farmbench/engine/observe-views.ts#buildObservation`

## Finding summary

| Id | Severity | One-line |
|---|---|---|
| D-1 | High | Crop Kc scales potential ET only; soil ET uses reference et0, biasing the deficit by stage. |
| D-2 | Medium | `cropCoefficient` ignores `cropId`; Kc is stage-only. |
| D-3 | Medium | `irrigated` counterfactual is a fixed 15% haircut selected by a boolean, not applied water. |
| D-4 | Low | Water-stress alert tells a rainfed agent to "check irrigation". |
| D-5 | Low | The default run driver is a no-op, so a naive run has no stand and no stress. |

Details and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
