# Stage 3 — GDD accumulation

## What the agent needs

Each day must add heat units from actual daily temperature with the right base and upper cutoff, not a flat calendar advance.

## What works

- `gddForDay(base, tMin, tMax, upper, shift)` (`src/farmbench/engine/phenology.ts:407-430`) computes the bounded trapezoidal heat units and validates ordering. [source-verified]
- `agronomy.ts` feeds local weather into stand GDD each tick (`:920`, `:763` uses `weatherForRunDay`, so climate-regime-adjusted weather is the authority). [source-verified]
- Docs: `lat.md/crops.md#Crops and soil#Crop development`, `lat.md/weather.md#Weather and climate#Daily weather`. [source-verified]

## What is broken or missing

- **S-01 (Critical):** solar radiation never paces development. `DailyWeather.solarMj` is consumed only by `diversified-enterprises.ts#solarEnergyKwh` and observation; `gddForDay`, `effectiveGddForDay` and `quarterlyCropGdd` read temperature only. [source-verified] A sunny vs overcast season changes panel output and a readout, not flowering, quality or yield — the persona edge is zero.
- **S-09 (Low):** `advanceStandDay*`, `vernalizationFraction` and `daylightResponseFactor` aliases (`phenology.ts:965-967`) have no live production callers, and `agronomy.ts.new` duplicates the module. [source-verified]

## How to fix

Add a bounded, catalog-declared solar modifier consumed by `effectiveGddForDay` or `dailyQualityProduct` with an isolated weather RNG stream; delete dead aliases and the `.new` artifact or route them through `quarterlyCropGdd → effectiveGddForDay → advanceCropStandTick`.

## Renewal (current source)

Stage remains partially functional: `gddForDay` (`phenology.ts:407-430`) and the live `agronomy.ts:770-798` path are real, but solar enters only `advanceStandDayWithClimate` (`:1087`, `:1121`), which has no production caller (F1). Dead aliases and `agronomy.ts.new` remain (F5).
