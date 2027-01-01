# Stage 3 — Forecasts

Goal: submit price forecasts, score them against realized closes, and check whether accuracy changes anything beyond a descriptive score.

## Gate summary

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `submit_forecast` (order 84) and `get_forecast_calibration` (84.5) are single registry entries. `get_forecast_calibration` is read-only by name; `submit_forecast` is a mutation. `source-verified`. |
| Reachable | pass | both `domain:'observe'`, `phase:'*'`, no `prerequisite` / `available`; `submit_forecast` is blocked at night by the dispatcher's non-interactive rule because it is not read-only. `source-verified`. |
| Executed | pass (source path) | validation through `createForecastSubmission`; records appended to `infoNetwork.forecastSubmissions` and `state.forecasts`; `assertForecasts` invariants run on every committed state. `source-verified`. |
| Effective | pass (descriptive) | scores compute MAE/RMSE/bias/Brier/interval coverage from the same recorded closes the live market produced. **No downstream economic or decision consumer** (PFM-02). `source-verified`. |
| Observable / recoverable | pass | `get_forecast_calibration` reports `submissions/verified/pending`, per-variable metrics, `mixedUnits`, errors (10 by default, all with `includeErrors`), and `intervalCoverage`; `get_value_of_information` and observation carry the same; validation rejections name the field and allowed subjects. `source-verified`. |
| Settled / durable | partial | submissions persist in a bounded 400-row list and survive ticks/years; `state.forecasts` is a parallel mirror. There is no resolution write-back on `state.forecasts` (only `forecastSubmissions` are re-scored). `source-verified`. |
| Repeatable / economical | partial | submission is free, so there is no cost signal for the persona's claimed "information" edge; accuracy buys nothing (PFM-02). Retention/ID friction appears at scale (PFM-09). `source-verified`. |

## Trace

### `submit_forecast`

| Field | Detail |
|---|---|
| Schema | Generated closed schema; admitted keys include `variable`, `subjectId`, `targetYearIndex`, `targetDay|target_day`, `horizonDays|horizon_days`, `value|forecastValue`, `p10`, `p90`, `crop|cropId|crop_id`. `phase:'*'`, `domain:'observe'`. |
| Handler | `info-economy.ts#infoEconomyToolEntries` (order 84). Variable parsed by `parseForecastVariable` (tMaxC, tMinC, precipMm, rainProbability, price + aliases); bad value → `VALIDATION_ERROR` listing the five. Price requires a positive quote via `isPriceForecastSubject(priceSubject, state.market)` else `VALIDATION_ERROR` with `allowed: priceForecastSubjects(state.market)`. |
| Validation | `src/farmbench/engine/marketing-plan.ts#createForecastSubmission`: id non-empty; target year safe int ≥0; target day 1..365; `targetAbsolute >= currentAbsolute` (**same-day is accepted** — PFM-04); finite value; p10/p90 both-or-neither, ordered, value inside; price subject non-empty and value > 0, price p10 > 0; rainProbability 0..100; temperature −80..70; precip 0..500. |
| ID | `FC-${yearIndex}-${day}-${(info.forecastSubmissions?.length ?? 0) + 1}`. Since the array is capped at 400, after 400 retained entries this stops advancing and repeats (**PFM-09**). |
| Retention | `[...prev, submission].slice(-FORECAST_SUBMISSION_LIMIT)` for `info.forecastSubmissions`, and the same slice for the parallel `state.forecasts` mirror. **`FORECAST_SUBMISSION_LIMIT = 400`** equals the `assertForecasts` bound in `invariants-sensing-marketing-water.ts`; **PFM-01 is resolved**. |
| Effect | `assertForecasts` checks: bounded length, unique id, topic in `price|yield|weather|cash`, valid subject/date, horizon 1..3650, finite value, consistent resolved-field quartet. |
| Observation | `v6.forecast` (`subjects`, `count`, `resolvedCount`, `spreadPct`, `enablingTool`) is emitted by `buildObservation`; `marketReport` mirrors `forecastSubjects/forecastCount/forecastSpreadPct` when the rhythm seam is enabled (`settlementInput:false`). **PFM-07 resolved.** `dispatcher-transcript.ts` also lists forecast records. |
| Ledger / NAV | no cash movement; forecast accuracy does not enter `scoreFarmRun`/`computeNav` (PFM-02). |
| Evidence | `source-verified` (`marketing-plan.ts`, `info-economy.ts`, `observe.ts`, `invariants-sensing-marketing-water.ts`). |

### `get_forecast_calibration`

| Field | Detail |
|---|---|
| Schema | Generated read schema; key `includeErrors`; `phase:'*'`. |
| Handler | `info-economy.ts` (order 84.5) → `forecastCalibrationReport(info.forecastSubmissions, clock, seed, cachedPriceResolver(state.market?.closeHistory))`. |
| Scoring | For each submission whose target day is at or before the clock: price → `cachedPriceResolver` looks up the recorded `closeHistory` row for `(yearIndex, day)` (the exact row written by `recordMarketClose` from the live evening close; no replay fallback on the tool path), weather → `weatherForRunDay`. Emits `forecast`, `actual`, `absoluteError`, `squaredError`, `brierScore`; aggregates MAE, RMSE, bias per variable and overall, plus `mixedUnits = variables.length > 1`. Pending submissions are counted, never guessed. |
| Interval coverage | `forecastIntervalCoverageAllVariables` scores p10/p90 intervals for weather and price; legacy weather-only figure retained. |
| Persistence | shares `state.market.closeHistory` (`MARKET_CLOSE_HISTORY_LIMIT=3650`) with live markets. |
| Consumers | `get_forecast_calibration`, `get_value_of_information`, `buildObservation` (`v6.forecast`, `marketReport`), dispatcher transcript. **No settlement, contract, advice-pricing, marketing-plan grade, or NAV path reads it** — see PFM-02. |
| Evidence | `source-verified`. |

## Gaps / notes

- **PFM-02 (High, open):** accuracy is descriptive only. A high-accuracy forecaster earns no cash, no price improvement, no contract terms, no plan grade and no NAV credit. The persona's stated edge cannot be monetised through the public surface.
- **PFM-04 (Low, open):** a forecast for *today* is accepted and then scored at that day's close, so an agent can submit the current quote in the morning and earn near-zero error. Fix: require `targetAbsolute > currentAbsolute` (or treat same-day as unverified).
- **PFM-09 (Medium, new):** the ID is `FC-y-d-<retained length + 1>`; once 400 rows are retained the counter freezes, so a second same-day submission reuses the previous ID and trips `assertForecasts`' unique-id check, returning `VALIDATION_ERROR / INVARIANT_VIOLATION`. Effective consequence: after 400 lifetime submissions the persona can lodge at most one forecast per day.
- **PFM-10 (Low, new):** the description asks for `subject_id`, but the closed schema admits `subjectId` only (`subject_id` is neither in `TOOL_ARG_KEYS_BY_NAME` nor `ALL_TOOL_ARG_KEYS`), so a text-following agent's `subject_id` is rejected as an unknown property.
- Forecast scoring uses the recorded close (correct same-authority behaviour); it does **not** replay a separate price path, so there is no replay/authority divergence on the live path.

## Evidence matrix summary

| Sub-check | Result | Class |
|---|---|---|
| Subject/date/value validation | yes (`createForecastSubmission`) | source-verified |
| Price subject must have a market quote | yes (`isPriceForecastSubject`) | source-verified |
| Bounded retention matches invariant | yes, 400 = 400 (PFM-01 resolved) | source-verified |
| Deterministic close replay from same market path | yes (`cachedPriceResolver(closeHistory)`) | source-verified |
| MAE/RMSE/bias/Brier/interval coverage | yes | source-verified |
| Accuracy changes a decision/settlement | **no** (PFM-02) | source-verified |
| Same-day target blocked | **no** (PFM-04) | source-verified |
| Unique ID after cap | **no** (PFM-09) | source-verified |
| Runtime behaviour | not re-probed | — |

## Post-remediation status (2026-12-31)

- PFM-02: implemented via `forecastSkillBps` consumed by `sell_spot` inside the published advice cap; accurate forecasts raise `netRevenueCents` while inaccurate/no-forecast sales match the engine quote.
- PFM-04: same-day targets now return `VALIDATION_ERROR`; the next-day target remains valid.
- PFM-09: forecast IDs use the state-scoped monotonic sequence and remain unique after 400 retained rows.
- PFM-10: the description now names the schema-admitted `subjectId`.
- PFM-01 remains resolved (400-row retention equals the invariant bound).

Regression coverage: `tests/unit/price-forecast-marketer-farmer-v6.test.ts`.

