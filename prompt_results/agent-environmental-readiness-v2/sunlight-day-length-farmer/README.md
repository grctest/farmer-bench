# Sunlight / day-length farmer — agentic readiness (original v2 audit)

**Verdict: Partially ready.** Core gap: GDD accrual, stand staging, settlement and cash are live, but solar radiation still never reaches crop development, vernalization/photoperiod are single-crop proxies with no discrete gate or observation, and the only light-sensitive crop cannot mature inside the 365-day scored year.

Lens: solar radiation and day length as pacemakers of crop development — day length, GDD, photoperiod and vernalization deciding whether light/thermal time pace the season. Fixed seed `1` (analysis only; no live model provider). Runtime dispatcher probes were attempted but blocked by injected `EIO reading src/**` faults on all available Bun binaries; findings are source-verified plus the committed reference artifact.

## Stage index

- [stage-1-orientation.md](stage-1-orientation.md) — Exposed/reachable; partial function (weather and solar visible, thermal/light inputs not).
- [stage-2-planting-for-thermal-time.md](stage-2-planting-for-thermal-time.md) — Exposed/reachable/functional settlement, but no forward sowing-date lever and the only light crop cannot finish.
- [stage-3-gdd-accumulation.md](stage-3-gdd-accumulation.md) — Functional base/upper-cutoff GDD; solar still absent from development.
- [stage-4-vernalization.md](stage-4-vernalization.md) — Wired for one crop, but a soft proxy with no gate or observation.
- [stage-5-photoperiod.md](stage-5-photoperiod.md) — Wired as a one-way winter brake only; no acceleration, no short-day crops, no exposure.
- [stage-6-development-pacing.md](stage-6-development-pacing.md) — Stage→quality→harvest consequences are real; the observed GDD number is the wrong accumulator.
- [stage-7-profit.md](stage-7-profit.md) — Seed 1 unprofitable; no light scenario/counterfactual proves day length moves NAV.

## Key design docs

`lat.md/crops.md#Crop development`, `lat.md/weather.md#Daily weather`, `lat.md/season-workflows.md`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md#Observation and memory`, `lat.md/core-primitives.md#Units`, `lat.md/architecture.md#Run lifecycle`, `lat.md/scoring.md#NAV and outcomes`.

## Key symbols

`agronomy.ts#dayLengthHours`, `#quarterlyCropGdd`, `#createAgronomySystem`, `#chillingHoursSincePlanting`, `phenology.ts#gddForDay`, `#stageForGdd`, `#effectiveGddForDay`, `#photoperiodFactor`, `#vernalizationProgress`, `#predictedFloweringDayFor`, `weather.ts#dailyWeather`, `calibrated-weather.ts#AMES_ANCHOR`, `observe.ts#buildObservation`, `observe-views.ts#buildObservationContext`, `input-schema-fallbacks.*`.

## What works

Real per-tick thermal GDD with correct base/upper cutoff (`phenology.ts#gddForDay:253-274`); four-phase wired cadence (`agronomy.ts#quarterlyCropGdd:514-544`, `createAgronomySystem:653-662`); stand state and quality mutate per tick (`phenology.ts#advanceCropStandTick:317-408`); catalog GDD target and `vernalization_included` flow into stand creation (`crop-completion.ts:636-646`); solar is now seeded, cloud-attenuated and Ames-anchored (`weather.ts:309-364`) and surfaced as `solarMjToday` (`observe-views.ts:1229`); `get_field_status` is a registered tool (`registry/observability.ts:181-190`); flowering-day projection is published (`observe-views.ts:1295-1297`); harvest bushels reach lots, cash and dual-basis NAV (`crop-completion.ts:815-868`, `scoring.ts#scoreFarmRun:718`).

## What is broken

Solar is consumed only by energy enterprises (`diversified-enterprises.ts:101-108`), not by crop GDD/quality; vernalization is `elapsedDays × current-soil-temp` (`agronomy.ts:485-507`) applied as a continuous multiplier with no `vernalized` gate; photoperiod is clamped `Math.min(1, …)` (`phenology.ts:706-733`) so long days cannot accelerate; day length uses hardcoded latitude 42 (`agronomy.ts:142,538`) rather than `AMES_ANCHOR.latitudeDeg = 42.03`; light/thermal inputs (day length, base/upper temp, GDD target/fraction, vernalization fraction, photoperiod factor) are absent from `FieldObservation` (`observe.ts:124-192`); `get_planting_thermal_advice` is advertised in `input-schema-fallbacks.json` but has no handler; observed `gddAccrued` is the bare-field accumulator (`observe-views.ts:1146`, `agronomy.ts:815`), not the stand's; winter wheat (1650 GDD, Aug–Oct window) cannot mature by day 365; no light scenario/driver or seed-1 counterfactual exists.

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list and fix order.
