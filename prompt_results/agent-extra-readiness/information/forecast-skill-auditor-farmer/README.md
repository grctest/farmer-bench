# Forecast-skill-auditor farmer — audit index

Re-run of `prompts/extra-prompts/information/08-forecast-skill-auditor-farmer.md` against current `src/` and `lat.md` (no `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` read). Lens: forecast intervals and skill scoring cover everything the docs promise, including price.

**Verdict: PARTIAL.** Point-forecast calibration scores all five `ForecastVariable` values including price, and `forecastWeatherWithConfidence` intervals are live and consumed. Three residual gaps remain: price intervals are excluded from interval coverage, `ForecastInterval` carries no variable identity, and four published confidence bands cannot be submitted. The earlier `submit_forecast` schema blocker is **now fixed**, and the prompt's "price is not in the variable union" suspicion is **false**.

**Finding count: 3** (2 MEDIUM, 1 LOW).

## Evidence legend

- **[source-verified]** — direct read of the cited file/symbol with its live-caller chain.
- **[committed-artifact]** — a committed file such as `docs/reference/scripted-year-baseline.json`; not regenerated this run.
- **[runtime-probed]** — none. `bun` is unavailable (only `node` is present) and a live model provider is not authorized; no `--seed 1` probe was executed.

## Stage documents (one per section 3 stage)

1. [01-orientation.md](01-orientation.md) — observation, forecast tools, submission schema visibility.
2. [02-weather-interval.md](02-weather-interval.md) — interval production and horizon aging.
3. [03-interval-type.md](03-interval-type.md) — `ForecastInterval` bounds and identity.
4. [04-variable-scope.md](04-variable-scope.md) — `ForecastVariable` coverage incl. price.
5. [05-submission.md](05-submission.md) — submitting/scoring a price forecast via public surface.
6. [06-calibration-report.md](06-calibration-report.md) — which variables `forecastCalibrationReport` scores.
7. [07-decision-effect.md](07-decision-effect.md) — forecast changing a work order/decision.
8. [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — fixed-seed skill evidence.
9. [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, fixes, now-fixed items.

## Design docs consulted

`README.md`; `lat.md/weather.md` (especially `Forecasts`); `lat.md/marketing-channels.md` (especially `Marketing plans`); `lat.md/providers.md`; `lat.md/tools.md`; `lat.md/tool-catalog.md`; `lat.md/tool-domains.md`; `lat.md/public-api.md`; `lat.md/validity.md`; `lat.md/design-decisions.md`; `lat.md/information-programs.md`; `lat.md/cli-and-operations.md`; `lat.md/architecture.md`; `lat.md/precision-agronomy.md`; `lat.md/community-welfare.md`.
