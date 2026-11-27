# Owned-sensor-noise farmer — readiness audit index

Scope: one narrow systems lens — **does buying a sensor tighten live observation noise and the advice that depends on it, and is that capital scored correctly?** The audit drives a fixed `--seed 1` season through the public dispatcher surface: it buys a soil moisture probe and an on-farm weather station, reads the tightened measurements, drives a real irrigation work order from `schedule_irrigation`, compares an A/B pair with and without the purchase, and inspects the sensor NAV bucket at settlement. It does not audit subscriptions, professional consultations, farm home life, succession, or broad profitability (all out of scope per the prompt).

## Probe setup

All observed results below were produced by actually running the repository through its public tool surface with the working Bun binary (`/workspace/.tools/bun`, v1.4.4) and a unique `FARMBENCH_DATA_DIR=/tmp/opencode/probe-information-03`. No report value was hand-authored: the numbers come from the probes listed here, whose source is in [`probes/`](probes/). No live model provider was invoked; all probes are dispatcher/script based with `--seed 1`.

Environment caveat: a parallel agent's in-progress edit briefly left `src/farmbench/engine/soil-grading.ts` with an extra brace, which blocked `scoring.ts` imports. A byte-identical mirror was prepared as a fallback, but that agent fixed the live file before the final runs; **every reported result below ran against live `/workspace/farmer-bench/src`**, with the mirror unused. `lat check` returned `Check failed` with no detail (the `lat` CLI is not on `PATH`); no `lat.md/` file was modified because this is a research-only audit.

| Probe | Command | Observed |
|---|---|---|
| Toolchain | `bun --version` | `1.4.4` |
| Smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phase advances, `finalClock day 2 / morning`, `stateHash e4f7b0d0…` |
| No-op year | `bun run farmbench run --seed 1` | 1460 steps, `finalHash dbf0ca3e…`, `navCents 21175513` (control baseline, no sensor) |
| A/B dispatcher probe | `bun agent-extra-readiness/information/owned-sensor-noise-farmer/probes/probe-owned-sensor.ts` | `buy_sensor` OK with 24,000¢ and 65,000¢ cash debits; `sensorNoiseMultiplier` 0.62 / weather 0.50; irrigation advice `advisedMm 0 → 1`, effective noise `1 → 0.82`; forecast `tMaxC` band width `2.2 → 1.1`; NAV sensor bucket `0 → 225,000`; NAV total `26,586,000 → 26,722,000` for a 89,000¢ cash outlay |
| 365-day settlement A/B | `bun …/probes/probe-settlement.ts` | both arms reach `day 365 / evening`, 1458 ticks; sensor bucket survives at `225,000` holding / `112,500` forced; profit `-857,876¢` (no buy) vs `-721,876¢` (buy), a +136,000¢ improvement from the mispriced bucket |
| Per-sensor NAV probe | `bun …/probes/probe-nav-mint.ts` | every one of the five sensors mints holding NAV: rain_gauge +27,000¢, soil probe +21,000¢, yield monitor +178,000¢, weather station +115,000¢, market terminal +38,000¢ |
| `end_day` harness check | `bun …/probes/probe-endday.ts` | `end_day` returns `NOT_IN_REFLECTION` outside the reflection phase (probe harness detail; settlement loop fell back to `end_phase`) |
| Helper signature probe | inside `probe-owned-sensor.ts` | `forecastWeatherWithConfidence.length === 3` (no sensor parameter); source string confirms bands depend only on `forecastErrorScale(horizonDays)` |
| Live-caller search | `grep -rn` over `src/farmbench/**/*.ts` | see each stage doc for the exact caller chains |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent can see: tool exposure, the catalog, and the status view's (missing) sensor lines.
2. [Purchase](02-purchase.md) — `buy_sensor` exposure, dispatch routing, cash debit, and returned fidelity claim.
3. [Ownership state](03-ownership-state.md) — the dual `InstalledSensor` / `SensorState` writes and their persistence across ticks.
4. [Noise tightening](04-noise-tightening.md) — `sensorNoiseMultiplier` live callers and the observed multiplier drops.
5. [Advice fidelity](05-advice-fidelity.md) — `sensorIrrigationAdvice` A/B: a real work-order change from a published-vs-effective multiplier mismatch.
6. [Forecast confidence](06-forecast-confidence.md) — band narrowing in `get_weather_forecast` vs the sensor-agnostic `forecastWeatherWithConfidence` helper.
7. [NAV scoring](07-nav-scoring.md) — `sensorCapitalCents`, the residual/cost inversion, and the per-sensor mint.
8. [Evidence and settlement](08-evidence-and-settlement.md) — the 365-day A/B, terminal NAV, and whether the purchase is cosmetic.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `scoring.ts#SENSOR_RESIDUAL_CENTS` values mirror a different catalog than `buy_sensor` debits, so every sensor purchase *increases* holding NAV by 21,000–178,000¢ (yield monitor: buy for $420, add $2,200 of NAV).
2. **High** — two disconnected sensor catalogs: the loaded/validated JSON catalog never reaches purchase, fidelity, or NAV; the live purchase path uses a hardcoded duplicate with different prices and kinds.
3. **High** — the published `noiseMultiplier` (0.62 for the soil probe) never reaches `sensorIrrigationAdvice`; a separate, weaker `moistureNoiseMultiplier` (0.82) does, so the agent's fidelity contract is not what the tool reports.

## Documentation grounding

Design intent read: every non-test `lat.md/*.md` file plus root `README.md` (per the prompt's section 1; `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` excluded). Primary anchors: `lat.md/information-programs.md#Sensors and subscriptions` (hardware, `sensorNoiseMultiplier`), `lat.md/land-water.md#Farm utilities` (`sensorIrrigationAdvice`, soil-probe error shrink), `lat.md/weather.md#Forecasts` (`forecastWeatherWithConfidence`, intervals/confidence), `lat.md/scoring.md#NAV and outcomes` (`scoreFarmRun`, NAV buckets, haircuts), `lat.md/catalog-domains.md#Water, sensors, and contracts` (`loadSensorCatalog`), `lat.md/tool-catalog.md#Info, compliance, and systems` (info-economy tools), `lat.md/tools.md#Observations` (`buildObservation`), `lat.md/simulation.md#Phase clock`, `lat.md/architecture.md#Run lifecycle`, `lat.md/design-decisions.md#Determinism first` and `#Evidence over claims`, `lat.md/glossary.md#State and scoring`.
