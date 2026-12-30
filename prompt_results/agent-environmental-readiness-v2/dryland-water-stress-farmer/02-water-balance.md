# 02 — Water balance

## Scope

Does each day update soil water with infiltration, evapotranspiration and drainage rather than holding moisture constant?

## What works

- `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` is called on every agronomy tick (4/day). It splits the day's precipitation and `et0` into quarter-day steps (`precipMm: localWeather.precipMm / 4`, `et0Mm: (localWeather.et0Mm * (drought ? 1.5 : 1)) / 4`, `hours: 6`) and calls `src/farmbench/engine/soil.ts#updateSoilWithFlux`.
- `updateSoilWithFlux` computes infiltration (capped by `infiltrationCapacityMm`), runoff, gravity drainage above field capacity (modulated by `controlledDrainageRetention`), tile drainage (capped at the tile floor), ET (`min(available water above wilting point, et0Mm)`), and temperature blending; it is the sole writer of tile drainage to soil water.
- Runtime (seed 1, F-001, dry arm): daily morning soil water tracked rainfall and dry spells (80 → 92.1 after 18.9 mm; 80 → 129.1 after 56.1 mm; returns to 80 at the wilting point). Soil water was not held constant; over the season the field spent months pinned at wilting point (80 mm).
- `lat.md/crops.md#Soil` and `lat.md/weather.md#Per-field weather and soil settlement` describe this path accurately.

## What is broken or missing

1. **ET potential and ET actual use different demand levels (crop-coefficient asymmetry).** The soil flux receives
   `et0Mm = et0 * (drought ? 1.5 : 1) / 4` with no crop coefficient, but the Ky denominator is
   `etPotentialMm = et0 * (drought ? 1.5 : 1) * cropKc / 4`
   (`src/farmbench/engine/agronomy.ts#createAgronomySystem`, around the `etWaterQualityFactor` call; `cropCoefficient` from `src/farmbench/engine/weather.ts#cropCoefficient`).
   Because ETa can never exceed `et0`, and `ETm = kc * et0`, a fully watered crop has `ETa/ETm = 1/kc`:
   - vegetative (kc 0.85): ratio > 1 → no deficit;
   - flowering (kc 1.15, corn): ratio 0.87 → `1 - 1.5 × 0.13 = 0.804`;
   - grain_fill (kc 0.95): ratio > 1 → no deficit.
   `etWaterQualityCounterfactual` then tries to correct this for irrigated acres by quietly multiplying `etPotentialMm` by `0.85` (`irrigatedFactor`), which is not an irrigation model — irrigation enters through soil water, which is already accounted for in `ETa`.
   Runtime proof: the synthetic whole-field control (soil reset to field capacity each morning) still showed `waterQuality = 0.804347826` at flowering (`cumQ` 0.68), while every other stage was ~0.96.
2. **The legacy soil-water fraction is an independent multiplicative water channel.** `waterChannel = min(legacyWaterQuality, rainfedFactor)` where `legacyWaterQuality = 1 - waterStress(soil)` and `soil.ts#waterStress` returns `1 - (waterMm − wiltingPoint)/(fieldCapacity − wiltingPoint)`. So any depletion below field capacity lowers `waterQuality` linearly, independent of `ETa/ETm`; at wilting point it is 0. In the whole-field dry probe `waterQuality` was 0 for most of the season, and cumulative quality collapsed to 0.334. The two channels are not reconciled, and the doc presents the Ky ET-deficit path as the authority.
3. **Zoned crops do not see the water balance at all.** Zoned stands are advanced with `advanceAllZones` (`src/farmbench/engine/crop-zones.ts#advanceAllZones`), which is fed `qualityForZone` in `agronomy.ts`; that callback sets `waterQuality: waterloggingStressFactor(zoneWfps)` (i.e. only excess-water stress). The dry side (ET deficit / legacy fraction) is never passed in. The zone soil is not tracked (`zone.soilWaterMm` stays undefined; `wfpsByField` uses the field soil). Runtime: with soil water pinned at 80 mm for 100+ days the zone stand's daily `waterQuality` was 1.0 every day.

## Fix

- Pass the crop coefficient into the soil flux (or apply `kc` to the actual ET after the fact) so that `ETa/ETm → 1` when soil water is not limiting:
  `et0Mm: (et0 * (drought ? 1.5 : 1) * cropKc) / 4`, and derive `etPotentialMm` from the same `cropKc` expression. Remove the `* 0.85` `irrigatedFactor` fudge from `etWaterQualityCounterfactual` or document it as a supply factor.
- Decide whether `legacyWaterQuality` is an input channel or a fallback: if the ET-deficit relation is the authority, stop taking `min()` with the linear soil fraction (or only use it where no Ky crop table exists).
- Feed the same `etWaterQualityFactor` into `qualityForZone` for zoned stands using the field's settled soil flux and each zone's stage. Add a test that a zoned stand at wilting point reaches < 1 `waterQuality`.

## Evidence classes

`source-verified` (`soil.ts#updateSoilWithFlux`, `agronomy-field-weather.ts#settleFieldWeatherAndSoil`, `weather.ts#cropCoefficient`), `runtime-probed` (seed-1 daily soil-water trace; whole-field control water-quality trace).

