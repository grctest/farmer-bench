# Price-forecast farmer — agentic readiness audit (agent-sales-readiness-v2)

**Verdict: Partially ready — price variables and scoring are live; interval scoring is weather-only and no sale path reads a forecast.**

The named weather-only seam is fixed: `ForecastVariable` includes `price`, submissions are validated, and calibration replays the seeded evening close. The residual seam moved: `forecastIntervalCoverage` resolves every subject from `dailyWeather`, and `forecastSubmissions` has no sale-side reader.

**Lens:** Documented price forecasts with intervals and forecast-driven selling versus weather-only forecast variables.

**Persona:** Seed-1 agent submitting price forecasts with intervals, reading calibration and selling early or late on the forecast.

## Scope and method

- Design grounding: [[lat.md/marketing-channels.md#Marketing plans]], [[lat.md/information-programs.md]], [[lat.md/precision-agronomy.md]], [[lat.md/validity.md]], [[lat.md/validity-evidence.md]], [[README.md.]].
- All section-3 symbols were opened in current source and their live callers traced recursively across `src/`; caller-price rejection was checked at each settlement path.
- Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.
- Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.
- No source, test, config, `lat.md/`, golden or reference artifact was modified.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | WORKS for submission/calibration tools; perception is a count, not the content. |
| 2. Forecast variables | [stage-2-forecast-variables.md](stage-2-forecast-variables.md) | WORKS: named v1 seam fixed; price is a first-class variable. |
| 3. Submission | [stage-3-submission.md](stage-3-submission.md) | WORKS: handler accepts and persists an interval with validation. |
| 4. Calibration | [stage-4-calibration.md](stage-4-calibration.md) | SPLIT: point accuracy is real; interval coverage is invalid for price. |
| 5. Price path link | [stage-5-price-path-link.md](stage-5-price-path-link.md) | WORKS: a real seeded evening close exists and is replayed deterministically. |
| 6. Forecast-driven sale | [stage-6-forecast-driven-sale.md](stage-6-forecast-driven-sale.md) | CONFIRMED GAP: no sale handler reads a forecast submission. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | WORKS: settlement price is engine-derived; caller forecast value cannot become a price. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | NO FORECAST-LED CASH; published lens is a spot-price proxy. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 7 ranked findings with file/symbol fixes |
| Evidence log | [verification.md](verification.md) | probe inventory, artifact evidence and unprobed boundaries |

## Cross-cutting facts

- Committed artifact `docs/reference/scripted-year-baseline.json`: scripted seeds 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812 cents (all `profitable:false`); `README.md:3-5`.
- All eight sales lenses in that artifact are `marketLens` rows that set `market.corn price` and run `sell_spot` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:630-655,1061-1101`); none was marked `proxy:true` even though `LensCounterfactualSpec.proxy` exists (`:199-200,224-244,1453-1456`).
- Engine-derived prices win at settlement: `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:113-130`) and `fallbackArgKeysFor` rejection filter (`src/farmbench/tools/input-schema-fallbacks.ts:881-899`).
- Four-phase/365-day clock is in `src/farmbench/engine/clock.ts:20`; evening-only close in `src/farmbench/engine/markets.ts:459-534`; night settlement in `src/farmbench/engine/market-system.ts:323-331` and `src/farmbench/engine/finance-system.ts:90-151`.

## Blockers

No bun runtime for dispatcher probe. The sale-side bridge is absent, so forecast-driven settlement cannot be demonstrated end-to-end.
