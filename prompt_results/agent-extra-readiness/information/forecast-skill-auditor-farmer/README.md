# Forecast-skill-auditor farmer — audit index

Audited: `prompts/extra-prompts/information/08-forecast-skill-auditor-farmer.md`. Lens: forecast intervals and skill scoring cover everything the docs promise, including price.

**Verdict: PARTIAL / BROKEN at the public submission boundary.** The forecast engine is real: `forecastWeatherWithConfidence` publishes p10/p50/p90 bands that narrow toward the realized day, and `forecastCalibrationReport` scores weather *and* price submissions (`ForecastVariable` already includes `price`, so the suspected "weather-only" seam is disproven). But the `submit_forecast` tool's generated closed schema omits `variable`, `value`, `subjectId` and `targetDay`, so an agent cannot actually submit (and therefore cannot score) a price forecast through the native tool surface. Interval coverage is also weather-only even when a price interval is supplied.

## Evidence legend

- **[source-verified]** — direct file/symbol read with an explicit live-caller chain.
- **[runtime-probed]** — none. `bun` is not installed (`bun --version` fails); live model providers are not authorized. All findings use the permitted source/caller-chain evidence form. No `--seed 1` probe result is claimed.

## Stage documents (one per section 3 stage)

1. [01-orientation.md](01-orientation.md)
2. [02-weather-interval.md](02-weather-interval.md)
3. [03-interval-type.md](03-interval-type.md)
4. [04-variable-scope.md](04-variable-scope.md)
5. [05-submission.md](05-submission.md)
6. [06-calibration-report.md](06-calibration-report.md)
7. [07-decision-effect.md](07-decision-effect.md)
8. [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
9. [findings-and-fixes.md](findings-and-fixes.md)

## Design docs consulted

`README.md`, `lat.md/weather.md` (Forecasts), `lat.md/marketing-channels.md` (Marketing plans), plus `lat.md/architecture.md`, `lat.md/tools.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/providers.md`, `lat.md/public-api.md`, `lat.md/design-decisions.md`, `lat.md/validity.md`, `lat.md/information-programs.md`, `lat.md/precision-agronomy.md`, `lat.md/cli-and-operations.md`, `lat.md/community-welfare.md`. No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` files were read.
