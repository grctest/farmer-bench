# Forecast-skill-auditor farmer — readiness audit index

Scope: one narrow systems lens — **are forecast intervals and skill scoring live, observable and correct through the public tool surface, including the price forecasts promised by `lat.md/marketing-channels.md#Marketing plans`?** The audit runs fixed `--seed 1` dispatcher/CLI probes across a 365-day season, follows each documented forecast helper to its live callers, and treats a published-but-uncalled helper, an advisory-only record, or an unscored variable as a finding. It does not audit broad profitability, climate regimes, work windows, forward contracting, home life, or succession.

## Probe setup

All results below were observed, not hand-authored. Because a concurrent edit left `src/farmbench/engine/soil-grading.ts` with an unbalanced brace in the live worktree (confirmed against `git show HEAD:…`), probes were run from a byte-for-byte scratch mirror at `/tmp/opencode/forecast-probe/` whose only change was removing that one stray `}`; no workspace `src/`, `tests/`, or `lat.md/` file was modified. Every probe used `export PATH="/workspace/.tools:$PATH"` and `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-information-08`.

| Probe | Command | Observed |
|---|---|---|
| Baseline smoke | `bun run farmbench smoke --seed 1` (mirror) | `phasesAdvanced: 4`, terminal clock day 2 morning, `stateHash e4f7b0d0…` |
| No-op CLI year | `bun run farmbench run --seed 1` (mirror) | `steps: 1460`, `finalHash 06f7c1c8…`, `navCents 24825513` |
| Orientation / schema probe | `bun forecast-probe.ts` | `get_observation` ok; 32 observation keys, **no** forecast/calibration/marketing text; 10 forecast/marketing tools in registry; `submit_forecast` schema exposes `variable,value,targetDay,targetYearIndex` |
| Interval probe | same, `forecastWeatherWithConfidence('1',200,h)` | half-width of `tMaxC` interval 0.3 (h0) → 1.1 (h1) → 2.6 (h3) → 5.7 (h7); actual 25.3 inside all four; `ForecastInterval` keys only `p10,p50,p90` |
| Tool-read probe | same, `get_weather_forecast {days:3}` | ok; 3 forecasts, 7 confidence variables including `relativeHumidityPct` |
| Variable-scope probe | same, `submit_forecast` with `price`, `priceCents`, `cornPriceCentsPerBu`, `tMaxC` | all three price spellings `VALIDATION_ERROR`; `tMaxC` `OK` |
| Submission / seed probe | same, `submit_forecast {variable:'tMaxC',targetDay:1,value:60}` then `get_forecast_calibration`, `get_value_of_information`, direct `forecastCalibrationReport` contrast | submit reports actual **10.2**, absErr 49.8; calibration tools report actual **9.6**, absErr 50.4; direct helper at seed `'1'` = 9.6 vs seed `'farmbench'` = 10.2 |
| Marketing-plan schema probe | `bun forecast-sensor-probe.ts` | declared schema `additionalProperties:false`, no `crops`/`targets`; Ajv rejects `{strategy,crops}` but `validateToolArgs` and dispatcher accept it; `set_marketing_plan` shares the same handler function as `record_marketing_plan` |
| Sensor-tightening probe | same, `buy_sensor farm_weather_station` → `advance_one_day` ×29 → `get_weather_forecast {days:7}` | day 31 `tMin` point −3.7, **p10 = 0, p90 = −3.15** (inverted); 2 of 7 rows clamped; raw helper at day 30 gives p10 −2.9, p90 −0.7 |
| Settlement probe | same, `advance_one_day` ×365 after two submissions | 365/365 ok, final clock `yearIndex 1, day 1, ticks 1460`, NAV 24,825,513 cents (`navDelta −1,760,307`), submissions 2 / verified 2 / pending 0, `state.forecasts` 2 and `infoNetwork.forecastSubmissions` 2 |

## Stage documents

1. [Orientation](01-orientation.md) — what the observation and registry expose about forecast intervals, tools, and the submission schema.
2. [Weather interval](02-weather-interval.md) — `forecastWeatherWithConfidence`, horizon-dependent width, and the live `get_weather_forecast` caller.
3. [Interval type](03-interval-type.md) — `ForecastInterval` bounds vs variable identity.
4. [Variable scope](04-variable-scope.md) — `ForecastVariable` and why a price forecast cannot be submitted.
5. [Submission](05-submission.md) — `submit_forecast` through the dispatcher and the seed used for scoring.
6. [Calibration report](06-calibration-report.md) — `forecastCalibrationReport` callers, metrics, and what is not scored.
7. [Decision effect](07-decision-effect.md) — whether a forecast reaches a work order, marketing decision, or settlement.
8. [Evidence and settlement](08-evidence-and-settlement.md) — the fixed-seed 365-day year and the observable skill record.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — price forecasts promised by `marketing-channels.md#Marketing plans` cannot be submitted or scored: `ForecastVariable` is weather-only and `forecastCalibrationReport` has no price actual.
2. **High** — `submit_forecast` scores against a hardcoded seed `'farmbench'`, so its immediate calibration report disagrees with `get_forecast_calibration` under `--seed 1` (actual 10.2 vs 9.6).
3. **High** — after a weather station is installed, `get_weather_forecast` clamps sub-zero `tMinC` p10 to 0 and leaves p90 negative, producing inverted confidence intervals.

## Documentation grounding

Design intent read in full: every non-test `lat.md/*.md` file plus root `README.md` (no `plans/`, `deferred/`, `lat.md/tests/**`, or `lat.md/.cache/**`). Primary anchors: `lat.md/weather.md#Forecasts`, `lat.md/marketing-channels.md#Marketing plans`, `lat.md/information-programs.md#Sensors and subscriptions`, `lat.md/tool-catalog.md#Observation and memory`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tools.md#Observations`, `lat.md/runner-scripts.md#Lifecycle drivers`, `lat.md/state-seams.md#Field and records`, `lat.md/scoring.md#Rankability and validity gates`, `lat.md/validity.md#Calibration and performance`.
