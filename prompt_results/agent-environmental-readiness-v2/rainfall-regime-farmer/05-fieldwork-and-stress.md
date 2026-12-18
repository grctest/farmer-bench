# Stage 5 — Fieldwork and stress effects

**Question.** Do rain-driven trafficability and crop water stress change real
daily decisions, not just notices?

**Evidence.** Source-verified; runtime not re-probed.

## Intended design

`lat.md/weather.md#Work windows` defines `workWindowForDay`, `assessWorkWindow`
and codes `LIGHTNING_WINDOW`/`SMOKE_RESTRICTED`/`TRAFFICABILITY`/`OK`; spray,
harvest and outdoor verdicts all respect trafficability, and field-work tools
refuse a closed window with `WORK_WINDOW_CLOSED`. `lat.md/weather.md#Field
weather` says `settleFieldWeatherAndSoil` is the field-level bridge between
regional weather and soil water, with `updateSoilWithFlux` the sole writer of
tile drainage. `lat.md/crops.md#Crop development` says GDD accrues only while
the seedbed is trafficable and daily quality is a geometric stress product.

## What works (source-verified)

- `weather.ts#assessWorkWindow` / `work-window.ts` verdicts are published in the
  weather view (`observe-views.ts` 2319–2329) and per field (`3731–3734`), with
  `enablingTool: window.spray.enablingTool ?? 'manage_work_windows'`. Field spray
  carries tomorrow's `forecastBand` beside the verdict (3740–3752).
- `isTrafficable` has two gates — frozen ground below 2 °C and a ~95%
  field-capacity wet threshold (`lat.md/weather.md#Work windows`). GDD accrual
  is gated on trafficability (`agronomy.ts` 1459).
- Rain reaches soil: `settleFieldWeatherAndSoil` (agronomy.ts 1354–1365) divides
  precipitation and et0 into quarter-day flux, `soil.ts#updateSoilWithFlux`
  writes tile drainage, and pond depth / drainage notices are produced.
- Water stress is live, not cosmetic: `agronomy.ts#etWaterQualityFactor` (182)
  and `etDeficitYieldFactor` (166, used at 246–252 and 1946) price stage-specific
  ET deficits through `yield.ts#WATER_STRESS_KY` (199) and
  `yield.ts#etDeficitYieldFactor` (312). The legacy `waterStressFactor` is
  advisory only.
- Heat-dome uplift settles once in `weather.ts#resolveWeatherForDay` (2098–2121),
  moving tMax/tMin/et0/rh by the persisted event magnitude.

## What is broken or missing for the agent

1. **Two drought predicates in the agronomy pass.**
   `settleFieldWeatherAndSoil` receives the event-only `drought`
   (`agronomy.ts` 1275–1279, passed at 1360), while the ET-potential line uses
   `droughtForEt = droughtActiveForState(state, ...)` (1280, used at 1952),
   which also counts a drought climate regime. A drought regime therefore
   lifts ET potential but does not get the field-weather drought treatment.
   → Finding **M5**.
2. **The spray decision's forecast is today's realized band, not a forward
   spell.** The field `forecastBand` beside the spray verdict is a one-day
   band (observe-views.ts 3740–3752) and the public forecast omits band/streak
   structure (**H4**) and is regime-blind (**H1**). An agent cannot reliably
   schedule a multi-day spray window against an upcoming dry run.
3. **Closed windows are actionable but the forecast that explains them is
   split across two tools with different truth** (H1 vs the regime-aware
   `forecastOutlook`), which can under- or over-state rain-driven closures.

## Fix

- Pass one drought predicate (or both explicitly named) into
  `settleFieldWeatherAndSoil` so a drought regime applies the same rain/ET
  treatment in settlement and stress — change the `drought:` argument at
  `agronomy.ts#1360` to the shared predicate already computed at 1280.
- Expose wet/dry streaks on the forward forecast rows (H4) and make
  `get_weather_forecast` regime-aware (H1) so the spray/harvest verdict and its
  published band describe the same day.
