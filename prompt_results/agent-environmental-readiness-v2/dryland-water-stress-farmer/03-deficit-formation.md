# Stage 3 - Deficit formation

Do dry spells actually accumulate an ET deficit relative to crop water demand at each
growth stage?

**Status: works, with a stage bias (D-1).**

## Source trace

- Actual ET: `soilWeatherFlux.waterFlux.evapotranspirationMm` from
  `src/farmbench/engine/soil.ts#updateSoilWithFlux` - supply-limited removal down to the
  wilting point.
- Potential ET: in `src/farmbench/engine/agronomy.ts#createAgronomySystem`,
  `etPotentialMm = localWeather.et0Mm * (drought ? 1.5 : 1) * cropKc / 4`, where
  `cropKc = src/farmbench/engine/weather.ts#cropCoefficient(cropId, stage)`.
- Deficit: `src/farmbench/engine/yield.ts#etDeficitYieldFactor` computes
  `ratio = min(1, ETa / ETm)` and `1 - Ky * (1 - ratio)`.
- The legacy channel `1 - soil.ts#waterStress(soil)` is also computed, and
  `agronomy.ts#etWaterQualityFactor` takes the minimum of the two.

## What works

- The deficit is formed from a real daily water flux, not a calendar drought flag.
- The ratio is clamped to 1, so excess supply cannot inflate yield above potential.
- The deficit is persisted on the stand (`etDeficitFactor`, `waterStressKyStage`) and
  surfaced in the alert tail.

## Defect (D-1)

The soil removes at most `et0/4` (reference demand), but the potential used in the ratio
is `et0 * Kc / 4`. At flowering (`CROP_COEFFICIENT_STAGE_BANDS.flowering = 1.15`) a
fully watered field can reach at most `1/1.15 = 0.87` of potential, so corn at VT_R1
(Ky 1.5) loses about 19.5% yield with adequate water. At emergence (Kc 0.35) the ratio is
capped at 1 and no deficit can ever form. The Kc is therefore a one-sided bias by stage,
not a shared demand basis. Exact fix in `findings-and-fixes.md` (D-1).

## Verdict

Deficit formation is live. Fix the Kc asymmetry before trusting stage-weighted losses.
