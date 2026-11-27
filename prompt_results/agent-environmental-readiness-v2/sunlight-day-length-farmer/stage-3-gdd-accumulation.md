# Stage 3 — GDD accumulation

**Verdict: Functional thermal-time mechanic; the light half of the lens is not consumed by crop development.** Each tick adds heat units from actual daily temperature with the stand's base and upper cutoff, but solar radiation is read only by energy enterprises and observation.

## Design intent

`lat.md/crops.md#Crop development` describes GDD-driven, climate-shaped growth with a per-tick quality product; `lat.md/weather.md#Daily weather` says the daily record carries temperature and solar; `lat.md/validity#Calibration and performance` requires named bands for calibrated quantities.

## Traced caller chain

`createAgronomySystem.run` (`agronomy.ts#createAgronomySystem:775-778`) → `settleFieldWeatherAndSoil` (`agronomy-field-weather.ts:68-103`, resolves `weatherForRunDay` + field weather) → `quarterlyCropGdd(stand, tMin, tMax, day, soilTemp, regimeShift)` (`agronomy.ts:880-890,687-725`) → `gddForDay` (`phenology.ts:407-430`) → `advanceFieldCrop` (`crop-completion.ts`) → `advanceCropStandTick` (`phenology.ts:557-670`). Solar readers are `diversified-enterprises.ts#solarEnergyKwh` and `observe-views.ts:1455/1845` only (source scan).

## What works (source-verified)

- `gddForDay` uses `max(0, (min(tMax, upper)+max(tMin, base))/2 - base)` with a bounded `growingSeasonShiftDays` multiplier (`phenology.ts:425-429`); the `upperTempC` cutoff prevents runaway heat units.
- `quarterlyCropGdd` divides daily GDD by 4 for the phase tick and passes local (not regional) field weather (`agronomy.ts:695-702,880-890`).
- `[runtime-probed]` Seed `"1"` seasonal thermal totals: corn/soybean (base 10/upper 30) 1926 GDD, sorghum (12/38) 1578, winter wheat (0/25) 4162 — enough for spring crops, confirming this is a real calendar accumulator, not a flat advance.

## What is broken / missing for an AI agent (source-verified)

- `solarMj` is generated with cloud coupling and the Ames anchor (`weather.ts#clearSkySolarMj:310-316`, `#dailyWeather:355-364`) but no crop-development call path reads it: `gddForDay`, `effectiveGddForDay` and `quarterlyCropGdd` are temperature-only. A sunny and an overcast day with the same temperature change panel output and a readout, not flowering or yield.
- `dayLengthHours` is called with `DAYLIGHT_LATITUDE_DEG = 42` (`agronomy.ts:182,719`) while `AMES_ANCHOR.latitudeDeg = 42.03` (`calibrated-weather.ts:20`) has no live caller in the day-length path.
- `agronomy.ts.new` duplicates the whole module (`src/farmbench/engine/agronomy.ts.new`) and can mislead a tool-chain trace; it is not the live module.

## How to fix

Add one canonical, bounded solar modifier derived from `amesSolarAnchorGapMm` (`calibrated-weather.ts:44-49`) and consumed inside `effectiveGddForDay` (`phenology.ts:988-1015`) or as a `solarQuality` category in `dailyQualityProduct` (`:673-711`), keeping un-gated crops byte-identical and the `weather` RNG stream isolated. Pass `AMES_ANCHOR.latitudeDeg` into `quarterlyCropGdd`; retire `DAYLIGHT_LATITUDE_DEG` and remove `agronomy.ts.new`. Add a seeded same-temperature/different-solar counterfactual band.
