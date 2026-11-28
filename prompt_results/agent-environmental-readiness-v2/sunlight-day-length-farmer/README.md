# Sunlight / day-length farmer — agentic readiness (v2 re-audit)

**Verdict: Partially ready — thermal-time mechanics are live, but solar radiation and photoperiod never pace crop development and the only light-sensitive crop cannot mature in-year.**

Lens: Solar radiation and day length as the pacemakers of the season — day length, GDD, photoperiod and vernalization deciding whether light and thermal time pace crop development. Persona: an AI agent playing a fixed-seed (`"1"`) 365-day season through the public tool surface, with no live model provider. This is a **source-first re-audit against the current tree**: every section-4 symbol was opened and its callers traced. Evidence tags: `[source-verified]` = direct file/symbol read; `[runtime-probed]` = probe executed with Node 26 type-stripping (no `bun` binary); `[committed-artifact]` = checked-in reference/golden file. No source, tests, config, `lat.md/`, prompts, or golden/reference artifacts were modified.

## Stage index

- [stage-1-orientation.md](stage-1-orientation.md) — Exposed/reachable; light-and-thermal decision inputs missing from observation.
- [stage-2-planting-for-thermal-time.md](stage-2-planting-for-thermal-time.md) — Real settlement, but no forward sowing-date lever and the sensitive crop cannot finish in-year.
- [stage-3-gdd-accumulation.md](stage-3-gdd-accumulation.md) — Base/upper-cutoff GDD is live; solar still absent from development.
- [stage-4-vernalization.md](stage-4-vernalization.md) — Persisted chill + published boolean, but a continuous multiplier with no stage gate.
- [stage-5-photoperiod.md](stage-5-photoperiod.md) — One-way short-day brake; no acceleration and unanchored latitude.
- [stage-6-development-pacing.md](stage-6-development-pacing.md) — Stage→quality→harvest consequences are real; observed GDD is the wrong accumulator.
- [stage-7-profit.md](stage-7-profit.md) — All seeds unprofitable; the lens counterfactual is a synthetic yield injection.

## Key design docs

`lat.md/crops.md#Crop development`, `lat.md/weather.md#Daily weather`, `lat.md/season-workflows.md`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md#Observation and memory`, root `README.md`.

## Key symbols

`agronomy.ts#dayLengthHours`, `#quarterlyCropGdd`, `#createAgronomySystem`, `#DAYLIGHT_LATITUDE_DEG`; `phenology.ts#gddForDay`, `#stageForGdd`, `#photoperiodFactor`, `#vernalizationProgress`, `#vernalizationSatisfied`, `#effectiveGddForDay`; `calibrated-weather.ts#AMES_ANCHOR`; `weather.ts#dailyWeather`; `observe.ts#FieldObservation#buildObservation`; `observe-views.ts#projectFieldBlocks`; `runner/lifecycle-drivers-environmental.ts#cropLens`.

## What works (source-verified / runtime-probed)

- [source-verified] Per-tick GDD from real tMin/tMax with base and upper cutoff (`phenology.ts#gddForDay:407-430`, `agronomy.ts#quarterlyCropGdd:687-725`).
- [source-verified] Vernalization chill is cumulative/irreversible and published as progress + a discrete `vernalizationSatisfied` boolean (`phenology.ts:605-611,934-941`; `tools/registry/observability.ts:899-925`).
- [source-verified] Solar is seeded, cloud-attenuated and Ames-anchored, observed as `solarMjToday` (`weather.ts#dailyWeather:319-364`, `observe-views.ts:1845`).
- [source-verified] Predicted flowering day is derived/published (`phenology.ts#predictedFloweringDayFor:23-50`, `observe-views.ts:2070-2072`).
- [runtime-probed] Seed-1 day length spans 8.93–15.07 h; a real, variable light signal exists.

## What is broken or missing for an AI agent (source-verified / runtime-probed / committed-artifact)

- [source-verified] Solar is consumed only by energy enterprises and observation, never by crop GDD/quality.
- [source-verified] `effectiveGddForDay` clamps `Math.min(1, photoperiodFactor(...))`, so long days can only delay, never accelerate.
- [runtime-probed] Winter wheat accumulates only 249 GDD from day 250 to 365 (`stageForGdd=vegetative`; target 1650), so no saleable lot exists in-year.
- [source-verified] `get_planting_thermal_advice` is in the fallback JSON with no handler; `get_climate` is registered but absent from that JSON.
- [committed-artifact] All three reference seeds unprofitable; the lens counterfactual is a 160/60 bu/ac injection.

## Findings

9 current (reproducing) findings: S-01, S-02, S-03, S-04, S-05, S-06, S-07, S-08, S-09. See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings, exact file/symbol fixes, and the list of previously reported items that no longer reproduce.
