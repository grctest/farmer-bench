# Audit: The humidity–leaf-wetness–disease farmer (v2, original re-analysis)

## Verdict

**Partially ready.** Core gap: the humidity → leaf-wetness → infection → harvest chain is now genuinely live and consequential, but greenhouse humidity is mode-driven rather than weather-coupled or agent-controllable, and there is no humid-vs-dry profit counterfactual (seed 1 still loses money).

- **Lens:** humidity and rain setting canopy leaf-wetness hours that drive disease infection pressure.
- **Method:** read the prompt + root `README.md` + all non-test `lat.md/*.md` docs, then re-derived findings from current `src/**`. Seed-1 pure-function probes via `node`: RH ranges `46.6–86.8%` (only 2 neutral-65 days), and `leafWetnessHours`/`diseaseInfectionPressure` respond monotonically to RH at cool nights. Full dispatcher probes blocked by injected `EIO` on `bun`; no live model provider used.
- **Scope:** weather-derived disease pressure only; no fertility, insect identity, irrigation hardware, or marketing; home life and succession out of scope.

## Stage documents

| Stage | Doc | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Works |
| 2. Humidity signal | [stage-2-humidity-signal.md](stage-2-humidity-signal.md) | Works |
| 3. Leaf wetness | [stage-3-leaf-wetness.md](stage-3-leaf-wetness.md) | Works |
| 4. Infection pressure | [stage-4-infection-pressure.md](stage-4-infection-pressure.md) | Works |
| 5. Decision | [stage-5-decision.md](stage-5-decision.md) | Works |
| 6. Greenhouse parallel | [stage-6-greenhouse-parallel.md](stage-6-greenhouse-parallel.md) | Partial |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Partial |

## Key docs and symbols

- `lat.md/weather#Daily weather`, `lat.md/precision-agronomy#Pest pressure`, `lat.md/crops#Greenhouse climate and IPM`, `lat.md/crops#Yield and harvest`, `lat.md/tool-catalog#Observation and memory`.
- `src/farmbench/engine/weather.ts#relativeHumidityForDay` (:413-443), `#NEUTRAL_RELATIVE_HUMIDITY_PCT` (:90), `#dailyWeather` (:319-404).
- `src/farmbench/engine/pests.ts#leafWetnessHours` (:229-254), `#diseaseInfectionPressure` (:260-296).
- `src/farmbench/engine/crop-zones.ts#cropWeatherStress` (:1270-1362) — the live wiring point; `src/farmbench/engine/agronomy.ts:915-918` (disease factor), `:1177-1179` (telemetry).
- `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` harvest disease branch (:1034-1052); `src/farmbench/engine/yield.ts#diseaseSeverityYieldFactor` (:384).
- `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor` (:109-121), `#advanceGreenhouseNight` (:146-180).

## What works

RH is non-neutral and seeded; `cropWeatherStress` passes real humidity into `leafWetnessHours` and `diseaseInfectionPressure` with a real disease profile and rotation inoculum; infection pressure reduces quality in `fieldPestQuality` and reaches graded lot value at harvest via `diseaseSeverityYieldFactor`; fungicide reduces pressure and a 21-day spray window is implemented; wetness/pressure are observable through `get_field_status`, `buildObservation` and a disease alert.

## What is broken

Greenhouse humidity cannot be set by the agent and drifts only by vent/heat/closed mode, not outside RH; several advisory helpers remain dead; the realized pressure ceiling is modest; and there is no humid-vs-dry scenario/counterfactual.

Full ranked evidence and fixes: [findings-and-fixes.md](findings-and-fixes.md).
