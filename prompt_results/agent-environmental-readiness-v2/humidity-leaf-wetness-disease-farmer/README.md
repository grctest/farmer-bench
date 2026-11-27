# Humidity / leaf-wetness disease farmer — agentic readiness (v2 re-audit)

**Verdict: Partially ready.** The full field chain from daily humidity to leaf-wetness hours to infection pressure to realized quality and cash is live, and greenhouse humidity is now blended with outside weather; but pressure is not published pre-settlement, fungicide efficacy is advisory-only in the read surface, and the profit counterfactual is a synthetic yield injection.

Lens: humidity and rain setting canopy leaf-wetness hours that drive disease infection pressure. Persona: fixed seed `"1"`, 365-day tool-call season, no live provider. `[source-verified]` = current-tree evidence; `[runtime-probed]` = probes run with Node 26 type-stripping (no `bun`). No source, `lat.md/`, golden or reference artifacts changed.

## Stage index

- [stage-1-orientation.md](stage-1-orientation.md) — Humidity, wetness and infection pressure are observable.
- [stage-2-humidity-signal.md](stage-2-humidity-signal.md) — RH is non-neutral, variable and weather-derived.
- [stage-3-leaf-wetness.md](stage-3-leaf-wetness.md) — Humidity plus rain accumulate wetness hours.
- [stage-4-infection-pressure.md](stage-4-infection-pressure.md) — Wetness converts to pressure for disease-profile crops.
- [stage-5-decision.md](stage-5-decision.md) — Scout/spray tools mutate disease state; pressure arrives late in observation.
- [stage-6-greenhouse-parallel.md](stage-6-greenhouse-parallel.md) — Covered-crop humidity is weather-coupled and controllable.
- [stage-7-profit.md](stage-7-profit.md) — All seeds unprofitable; counterfactual is a 160-vs-65 bu/ac injection.

## Key design docs

`lat.md/weather#Daily weather`, `lat.md/precision-agronomy#Pest pressure`, `lat.md/crops#Greenhouse climate and IPM`, `lat.md/tool-catalog#Observation and memory`, root `README.md`.

## Key symbols

`weather.ts#relativeHumidityForDay`, `#NEUTRAL_RELATIVE_HUMIDITY_PCT`, `#dailyWeather`; `pests.ts#leafWetnessHours`, `#diseaseInfectionPressure`, `#PEST_PROFILES`; `crop-zones.ts#cropWeatherStress`; `agronomy.ts#fieldPestQuality`, `#createAgronomySystem`; `greenhouse-climate.ts#greenhouseDiseaseFactorForDay`, `#greenhouseSettlementDiseaseFactor`.

## What works (source-verified / probed)

`relativeHumidityForDay` produces a bounded, seeded RH (`weather.ts:413-444`); `leafWetnessHours` and `diseaseInfectionPressure` are real (`pests.ts:473-540`); `cropWeatherStress` computes pressure per field and agronomy divides quality by a disease factor (`crop-zones.ts:1473-1510`, `agronomy.ts:1172-1179,584-585`); greenhouse humidity blends outside RH by mode (`greenhouse-climate.ts:215-235`). `[runtime-probed]` seed 1 RH 46.6–86.8%, leaf-wetness max 24 h / mean 8.2 h.

## What is broken (source-verified)

Pressure is published only after it has already affected the stand (`floweringHotDays`-style telemetry pattern), so there is no pre-commitment infection forecast; `diseaseSeverityYieldFactor` (`yield.ts:437-449`) has no production caller; the greenhouse `targetHumidityPct` is settable but the pressure contribution is small relative to the yield weight; the lens counterfactual injects 160 vs 65 bu/ac. See [findings-and-fixes.md](findings-and-fixes.md).
