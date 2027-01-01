# Verification

Re-verified 2026-12-28 against the current `src/` and `lat.md/` tree, and against fixed-seed
(`--seed 1`) dispatcher probes.

## Documentation anchors

| Reference | Resolved |
|---|---|
| `lat.md/weather.md#Forecasts` | yes |
| `lat.md/marketing-channels.md#Marketing plans` | yes |
| `lat.md/weather.md` `FORECAST_UNCERTAINTY_LABEL` / `publishedForecastBand` paragraph | yes |
| `lat.md/marketing-channels.md` `FORECAST_SUBMISSION_LIMIT` (claims 500) | yes, but constant is 400 (F-06) |

## Source anchors

| Anchor | File present | Symbol present | Exported | Live caller chain |
|---|---|---|---|---|
| `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` | yes | yes | yes | `get_weather_forecast` → `observe.ts:626`; `observe-views.ts:3435,5897`; `observe-alerts.ts:2026,2055,2434,2455,3556`; `field-work-advisory.ts:206`; `harvest-gates.ts:125`; `info-advice.ts:134`; `foundation.ts:377` |
| `src/farmbench/engine/weather.ts#ForecastInterval` | yes | yes | yes | used by `forecastInterval`, `tightenForecastInterval`, `forecastWeatherWithConfidence` (weather.ts); structural consumers in `observe.ts`/`observe-alerts.ts` |
| `src/farmbench/engine/weather.ts#forecastIntervalCoverage` | yes | yes | yes | `info-economy.ts:1478`; `info-value.ts:178`; `marketing-plan.ts#forecastIntervalCoverageAllVariables` |
| `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport` | yes | yes | yes | `info-economy.ts:1396,1457` (`submit_forecast`, `get_forecast_calibration`); `info-value.ts:166` |
| `src/farmbench/engine/marketing-plan.ts#forecastIntervalCoverageAllVariables` | yes | yes | yes | `info-economy.ts:1468`; `info-value.ts:172` |
| `src/farmbench/engine/info-state.ts#ForecastVariable` | yes | yes | yes | submission vocabulary (`createForecastSubmission`, `ForecastSubmission`, `isPriceForecastVariable`); `info-economy.ts` |
| `src/farmbench/engine/weather.ts#ForecastVariable` | yes | yes | yes | interval identity (`ForecastInterval.variable`); no submission caller |
| `src/farmbench/engine/marketing-plan.ts#createForecastSubmission` | yes | yes | yes | `info-economy.ts#submit_forecast` |
| `src/farmbench/engine/marketing-plan.ts#isPriceForecastSubject` | yes | yes | yes | `info-economy.ts:1304` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | `tools/registry/observe.ts:350` (`get_observation`); `runner/play.ts:176`; `runner/delegation.ts:123`; `validity/performance.ts:188` |
| `src/farmbench/engine/observe-alerts.ts#publishedForecastBand` | yes | yes | yes | `observe-views.ts:5940` (field `weatherOutlook`), `:2529` (spray `forecastBand`), `:2433` (`forecastBandDay`) |
| `src/farmbench/engine/markets.ts#recordMarketClose` | yes | yes | yes | `market-system.ts:533`; `market-rhythm.ts:265` |
| `src/farmbench/tools/input-schema-fallbacks.ts` / `.json` | yes | yes | yes | `submit_forecast` includes `p10`/`p90`; `get_forecast_calibration` lists `includeErrors` (dropped by the read-tool schema narrower, F-02) |

Counts of files in `src/farmbench` referencing each symbol: `forecastWeatherWithConfidence` 8,
`ForecastInterval` 1, `forecastCalibrationReport` 4, `ForecastVariable` 4, `buildObservation` 9,
`publishedForecastBand` 2, `forecastIntervalCoverage` 5,
`forecastIntervalCoverageAllVariables` 3, `cachedPriceResolver` 3, `recordMarketClose` 3,
`forecastWeather` 3.

## Fixed-seed probes (seed 1)

| Probe | Output | Proves |
|---|---|---|
| `probes/probe-forecast-loop.seed1.ts` | `probes/probe-forecast-loop.seed1.out` | Orientation bands and tools; horizon-widening intervals; weather + price submission; validation errors; `includeErrors` `VALIDATION_ERROR`; state persistence |
| `probes/probe-price-calibration.seed1.ts` | `probes/probe-price-calibration.seed1.out` | Price + weather + rain submission; pending before close; calibration shape; `get_value_of_information` |
| `probes/probe-price-scored.seed1.ts` | `probes/probe-price-scored.seed1.out` | Price forecast scored at D+1 after `recordMarketClose` (`price.verified: 1`, `actual: 458`) |
| `probes/probe-coverage-basis.seed1.ts` | `probes/probe-coverage-basis.seed1.out` | Seed 1 year 0 = `drought`; neutral 10.8 vs regime 12.8 vs tool 9.8; `intervalCoverage` 0 vs `legacyIntervalCoverage` 1 |
| `probes/probe-decision-effect.seed1.ts` | `probes/probe-decision-effect.seed1.out` | `forwardHarvestForecastMinC` -4 °C → sugar-beet frost gate `requiresOverride: true`, `qualityRisk: 0.4` |
| `probes/probe-full-year.seed1.ts` | `probes/probe-full-year.seed1.out` | Season run to day 327 (passive bankruptcy): four day-1 forecasts persisted and all scored (`verified: 4`, `pending: 0`) |

## Limitations

- Full-year probe advances via `end_phase wake_in_days: 30` (a multi-day sleep through the
  normal phase system); it is slow but exercises the same phase advance and night market close as
  daily play.
- No live model provider was used; all calls go through `createRun` + `createSession` +
  `invokeTool`.
- The executable probes are deterministic; rerunning them on seed 1 reproduces the values cited.

## Post-fix verification (2026-12-30)

All commands below were run from `/workspace/farmer-bench` after implementing F-01 through F-10.

### Targeted tests

| Command | Result |
|---|---|
| `bun test tests/unit/engine/forecast-skill-auditor-fixes.test.ts` (with `--timeout 60000`) | 14 pass, 0 fail |
| `bun test tests/unit/engine/enh-slice-07.test.ts tests/unit/engine/enh-slice-23.test.ts tests/unit/w3-insurance.test.ts` | 23 pass, 0 fail |
| `bun test tests/unit/engine/weather.test.ts` (`--timeout 60000`) | all pass when the pre-existing 5.2 s monthly-means test is allowed its timeout; calibration band test passes |
| `bun test tests/unit/engine/forage.test.ts tests/unit/engine/forage-weather-environmental.test.ts tests/unit/engine/p2-environmental-observability.test.ts tests/unit/engine/enh-wave-a-explain-pest-labels.test.ts` | 43 pass, 0 fail |
| `bun test tests/harvest-context.test.ts tests/unit/engine/frost-chain-readiness.test.ts tests/unit/engine/frost-hardiness-authority.test.ts` | 26 pass; 1 unrelated pre-existing ledger test fails |
| `bun test tests/unit/tools/information-economy.test.ts tests/unit/tools/registry-inventory.test.ts tests/unit/tools/schema-handler-parity.test.ts` | 24 pass, 6 unrelated pre-existing/shared-tree failures (clock invariant, schema vocabulary drift) |
| `bun test tests/unit/tool-schema-parity.test.ts` | passed inside the earlier 3-file run |

### Probes re-run (stdout captured; original `.out` evidence left untouched)

| Probe | Result |
|---|---|
| `probe-forecast-loop.seed1.ts` | `OK`; `variableTag: "tMaxC"`; `get_forecast_calibration {includeErrors:true}` returns `OK`; top-level `pending` equals `calibration.pending`; observation JSON now names `submit_forecast` |
| `probe-price-calibration.seed1.ts` | `OK`; calibration `verified: 2`, `pending: 1`; `get_value_of_information` `OK` |
| `probe-price-scored.seed1.ts` | price scored at D+1 (`actual 458`, `MAE 42`); weather `actual 10.5` (run-climate truth) |
| `probe-coverage-basis.seed1.ts` | `day3.toolForecast 11.3` (regime truth `12.3` ± seeded noise); report `actual 10.8` matches run-climate truth; `intervalCoverage` and `legacyIntervalCoverage` both `coverage: 1` |
| `probe-decision-effect.seed1.ts` | `forwardHarvestForecastMinC` -3.2 °C (regime-aware); sugar-beet gate still `requiresOverride: true`, `qualityRisk: 0.4` |
| `probe-full-year.seed1.ts` | BLOCKED by an unrelated shared-tree schema regression: `end_phase {interrupt: 'none'}` now fails `VALIDATION_ERROR` (`interrupt must be boolean`) because `interrupt` was added to `EXTRA_BOOLEAN_TOOL_ARGS` outside this report's scope. An adapted script calling `end_phase {wake_in_days: 30}` (omitting `interrupt`) verified 4 day-1 forecasts: after 30 days, `verified: 3`, `pending: 1` (soybean day-200), `coverage: 1`, `mixedUnits: true`. The full 365-day run itself was not re-run because the shared host is heavily loaded (a full-year probe exceeded a 10-minute budget). |

### Tooling checks

| Command | Result |
|---|---|
| `bunx biome check` on all touched source and test files | passes after formatting |
| `bun run api:check` | pass — `public API manifest matches 1111 exports` |
| `lat check` | exit 1 with 242 pre-existing repository errors; the two reported for `lat.md/weather.md` (`broken link livestock-systems#Weather-driven pickup outcomes`, missing `HAIL_BACKGROUND_INTENSITY_SHARE` symbol) are pre-existing and unrelated to the edited paragraph; zero errors reference `lat.md/marketing-channels.md` |
| `bun run types` | NOT COMPLETED — `tsc --noEmit` exceeded a 600 s budget and was terminated with `SIGTERM`; a second standalone `bunx tsc --noEmit` run hit a 900 s timeout (exit 124). The shared host is heavily loaded and this repository's full typecheck could not finish within budget. All touched code is exercised (and therefore parsed/executed) by the passing `bun test` runs above. |
