# Stage 2 — Weather interval: are calibrated bands real and do they age toward the realized day?

## Documented contract

`lat.md/weather.md#Forecasts`: `forecastWeather` requires target day 1–365, horizon 0–7 and `issuedDay === targetDay - horizonDays`; it reads truth from `dailyWeather` (or `weatherForField` with a field) and perturbs with normal noise scaled by `forecastErrorScale(horizonDays) = 0.05 + 0.12 * horizonDays` (±5 °C temp, ±20 mm precip, ±30 pp humidity). `forecastWeatherWithConfidence` wraps the point in p10/p50/p90 using `CENTRAL_80_Z = 1.28155`. Intervals never invert; `tightenForecastInterval` narrows without clipping negative temperature p10 to zero; coverage scores only past target days.

## Source-verified trace (live caller chain)

- `engine/weather.ts#forecastWeather` (`:604`): validates target/horizon/issuedDay (`:611-634`), resolves truth (`:635-656`), applies scaled noise (`:657-669`), floors/clamps (`:670-687`). `forecastErrorScale` (`:1746`) = `0.05 + 0.12*horizonDays` — **band width genuinely shrinks as horizon → 0**.
- `engine/weather.ts#forecastWeatherWithConfidence` (`:691`) → `forecastInterval` (`:1751`) builds p10/p50/p90 with `CENTRAL_80_Z` (`:238`), floors physical minima and raises p90 to at least p10 (`:1759-1767`). Verified live.
- **Live consumers**:
  - `tools/registry/observe.ts:555` (`get_observation`) generates 1..N-day bands and tightens/coarsens them (`:566,572,585-599`).
  - `engine/observe-alerts.ts#publishedForecastBand` (`:2095`) and `#forecastBandDay` (`:2115`) copy every variable into a published band; used by `observe-alerts.ts:2122,2144,2218` and `engine/observe-views.ts:3790-3822`.
  - `tools/registry/info-advice.ts:129,192-196` uses `forecastWeatherWithConfidence` + `tightenForecastInterval` for paid weather reads.
  - `tools/registry/field-work-advisory.ts:198-255` uses the band width as a pest-advice confidence.
  - `tools/registry-work-order-harvest.ts#forwardHarvestForecastMinC` (`:208-228`, called `:521,862`) uses forecast tMin to gate harvest work orders.

## What works

- Intervals are **real**: seeded, horizon-scaled, banded at the central 80%, physically floored and non-inverted, and demonstrably consumed by multiple live tools and observation paths. They age toward the realized day by construction.

## What is broken / missing for an AI agent

- **Truth basis differs by caller.** `tools/registry/observe.ts:555-560` calls `forecastWeatherWithConfidence(seed, targetDay, horizonDays, issuedDay)` with **no `field`/`climate`/`yearIndex`**, so `forecastWeather` reads `dailyWeather(seed, targetDay)` (year-0, neutral-regime baseline; `engine/weather.ts:647-648`). By contrast `tools/registry/field-work-advisory.ts:203-216` passes `climate: input.state.climate` and `yearIndex`, so its forecast truth is field-level, regime-aware weather (`weatherForField`). Settlement truth is `engine/weather.ts#weatherForStateRead` (`:2125`) with the persisted regime. Thus the band the agent sees, the band used for advice, and the value used for scoring come from three different truth bases in a regime year.
- No helper in this stage is dead: `forecastWeather`, `forecastWeatherWithConfidence`, `tightenForecastInterval`, `publishedForecastBand` and `forecastBandDay` all have live callers. (`engine/observe-alerts.ts#standardCellWeatherFor` is advisory-only but out of this lens; it is documented as such in `lat.md/weather.md#Field weather`.)

## Fix

Thread `state.climate`, `clock.yearIndex` and (when available) the climate catalog into the `get_observation` forecast call via `ForecastFieldOptions`, exactly as `field-work-advisory.ts` does, so the published band and settlement truth share one regime. Keep the band/advisory basis (`settlementInput:false`) unchanged — only the truth resolver should be aligned.
