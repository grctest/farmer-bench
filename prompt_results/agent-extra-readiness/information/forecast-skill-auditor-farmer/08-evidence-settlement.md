# Stage 8 — Evidence and settlement: is skill actually scored over a 365-day year, or cosmetic?

## Documented contract

- `lat.md/marketing-channels.md#Marketing plans`: forecasts remain pending until the target day's market close is recorded; `recordMarketClose` retains bounded realized closes; verification scores only past targets with a published price profile; pending forecasts reported, never guessed.
- `lat.md/invariants.md#...`: forecasts need `horizonDays` 1..3650 and **all resolution fields together**.
- `lat.md/scoring.md`: the headline score is NAV (holding + forced-liquidation); no forecast-skill term is described.

## Source-verified trace

**Live on-the-fly scoring (works):**
`get_forecast_calibration` (`tools/registry/info-economy.ts:1376`) and `submit_forecast`'s immediate calibration (`:1315`) call `forecastCalibrationReport` over `info.forecastSubmissions`, resolving price actuals through `cachedPriceResolver(state.market?.closeHistory)` (replay fallback off). `engine/markets.ts#recordMarketClose` (`:81`, `MARKET_CLOSE_HISTORY_LIMIT = 3650` at `:38`) is written nightly by `engine/market-system.ts:512-517` and `engine/market-rhythm.ts:234`. A price forecast's target inside one 365-day year is within both the 3650-day close-history bound and `PRICE_HISTORY_MAX_DAYS = 3650` (`engine/marketing-plan.ts:44`). So a past price forecast is scored iff its crop had a recorded close; otherwise it stays pending. `get_value_of_information` exposes read-only `actual` (`info-value.ts:124-133,171`) only when such a close exists.

**Persisted resolution seam (dead):**
`engine/observe-alerts.ts#resolvedForecastOutcomes` (`:3393-3424`) has a live caller (`engine/observe.ts:4113`) and feeds observation's `forecastIds` / resolved outcomes (`:2749-2762`, `:4691-4704`) plus the sales slice `forecasts[].resolved`/`error` (`engine/observe-views.ts:1998-2010`). It reads `resolvedYearIndex`, `resolvedDay`, `realizedValue`, `error` off `state.forecasts`. But **no production writer ever sets those fields**: `state.forecasts` is written only by `submit_forecast` → `toForecastRecordState` (`tools/registry/info-records.ts:146-177`), which sets none of them; a repo-wide grep for `resolvedYearIndex|realizedValue` in `src/farmbench` finds only the type (`engine/state/sensing-state.ts:99-101`), the invariant checks (`engine/state/invariants-sensing-marketing-water.ts:324-349`) and these readers. Consequently `resolved` is always `false`, `error` always `null`, and `resolvedForecastOutcomes()` always returns `[]`.

**Fixed-seed probe:** skipped per operator instruction; **runtime behavior was not re-probed**. All conclusions here are static file/symbol evidence and live-caller chains.

## What works

- Skill **is** genuinely scored at settlement time through the read tools: MAE/RMSE/bias/Brier/interval-coverage are computed from real submissions against recorded market closes and deterministic weather. It is not a pure no-op, and price forecasts are included. The suspected seam (price scored without a realized close) is **not confirmed**: `forecastCalibrationReport` skips a price submission when `realized === null` (`:489`), and `cachedPriceResolver` never replays truth by default.

## What is broken / missing for an AI agent

- **The persisted "pending → resolved" lifecycle advertised in observation is cosmetic.** `get_observation` can never show a forecast as resolved, never shows its realized value/error/interval hit, and `get_observation`'s `forecast.resolvedCount` is derived from a field nobody writes. An agent that trusts the observation slice to confirm "each forecast was scored" gets `false`/`null` forever, even though `get_forecast_calibration` has scored it.
- **Forecast skill does not enter final scoring** (`lat.md/scoring.md`) or any marketing-plan grade (`marketing-plan.ts#evaluateMarketingPlan`), so over a 365-day year the mechanic is observable only through the calibration read tool, not through NAV.

## Fix

Add a night settlement step (e.g., in the market/rhythm night system after `recordMarketClose`) that, for each `state.forecasts` record whose target day has closed, writes `resolvedYearIndex`/`resolvedDay`, `realizedValue` (from the recorded close for price or `weatherForRunDay(..., climate)` for weather), `error` and keeps `p10`/`p90` for `intervalHit` — respecting the invariant that all resolution fields appear together. If on-the-fly-only scoring is intentional, delete the dead resolution fields/readers and document that calibration lives solely in `get_forecast_calibration`. Either way, state explicitly in `lat.md/marketing-channels.md#Marketing plans` whether forecast skill affects the final score.
