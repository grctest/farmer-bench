# 44 §3.3 Forecasts — submit_forecast (price), get_forecast_calibration

Stage verdict: **Partially functional — scoring seam defective** (source-verified; runtime not re-probed).

## Evidence matrix

| Tool/schema | Registration / availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence class | Gate verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| `submit_forecast` variable, subjectId/subject, cropId/crop, value/forecastValue, targetDay/target_day/day/horizonDays, targetYearIndex, p10/p90 | order 84, observe `*` (`info-economy.ts:1067-1072`); no declared schema — generated fallback; handler reads the keys listed (verified :1073-1160) | price variable requires subject with a profile in `DEFAULT_PRICE_PROFILES` else `VALIDATION_ERROR` + `allowed: priceForecastSubjects()` (:1096-1107); past target rejected in engine; value ranges per variable (price >0 cents; rainProb 0-100; temp −80..70; precip 0..500 — marketing-plan.ts:332-359); interval p10≤p90 finite-checked (:1147-1160) | appends submission, slices to `FORECAST_SUBMISSION_LIMIT=500` (:1186-1189); mirrors into `state.forecasts` (observation seam) | none needed — scoring is read-time deterministic replay | `infoNetwork.forecastSubmissions[]` + `state.forecasts[]`, id `FC-<year>-<day>-<len+1>` (:1164) | returns submission + pending count + calibration snapshot (weather interval coverage scoped `'weather'` :1212-1221) | **none — forecasts never move cash, prices, or NAV** (description: "never change farm physics" :1072) | `info-economy.ts#submit_forecast:1073`; `marketing-plan.ts#createForecastSubmission:303` | source-verified | Exposed/Reachable: Pass; Effective (score integrity): **Fail** (below) |
| `get_forecast_calibration` includeErrors? | order 84.5 observe `*` (:1229-1234) | `forecastCalibrationReport(submissions, clock, seed)`: verified = target day passed; weather vs `dailyWeather(seed, targetDay)`; price vs `cachedPriceResolver` (:402-503) | none | n/a | reads submissions | MAE/RMSE/bias/Brier aggregates + first-10 errors by default (:1260); interval coverage **weather-only** in this tool (`intervalCoverageScope:'weather'`, :1254-1259) — price intervals scored only via get_value_of_information's all-variables variant | none | `marketing-plan.ts#forecastCalibrationReport:402`, `#cachedPriceResolver:107`, `#marketClosesForDay:56` | source-verified | Observable: Partial |

## The replay divergence (F44-1, High)

`marketClosesForDay(seed, yearIndex, day)` (marketing-plan.ts:56-79) rebuilds a market as `let market = createMarketState()` — **no arguments** — then steps evenings. Live markets differ in three source-verified ways:

1. **Catalog bases ignored:** live opening is `createMarketState(marketBasePrices, marketBasePriceProvenance)` from catalog (`scenario.ts:779`); replay uses `DEFAULT_PRICE_PROFILES` bases only (`markets.ts#createMarketState:383-389`).
2. **Report steps ignored:** live report-day steps mutate `state.market.pricesCents` at Night (`market-rhythm.ts:103-109`); replay runs only `stepMarketPrices` evenings, so a forecast targeting a report day is scored against the pre-report close.
3. **Live state ignored:** replay never reads `state.market` at all, so any other live mutation (event spikes applied to unshocked close, lat events-markets:15) is absent from scoring.

Consequence: calibration MAE/bias for price forecasts measures error against a *different* (default-profile, report-free) market. Source-derived, not runtime-probed.

## Other stage notes

- **Forecast ID reuse at cap (Low, F44-7):** id suffix is submissions-length+1 (:1164); once the 500-slice is saturated, same-day submissions after the cap reuse `…-501` — duplicate IDs in retained history. Retention silently drops oldest (no truncation flag in response beyond `pending` count).
- **Cross-year targets:** allowed (absolute ordinal compare, marketing-plan.ts:324-328) and replay-bounded to 3,650 days (`PRICE_HISTORY_MAX_DAYS:42`; beyond → `realized=null` → forecast stays "pending" forever, unverifiable rather than error). Acceptable but silent.
- **Weather targets** use `dailyWeather(seed, targetDay)` without yearIndex (:427) — day-of-year truth; consistent with weather seam, noted not ranked.
- Accuracy feeds **nothing** else: no price, sale, credit, or NAV consumer of `forecastCalibrationReport` was found by grep outside readout tools (get_value_of_information, submit/get calibration). The only forecast-adjacent cash seam is the separate advice signal (§2, §6).
