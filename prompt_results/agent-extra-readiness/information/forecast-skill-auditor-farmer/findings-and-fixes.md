# Findings and fixes

Ranked Critical / High / Medium / Low. Each finding is source-verified with a
live-caller chain; no runtime probe was run in this pass (batch rules), so
runtime behavior is **not re-probed**.

No Critical or High findings.

## FC-01 - Medium - Forecasts are generated under the default regime but scored against the year's climate regime

- **Evidence class:** source-verified.
- **Where:** producer
  `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` (646-686) ->
  `forecastWeather` (559-643), whose truth is `dailyWeather(seed, targetDay)`
  (line 596, default regime `normal`) because no caller supplies field climate
  options (`src/farmbench/tools/registry/observe.ts:555`,
  `src/farmbench/tools/registry/info-advice.ts:129-134`). Truth resolver
  `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport` (491-506)
  -> `weatherForRunDay` (`weather.ts:1974-1986`) -> `resolveWeatherForDay`
  (1988-2015), which applies `state.climate.regime` or
  `climateRegimeForYear` (978-1030; a non-neutral regime in ~45% of years even
  without a catalog). All three calibration call sites omit the climate
  argument (`src/farmbench/tools/registry/info-economy.ts:1282-1289`,
  `1343-1350`; `src/farmbench/tools/registry/info-value.ts:152-158`).
- **Why:** the submitted forecast and the realized value come from different
  weather processes whenever the year has a non-neutral regime, so skill
  scores measure the regime gap, not the agent's skill. The weather interval
  band is likewise calibrated against the wrong distribution.
- **Exact fix:** thread the run climate (and climate catalog) into both ends:
  pass `state.climate` and `state.climateCatalog` into `forecastWeatherWithConfidence`
  (add a `field` argument at the call sites) and into `forecastCalibrationReport`
  / `forecastIntervalCoverageAllVariables` at every call site; or have both use
  one shared `weatherForRunDay` resolver.
- **Positive regression scenario:** under a drought regime, a forecast drawn from the drought process scores near its stated error, and interval coverage stays near 80%.
- **Negative regression scenario:** in a neutral year the scores and bands are unchanged.

## FC-02 - Medium - Persisted forecast records are never resolved, so outcome views and advice `outcomeToDate` are dead

- **Evidence class:** source-verified.
- **Where:** the record type declares optional resolution fields
  (`src/farmbench/engine/state/sensing-state.ts:93-101`); `submit_forecast`
  writes only unresolved records (`src/farmbench/tools/registry/info-records.ts#toForecastRecordState`,
  142-174; caller `src/farmbench/tools/registry/info-economy.ts:1294-1303`).
  Readers: `resolvedForecastOutcomes`
  (`src/farmbench/engine/observe-alerts.ts:3181-3212`) and
  `src/farmbench/engine/observe.ts:3485-3507` (`outcomeToDate`). A grep of
  `src/` finds no writer of `resolvedYearIndex`.
- **Why:** the observation promises resolved forecast outcomes and per-advice
  `outcomeToDate`, but the set is always empty, so that feedback can never
  change a decision. Calibration is computed on the fly from
  `info.forecastSubmissions`, so only the persisted-outcome seam is dead.
- **Exact fix:** add a Night resolver (or resolve on read in `buildObservation`)
  that stamps `resolvedYearIndex/Day`, `realizedValue` and `error` from the same
  truth resolvers used by `forecastCalibrationReport`, then test one record.
- **Positive regression scenario:** after the target day, a forecast record carries `realizedValue` and appears in `resolvedForecastOutcomes`.
- **Negative regression scenario:** unresolved future records stay pending and the calibration report is unchanged.

## FC-03 - Low - A same-day target is accepted as a forecast after the weather is already known

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/marketing-plan.ts#createForecastSubmission`
  (350-357) rejects only `targetAbsolute < currentAbsolute`; the observation
  already publishes today's weather (`src/farmbench/engine/observe.ts`
  weather view) and the calibration truth for today is deterministic
  (`weatherForRunDay`).
- **Why:** an agent can submit a "forecast" for the current day copied from the
  published weather and get a zero-error score, inflating MAE/RMSE/coverage.
- **Exact fix:** require `targetAbsolute > currentAbsolute` (at least the next
  day), or tag same-day submissions as `nowcast` and exclude them from skill
  metrics.
- **Positive regression scenario:** a same-day submission is refused (or excluded), and a next-day submission still scores after the night.
- **Negative regression scenario:** existing tests that submit for future days keep passing.

## FC-04 - Low - Two exported `ForecastVariable` types share a name with different scope

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/info-state.ts#ForecastVariable` (128-133,
  includes `price`) and `src/farmbench/engine/weather.ts#ForecastVariable`
  (143, `keyof WeatherForecast['confidence']`).
- **Why:** an implementer importing from the wrong module gets a weather-only
  type and may conclude price forecasts are unsupported - exactly the stale
  suspicion this audit was asked to check.
- **Exact fix:** rename the weather-local type (e.g. `WeatherForecastVariable`)
  and keep `ForecastVariable` for the submission enum.
- **Positive regression scenario:** imports are unambiguous and price remains in the submission enum.
- **Negative regression scenario:** weather interval code keeps its key set.

## Notes (not findings)

- The suspected weather-only `ForecastVariable` seam is **resolved**: price is in the submission enum and is scored against recorded closes (stage 4/5).
- Pending price forecasts with no recorded close stay pending by design (`cachedPriceResolver` returns null, marketing-plan.ts:136-149); close history is bounded at 3,650 days (`MARKET_CLOSE_HISTORY_LIMIT`, markets.ts:37), enough for a season.
- The 365-day evidence run was not performed: **not re-probed**.
