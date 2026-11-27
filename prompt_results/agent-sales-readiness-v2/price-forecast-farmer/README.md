# Price-forecast farmer — agentic readiness audit (v2)

**Verdict: Partially ready.** Price forecasts are now a first-class variable, intervals are accepted by the tool handler, and calibration scores them against replayed seeded closes. **The single most important gap is that no sale path reads a submitted forecast** — `forecastSubmissions` is consumed only by calibration/value summaries — so a forecast cannot time or reprice a sale, and the interval that is accepted is never validly scored for price.

**Lens:** documented price forecasts with intervals and forecast-driven selling vs weather-only variables; one 365-day, fixed-seed, public-tool-surface season. No live model provider was invoked.

## Scope and method

- Grounded in root `README.md` and [[lat.md/marketing-channels#Marketing plans]], [[lat.md/information-programs]], [[lat.md/precision-agronomy]], [[lat.md/validity]], [[lat.md/validity-evidence]], [[lat.md/events-markets#Markets and prices]], [[lat.md/tool-catalog]], [[lat.md/tool-domains]], [[lat.md/agent-readiness]], [[lat.md/simulation]].
- Opened every section-4 symbol in current source: `createForecastSubmission`, `forecastCalibrationReport`, `ForecastVariable`, `stepMarketPrices`, the info-network/info-value registries, `buildObservation`, input-schema fallbacks; traced all callers across `src/` and `tests/`.
- One fixed-seed `--seed 1` probe was attempted; all bun binaries failed with `EIO reading ...` / `Input/output error` / missing paths. Source reads intermittently raised `FileSystem.stat/open` EIO and were retried. No probe result was fabricated; profit evidence rests on `docs/reference/scripted-year-baseline.json`.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Submission/calibration tools are registered and price-capable; submissions are not projected into `Observation`. |
| 2. Forecast variables | [stage-2-forecast-variables.md](stage-2-forecast-variables.md) | `'price'` is in `ForecastVariable` (v1 seam fixed) with a validated crop subject. |
| 3. Submission | [stage-3-submission.md](stage-3-submission.md) | `submit_forecast` accepts and persists `p10`/`p90`; the generated schema still cannot express them. |
| 4. Calibration | [stage-4-calibration.md](stage-4-calibration.md) | Price accuracy is scored against replayed closes with correct seed; price *interval* coverage is not. |
| 5. Price path link | [stage-5-price-path-link.md](stage-5-price-path-link.md) | A real seeded evening close exists and is replayed deterministically for verification. |
| 6. Forecast-driven sale | [stage-6-forecast-driven-sale.md](stage-6-forecast-driven-sale.md) | **No sale handler reads a forecast**; the forecast cannot change timing or price. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | Engine quotes win on sales/refuel/futures; schema still advertises a rejected `priceCents`. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No forecast-led driver/baseline; seed 1 unprofitable, seeds 2–3 profitable. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-09 ranked, including verified mechanics and the EIO probe limitation. |

## Cross-cutting facts

- `ForecastVariable` is `'tMaxC' | 'tMinC' | 'precipMm' | 'rainProbability' | 'price'` (`src/farmbench/engine/info-state.ts:128-134`); `isPriceForecastVariable` gates the price branch (`:169-171`). `ForecastSubmission` carries optional `subjectId`, `p10`, `p90` (`:136-148`).
- `createForecastSubmission` validates a positive price and crop subject (`src/farmbench/engine/marketing-plan.ts:299-367`) but does **not** accept interval bounds; the tool handler attaches them after the call (`src/farmbench/tools/registry/info-economy.ts:1115-1132`).
- Calibration uses `cachedPriceResolver` → `marketClosesForDay` → `stepMarketPrices` to replay closes (`src/farmbench/engine/marketing-plan.ts:51-119`); the price branch is at `:413-421`, weather branch at `:422-434`. The same `context.seed` is threaded into submit/calibration (`info-economy.ts:1144-1145,1190-1191`) — v1's seed mismatch is fixed.
- `forecastIntervalCoverage` (`src/farmbench/engine/weather.ts:1326-1365`) resolves `actual` only from `dailyWeather` (`:1347-1357`); `submit_forecast`/`get_forecast_calibration` filter price submissions out before calling it (`info-economy.ts:1151-1173,1200-1213`), while `get_value_of_information` passes all submissions (`src/farmbench/tools/registry/info-value.ts:108-119`).
- `forecastSubmissions` has no production reader outside calibration/value: `info-economy.ts:165` reports a **count**, and no sale handler in `src/farmbench/tools/registry/markets.ts` reads it. `targetPriceCentsPerUnit` is validated/stored (`marketing-plan.ts:144-159`, `info-economy.ts:186-217`) but `evaluateMarketingPlan` (`marketing-plan.ts:224`) scores only coherence/acres/shares.
- Caller prices are rejected on sales via `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:91-103`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-144`), yet `tools.sell_spot` in `src/farmbench/tools/input-schema-fallbacks.json` still lists `priceCents`. `tools.submit_forecast` has no `p10`/`p90` key.
- Reference: `docs/reference/scripted-year-baseline.json:16-44` (seed 1 −470,673¢; seeds 2/3 +883,993¢ / +1,511,275¢); no forecast-led mechanic scenario in `:47-336`. [[lat.md/validity-evidence#Baselines]]
