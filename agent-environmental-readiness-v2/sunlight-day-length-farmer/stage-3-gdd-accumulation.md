# Stage 3 — GDD accumulation

**Functional for thermal time; not functional for solar radiation.** Each tick adds heat units from actual daily temperature with the correct base and upper cutoff, and the stand mutates, but no engine system converts solar radiation into development or quality.

## Design intent

`lat.md/crops.md#Crop development` specifies canonical Celsius GDD with base/upper cutoffs and GDD-driven stages; `lat.md/weather.md#Daily weather` says the daily record carries solar radiation and temperature which GDD consumes. `lat.md/core-primitives.md#Units` pins GDD as Celsius-days (no °F offset).

## What works

- `gddForDay` (`phenology.ts#gddForDay:253-274`) computes `max(0, (min(tMax, upper) + max(tMin, base))/2 - base)` — correct base floor and upper cutoff, non-negative.
- `quarterlyCropGdd` divides the daily value by four and is called on every agronomy tick from `createAgronomySystem` (`agronomy.ts:653-662`), so a season accrues thermal time from real daily weather rather than a flat calendar advance.
- `advanceCropStandTick` adds GDD to `stand.gddAccrued`, recomputes `stageForGdd`, and closes a per-day quality integral at Night (`phenology.ts:317-408`).
- `chillingHoursSincePlanting`/`dayLengthHours` helpers are imported and called for vernalization-flagged stands (`agronomy.ts:514-544`); base and upper temperatures come from the crop catalog via stand creation (`crop-completion.ts:638-640`).

## What is broken / missing for an AI agent

- `DailyWeather.solarMj` is now seeded, cloud-attenuated and anchored to `AMES_ANCHOR.solarMjPerM2PerDay` (`weather.ts:318-364`; `calibrated-weather.ts:17-30,309-316`), but its **only production consumers are the energy enterprise** (`diversified-enterprises.ts#solarEnergyKwh:101-108`) and observation views (`observe-views.ts:1005,1229`). No crop-development or quality path reads it: `gddForDay`, `effectiveGddForDay` (`phenology.ts:706-733`) and `quarterlyCropGdd` consume temperature only.
- Consequence: a sunny vs overcast flowering week changes observed `solarMjToday` and panel output but leaves stand GDD, stage, quality and yield identical. The persona's solar-radiation edge is zero for crop development.
- `applyClimateRegime`/`applyClimateRegimeState` scale solar (drought ×1.15, wet ×0.7, heat ×1.1 — `weather.ts:983-1053,1401-1444`), but since crop code ignores solar, these regime differences also fail to reach yield.

## How to fix

Introduce a bounded, published radiation modifier: either add a `solarQuality` term to `dailyQualityProduct` (`phenology.ts#dailyQualityProduct:410-449`) driven by `solarMj` vs the Ames anchor gap (`calibrated-weather.ts#amesSolarAnchorGapMm:42-48`), or multiply thermal GDD by a clamped radiation factor inside `effectiveGddForDay` for configured crops. Keep the `weather` RNG stream isolated (`lat.md/simulation#Determinism`) and keep ungated crops byte-identical. Add a seeded counterfactual: identical temperatures but different `solarMj` must produce different flowering day and harvested bushels.

Citations: [[lat.md/crops#Crop development]], [[lat.md/weather#Daily weather]], [[lat.md/core-primitives#Units]], [[lat.md/simulation#Determinism]].
