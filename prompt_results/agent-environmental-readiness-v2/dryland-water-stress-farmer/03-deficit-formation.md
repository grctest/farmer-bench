# Stage 3 — Deficit formation

Do dry spells actually accumulate an ET deficit relative to crop water demand at
each growth stage?

## What is supposed to happen

`lat.md/crops.md` → "Yield and harvest": `ETa` (actual) falls below `ETm`
(potential) when the soil cannot supply demand, and the deficit is the driver of
the Ky loss.

## What the code does

- Actual ET: `soilWeatherFlux.waterFlux.evapotranspirationMm` from
  `updateSoilWithFlux` (capped at available water).
- Potential ET at the field: `(localWeather.et0Mm * (droughtForEt ? 1.5 : 1) * cropKc) / 4`
  in `src/farmbench/engine/agronomy.ts` lines 1943-1945.
- Both feed `src/farmbench/engine/agronomy.ts#etWaterQualityFactor`
  (lines 166-181) → `etWaterQualityCounterfactual` → `etDeficitYieldFactor`.

## What works

- The deficit is real: when the soil dries toward wilting point, `ETa` drops and
  the ratio `ETa/ETm` falls, which directly lowers the yield factor.
- Drought events amplify `ETm` by 1.5, making dry spells bite harder.

## Gaps for an AI agent

- `etPotentialMm` is divided by 4 to match the tick, but `cropCoefficient`
  returns a stage band that can be as low as 0.5 at maturity (weather.ts), so
  late-season potential demand is halved and the deficit is understated exactly
  when grain fill is most sensitive (finding W-07).
- The deficit is computed from a single tick's flux, not accumulated over the
  stage; the Ky relation is applied per tick and folded into the daily quality
  product, so there is no explicit cumulative seasonal deficit the agent can
  target.

## Fix direction

- Accumulate per-stage `ETa` and `ETm` on the stand and publish the stage deficit;
  use the accumulated ratio for the Ky factor at stage exit.
