# Stage 4 — Calibration

**Question:** does `forecastCalibrationReport` score price accuracy against the recorded
nightly close as well as weather outcomes?

**Docs read:** `lat.md/information-programs.md` (Advice and rumours: value-of-information
readout), `lat.md/marketing-channels.md#Marketing plans`.

## What works

- `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport` (lines 466–626)
  loops every submission whose target day has passed, and for a price variable resolves
  the realized value through `ForecastRealizedValueResolver` (default
  `cachedPriceResolver`), never through the submission's own value (lines 482–490).
- Live callers pass the persisted close history:
  `cachedPriceResolver(state.market?.closeHistory)` in
  `src/farmbench/tools/registry/info-economy.ts` (lines 1319, 1347, 1380, 1394) and
  `src/farmbench/tools/registry/info-value.ts` (lines 132, 156, 162).
- The report publishes per-variable MAE/RMSE/bias/Brier plus aggregate metrics, an
  explicit `mixedUnits` flag when more than one variable's units are pooled
  (lines 622–624), and per-error rows (`ForecastErrorRecord`).
- Interval coverage across weather *and* price is
  `src/farmbench/engine/marketing-plan.ts#forecastIntervalCoverageAllVariables`
  (lines 628–690); the weather-only legacy figure survives as `legacyIntervalCoverage`
  in both tools.
- Weather actuals come from `src/farmbench/engine/weather.ts#weatherForRunDay` and price
  actuals from the recorded close.

## What is broken or missing for an AI agent

1. **Same-day hindsight is scored.** A submission with
   `targetAbsolute === currentAbsolute` is accepted (`createForecastSubmission`) and
   scored (`targetAbsolute > currentAbsolute` is the only skip). At Night of day D the
   evening close for day D is already in `closeHistory`, so an agent can read the current
   price and submit a "forecast" for today that verifies perfectly.
   **Probe (seed 1):** corn closes for days 1–5 are `502, 497, 500, 511, 515`; submitting
   `price` for day 1 at night of day 1 with value 502 and interval [492, 512] produced
   `verified: 1, pending: 0, MAE: 0` (error row forecast 502, actual 502).
2. **Weather calibration omits the live climate regime and heat-dome uplift.** The tools
   call `forecastCalibrationReport`/`forecastIntervalCoverageAllVariables` without a
   `ClimateState`, so `weatherForRunDay` resolves with `climate: undefined` and no
   `events`/`tick` (`src/farmbench/engine/weather.ts#weatherForRunDay`, line 2034;
   heat-dome uplift is applied only when events and tick are supplied, lines 2098–2121).
   Under a persisted non-neutral regime or an active heat dome the scored weather is not
   the weather the agent experienced.
3. **The default resolver silently verifies nothing.** `resolveRealized ??
   cachedPriceResolver()` (lines 475, 665) closes over no history and
   `allowReplayFallback = false`, so every price forecast is `pending` for any direct
   engine caller that omits the resolver. The tools happen to pass it; nothing forces it.
4. **The public resolution seam is never written.** `ForecastRecordState` declares
   `resolvedYearIndex`, `resolvedDay`, `realizedValue` and `error`
   (`src/farmbench/engine/state/sensing-state.ts`, lines 88–103), and readers exist
   (`src/farmbench/engine/observe-alerts.ts#resolvedForecastOutcomes`, line 3393; the
   horizon alert at lines 3283–3301; `observe.ts` line 4113 and the `v6` block's
   `resolvedCount`/`spreadPct` at lines 221–230, 688–695). No writer stamps them:
   `toForecastRecordState` writes none, and `submit_forecast` only appends. Consequently
   `resolvedForecastOutcomes` is always empty, `resolvedCount` is always 0, `spreadPct`
   is always 0, and the "past horizon" alert for a forecast never clears.
5. **Calibration is a dead end for decisions and validity.** Nothing aggregates the
   agent's forecast accuracy into a calibration band or gate. The only forecast-flavoured
   band is `forecast-central-80-coverage`
   (`src/farmbench/validity/calibration.ts`, lines 422–432), and its value comes from the
   operator evidence file (`scripts/data/calibration-evidence.json`), not from a run.
   `market-analyst-accuracy`/`-bias` are about the analyst read, not the agent's
   forecasts.
6. **A market-report day rewrites the day's close.** At Night,
   `src/farmbench/engine/finance-system.ts#createFinanceSystem` calls
   `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight` (line 187), which on a
   report day re-records the same `yearIndex/day` close with post-report prices
   (`recordMarketClose`, line 234), replacing the evening close the forecast was
   supposed to predict. The recorded "realized" value is therefore the post-report
   price, not the evening sale quote.

## How to fix

- Reject `targetAbsolute <= currentAbsolute` at submission (or require the close entry's
  commit tick to be after the submission tick before scoring).
- Thread `state.climate`, `state.events` and `state.clock.ticks` into the calibration calls
  so weather truth matches `weatherForStateRead`.
- Make `resolveRealized` required when any price submission is verified, or make the
  default resolver resolve `market.closeHistory` from state rather than an empty list.
- Stamp `resolvedYearIndex/resolvedDay/realizedValue/error` on `state.forecasts` from the
  same Night pass that records the close (or on calibration read), or delete the fields
  and their readers.
- Add a validity calibration band fed by the in-run forecast coverage/MAE, or explicitly
  document that forecast accuracy is unscored evidence.
- Keep the evening sale close immutable; record the market-report repricing as a
  separate entry (e.g. keyed by tick) or apply it to the next day's starting price.
