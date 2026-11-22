# Stage 2 — Water balance

Does each tick actually update soil water with infiltration, evapotranspiration and drainage rather than holding moisture constant? **Yes.** The physics is real and settles into field state every phase. This is the strongest link in the rainfed-drought chain. [[lat.md/crops#Soil]] [[lat.md/land-water#Drainage]]

## What works

- `updateSoilWithFlux` (`src/farmbench/engine/soil.ts#updateSoilWithFlux:345-430`) is a genuine daily water balance: infiltration is `min(precipMm, 50)` with the excess as runoff (`:350-351`), drainage is the amount above field capacity scaled by `1 − retention` (`:356-359`), and ET is `min(waterAfterDrain − wiltingPointMm, et0Mm)` floored at zero (`:360-361`). Soil water is then reduced by ET and clamped at wilting point (`:362-365`). It returns a `waterFlux` record with `precipitationMm`, `infiltrationMm`, `runoffMm`, `drainageMm` and `evapotranspirationMm` (`:371-377`).
- The agronomy tick calls it for every field on every phase: `updateSoilWithFlux(field.soil, { precipMm: drought ? 0 : localWeather.precipMm / 4, et0Mm: (localWeather.et0Mm * (drought ? 1.5 : 1)) / 4, ... })` (`src/farmbench/engine/agronomy.ts:694-702`), then carries `soilAfterWeather` into runoff, nutrient uptake and crop advance (`:703-720`, `:1127`). Dividing by four across the four phases composes to one full daily balance; the 1460-tick clock makes this a real 365-day integration. [[lat.md/simulation#Tick ordering]]
- Weather inputs are live and seeded: `weatherForRunDay` (`agronomy.ts:515-520`) → `fieldWeather` (`:551-556`) gives per-field `precipMm`, `et0Mm`, temperatures. `dailyWeather` (`weather.ts#dailyWeather:103-148`) computes `precipMm` from monthly normals × rain intensity (`:121-126`) and `et0Mm` from temperature and wind (`:127`). [[lat.md/weather#Daily weather]]
- A drought event makes the balance harsher: `isEventActive(state.events, 'drought', ticks)` (`agronomy.ts:521-525`) sets precipitation to zero and multiplies ET demand by 1.5 (`:695-696`). The event is catalog-backed at 12% annual probability / 28 ticks (7 days) (`src/farmbench/catalog/data/events/events.json:5-12`; [[lat.md/events-markets#Events]]).
- Field trafficability is genuinely recomputed each tick from the settling soil (`agronomy.ts:789-802,859` via `soil.ts#isTrafficable:448-456`), so a wetting/drying cycle also changes field access.

## What is broken or missing for an AI agent

- **No agent-visible flux.** Although `waterFlux` is computed, `buildObservation` (`observe.ts:667-707`) publishes only the resulting `soilWaterMm` (`:677`). The agent cannot see infiltration, drainage or ET amounts, so it cannot verify that its moisture model matches the simulator's. [[lat.md/tools#Observations]]
- **Dry spells are uncalibrated.** `dailyWeather` uses monthly-normal × random intensity, and the calibrated wet-day generator `gammaPrecipMm` / `PRECIPITATION_GAMMA` (`calibrated-weather.ts:143-181`) has no production caller (`weather.ts:11` imports the constant but never uses it). Drought duration/intensity therefore rests on a provisional 12%/7-day event rather than a calibrated precipitation process. [[lat.md/weather#Daily weather]]
- **ET demand is not stage-scaled in the balance.** `et0Mm` is a weather-only quantity (`weather.ts:127`); the stage-weighted crop coefficient lives in a *different* function (`etWaterQualityFactor`, `agronomy.ts:98-124`) that is irrigation-gated (Stage 4). The water balance itself has no crop-stage demand signal, so "crop water demand at each growth stage" is not physically modeled for rainfed fields.

## How to fix

- Surface `waterFlux` (especially `evapotranspirationMm`, `drainageMm`, `infiltrationMm`) on `FieldObservation` (`observe.ts:173-190`) so the agent can reconcile the balance.
- Route wet-day amounts through `gammaPrecipMm` (`calibrated-weather.ts:160-181`) inside `dailyWeather` (`weather.ts:103-148`) so dry-spell frequency and severity are calibrated; add a fixed-seed assertion for consecutive low-rain days.
- Introduce a stage-aware ETm (crop coefficient × `et0Mm`) in the agronomy flux so crop water demand — not just reference ET — drives depletion for every field, rainfed or irrigated.

## Evidence

Source-verified: `soil.ts:345-430,438-456`; `agronomy.ts:515-556,694-720,789-802,859,1127`; `weather.ts:103-148,615-650`; `events.ts:30-41`; `catalog/data/events/events.json:5-12`; `calibrated-weather.ts:143-181`; `weather.ts:11`; `observe.ts:667-707`. Runtime seeded probe unavailable (environment EIO), see folder README.
