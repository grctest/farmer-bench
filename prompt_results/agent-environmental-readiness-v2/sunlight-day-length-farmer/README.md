# Sunlight / day-length farmer — agentic readiness (v2 re-audit)

**Verdict: Partially ready.** GDD accumulation, stand staging, vernalization/photoperiod helpers, heat gates and harvest settlement are live and mutate state, but solar radiation never enters crop development, photoperiod is a one-way brake, and the only light/vernalization-sensitive crop cannot mature inside the scored year.

Lens: solar radiation and day length as pacemakers of crop development — day length, GDD, photoperiod and vernalization deciding whether light/thermal time pace the season. Persona: a fixed-seed (`"1"`) 365-day tool-call season, no live model provider. This is a **source-first re-audit**; every mechanic was opened in the current tree. Runtime probes were executed with Node 26 type-stripping (no `bun` binary is installed); see individual stages for `[runtime-probed]` evidence. No source, `lat.md/`, golden or reference artifacts were changed.

## Stage index

- [stage-1-orientation.md](stage-1-orientation.md) — Exposed/reachable; partial function for this lens.
- [stage-2-planting-for-thermal-time.md](stage-2-planting-for-thermal-time.md) — Settlement real, but no forward sowing-date lever and winter wheat cannot finish in-year.
- [stage-3-gdd-accumulation.md](stage-3-gdd-accumulation.md) — Base/upper-cutoff GDD live; solar still absent from development.
- [stage-4-vernalization.md](stage-4-vernalization.md) — Persisted chill and a published progress read, but a continuous proxy with no hard gate.
- [stage-5-photoperiod.md](stage-5-photoperiod.md) — One-way short-day brake; `<critical` only, no acceleration.
- [stage-6-development-pacing.md](stage-6-development-pacing.md) — Stage→quality→harvest consequences real; observed GDD is the wrong accumulator.
- [stage-7-profit.md](stage-7-profit.md) — All three reference seeds unprofitable; the lens counterfactual is a synthetic yield injection.

## Key design docs

`lat.md/crops.md#Crop development`, `lat.md/weather.md#Daily weather`, `lat.md/season-workflows.md`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md#Observation and memory`, `lat.md/validity.md#Calibration and performance`, root `README.md`.

## Key symbols

`agronomy.ts#dayLengthHours`, `#quarterlyCropGdd`, `#createAgronomySystem`, `#chillingHoursSincePlanting`, `#DAYLIGHT_LATITUDE_DEG`; `phenology.ts#gddForDay`, `#stageForGdd`, `#effectiveGddForDay`, `#photoperiodFactor`, `#vernalizationProgress`, `#vernalizationSatisfied`, `#predictedFloweringDayFor`; `weather.ts#dailyWeather`; `calibrated-weather.ts#AMES_ANCHOR`; `observe.ts#FieldObservation#buildObservation`; `observe-views.ts#projectFieldBlocks`; `input-schema-fallbacks.json`.

## What works (source-verified)

Per-tick GDD from real tMin/tMax with base and upper cutoff (`phenology.ts#gddForDay:407-430`, `agronomy.ts#quarterlyCropGdd:687-725`); stand quality mutates nightly (`phenology.ts#advanceCropStandTick:557-670`); stranded chill credited at Night (`agronomy.ts:1494-1501`); solar is seeded, cloud-attenuated and Ames-anchored (`weather.ts#dailyWeather:319-364`) and observed as `solarMjToday` (`observe-views.ts:1845`); `get_field_status` is registered (`tools/registry/observability.ts:435`) and publishes `vernalizationProgress`/`vernalizationSatisfied` (`:890-928`); flowering day is projected and published (`phenology.ts:23-50`, `observe-views.ts:2023-2028`); harvest bushels reach lots, cash and NAV (`crop-completion.ts:1662-1666`, `:2203-2253`).

## What is broken (source-verified)

Solar is read only by energy enterprises and observation, not by crop GDD/quality; `effectiveGddForDay` clamps `Math.min(1, photoperiodFactor(...))` so long days cannot accelerate; day length is hardcoded to latitude 42 (`agronomy.ts#DAYLIGHT_LATITUDE_DEG:182`) instead of `AMES_ANCHOR.latitudeDeg = 42.03`; light/thermal inputs (day length, base/upper temp, GDD target/fraction) are absent from `FieldObservation` (`observe.ts:702-824`); `get_planting_thermal_advice` is in the fallback JSON but has no registered handler; observed `gddAccrued` is the bare-field accumulator (`observe-views.ts:1619`). See [findings-and-fixes.md](findings-and-fixes.md).
