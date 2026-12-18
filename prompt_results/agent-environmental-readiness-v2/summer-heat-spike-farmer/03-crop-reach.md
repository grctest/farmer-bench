# Stage 3 — Crop reach: does the spike change flowering loss and final grade?

**Question (prompt §3.3):** does the higher maximum temperature change flowering heat loss and final grade on the affected field?

**Answer: WORKS.** The regime-aware `tMaxC` (including the spike) is passed into the shared crop kill gates; a hot flowering night increments persistent `floweringHotDays`, `floweringHeatYieldFactor` discounts the thermal quality channel, and that compounds into cumulative quality, harvest grade and growing-crop NAV.

## What works (source-verified)

- The per-tick agronomy pass calls `settleFieldWeatherAndSoil` (`src/farmbench/engine/agronomy-field-weather.ts:133`), which derives `localWeather` through `weatherForField` (`:991–1017`) → `weatherForRunDay` → `weatherForStateRead` — the spike-inclusive resolver. `src/farmbench/engine/agronomy.ts#createAgronomySystem` passes `tMaxC: localWeather.tMaxC` into `evaluateCropKillGates` at `agronomy.ts:1904` (also `:1408, 1545, 2131`).
- `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` (`:140–188`) increments `floweringHotDays` by one **on night ticks** when `tMaxC > FLOWERING_HEAT_RULES[crop].thresholdC`, resets to 0 on cool days (`:162–165`), and calls `floweringHeatYieldFactor` (`:166–171`). The verdict's `floweringHotDays` is written back to the stand (`agronomy.ts:1920, 1973`), so damage accumulates across nights rather than being a one-day notice.
- `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor` (`:678–696`) is neutral outside the crop's sensitive stage or below threshold; otherwise it returns `max(0, 1 - (midpoint(minLossPctPerDay, maxLossPctPerDay)/100) * hotDays)`. Published rules (`FLOWERING_HEAT_RULES`): corn threshold 32 °C, 5–10%/day, 1 hot day, stage `VT_R1`, kill 38 °C (`:586–594`); soybean 32 °C, 3%/day, **4** hot days, `R1_R2` (`:595–603`); canola 30 °C, 3–5%/day, 1 day (`:648–656`); pumpkin 32 °C, 3%/day, 2 days (`:637–645`). The kill threshold is a separate band (`crop-kill-gates.ts#floweringHeatKillThresholdC`, `#floweringHeatKillMinimumHotDays`, `:79–95`), so a spike can grade yield down without killing the stand.
- The verdict's `floweringHeatFactor` multiplies the `thermalQuality` channel (`agronomy.ts:2020–2032`), which is one factor in the daily-quality geometric product (`lat.md/crops.md#Crop development`); `lat.md/crops.md#Yield and harvest` states harvest settlement reads `yieldPotentialPerAcre × cumulativeQuality`. `src/farmbench/engine/scoring.ts#computeNav` prices growing crops through `growingCropValueCents` (`scoring.ts:1490`) — so the loss reaches value.
- `src/farmbench/engine/weather.ts#cropCoefficient` (`:1737`) scales ET by crop/stage and is consumed at `agronomy.ts:1937–1953`, keeping the water-quality channel on the same crop/stage basis.

## What is broken / missing

1. **Reach is conditional and unobservable in advance (H1 applied here).** A +5…+9 °C uplift only crosses a 30–32 °C threshold if the baseline day is already warm enough; soybean needs four consecutive hot nights. Because `get_weather_forecast` reads pre-spike truth (stage 1), the agent cannot tell whether an upcoming spike will actually arm the flowering gate on a given field. The mechanic works; the *decision* (e.g. irrigate or shade) is not informed by the tool the band points to.
2. **Spike does not feed the ET/water channel (L4).** `applyClimateRegime`/`applyClimateRegimeState` leave `et0Mm` unchanged after adding the uplift, while the dome path adds `meanDeltaC/5` (`weather.ts:2109–2115`). A spike therefore lowers yield only through flowering heat, not through extra ET demand on the same day — an under-modeled seam on irrigated summer fields.
3. **Regional-only uplift (L2).** `weatherForField` applies a persisted field microclimate (frost/hail/drydown/centroid) to a **regional** spike; `applyClimateRegime*` has no field-specific heat-exposure factor, so two fields kilometres apart receive the same spike. Physically defensible for a dome, but not documented as an assumption in the observation.
4. **`domeLossPerDay` is a separate band.** `crop-kill-gates.ts:174–187` applies an optional extra loss only when a heat-dome event record is active. This is the named extreme (out of lens scope) and is gated by the crop's own `minimumHotDays`, not `HEAT_DOME_REQUIRED_HOT_DAYS` — correct separation, noted so the two mechanisms are not confused.

## Fix (exact symbols)

- **H1:** see stage 1 — make `forecastWeather` (`weather.ts:604–656`) consume `weatherForStateRead`, so the flowering-heat threshold can be anticipated from `get_weather_forecast`.
- **L4:** add the spike's mean-temperature delta to `et0Mm` in `applyClimateRegime` (`:1435–1443`) and `applyClimateRegimeState` (`:1974–1982`), mirroring `weather.ts:2109–2115`, before `etWaterQualityFactor` is evaluated at `agronomy.ts:1946–1954`.
- **L2:** document the regional-spike assumption on `observe-views.ts#spikeProbabilityBand.basis`, or add a bounded field `heatExposureFactor` in `weatherForField` (`:991–1017`) that scales the spike before `evaluateCropKillGates` receives `tMaxC`.
- No change to `FLOWERING_HEAT_RULES` or `FLOWERING_HEAT_MINIMUM_HOT_DAYS_DEFAULT` is warranted — both are reachable as published and are not part of this audit's requested scope.

## Docs / source cited

`lat.md/crops.md#Crop development`, `#Yield and harvest`, `#Planting timing and weather losses`; `lat.md/scoring.md#NAV and outcomes`; `src/farmbench/engine/agronomy.ts:1855–2045`; `src/farmbench/engine/agronomy-field-weather.ts:133`; `src/farmbench/engine/crop-kill-gates.ts:27–95, 140–188`; `src/farmbench/engine/timing-curves.ts:586–696`; `src/farmbench/engine/weather.ts:1737, 991–1017, 2109–2115`; `src/farmbench/engine/scoring.ts:1490`.
