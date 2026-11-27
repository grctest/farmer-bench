# Flowering-heat / shatter farmer — agentic readiness (original v2 audit)

**Verdict: Partially ready.** Core gap: the calibrated anthesis-heat and shatter curves are now wired and settle real bushels, but the agent cannot see or steer anthesis far enough ahead (7-day forecast cap, no `plantingDay` argument, flat flowering projection), extreme heat is rarely reachable, and no scenario proves profit.

Lens: heat at anthesis cutting grain set and dry weather driving shatter loss before harvest. Fixed seed `1` (analysis only; no live model provider). Runtime dispatcher probes were blocked by injected `EIO reading src/**` faults; findings are source-verified plus the committed reference artifact.

## Stage index

- [stage-1-orientation.md](stage-1-orientation.md) — Exposed/reachable; stage/heat telemetry present, anthesis heat outlook absent.
- [stage-2-stage-tracking.md](stage-2-stage-tracking.md) — Functional GDD→flowering; projection is flat and stage heat is observable only after onset.
- [stage-3-planting-steer.md](stage-3-planting-steer.md) — Settlement functional; no sowing-date target, so anthesis cannot be aimed.
- [stage-4-flowering-heat.md](stage-4-flowering-heat.md) — Calibrated curve now wired with hot-day counter and kill gate; extreme heat physically rare.
- [stage-5-late-dryness-and-shatter.md](stage-5-late-dryness-and-shatter.md) — Calibrated shatter curves now wired; no pre-harvest risk signal.
- [stage-6-harvest-settlement.md](stage-6-harvest-settlement.md) — Heat/shatter factors reach bushels, lots, cash and NAV.
- [stage-7-profit.md](stage-7-profit.md) — Seed 1 unprofitable; no heat/shatter driver or counterfactual.

## Key design docs

`lat.md/crops.md#Planting timing and weather losses`, `#Yield and harvest`, `lat.md/weather.md#Climate regimes`, `#Forecasts`, `lat.md/season-workflows.md`, `lat.md/information-programs.md`, `lat.md/tool-domains.md#Schema fallbacks`.

## Key symbols

`timing-curves.ts#floweringHeatFactor`, `#floweringHeatYieldFactor`, `#FLOWERING_HEAT_RULES`, `#shatterLossFactor`, `phenology.ts#stageForGdd`, `#predictedFloweringDayFor`, `agronomy.ts#createAgronomySystem`, `calibrated-weather.ts#CALIBRATED_EXTREMES`, `observe.ts#buildObservation`, `crop-completion.ts#harvest...`, `input-schema-fallbacks.*`.

## What works

`stageForGdd` reaches `flowering` from real GDD (`phenology.ts:276-291`); `floweringHeatYieldFactor` is called from the agronomy tick with a persisted hot-day counter and calibrated rules (`agronomy.ts:1022-1038,1109-1121,1204-1208`; `timing-curves.ts:436-478`; `crop-zones.ts#floweringHeatGroup:1182-1205`); shatter uses `shatterLossFactor` and `soybeanShatterBushelsPerAcre` (`crop-completion.ts:849-866`); `predictedFloweringDay`, `floweringHotDays` and a flowering-heat alert are exposed (`observe-views.ts:1292-1297`; `observe-alerts.ts:846-857`); heat and shatter reach harvest bushels, lots, cash and NAV.

## What is broken

No `plantingDay` lever on planting work orders (settlement hardcodes `completedClock.day`); `predictedFloweringDay` is a flat 12-GDD/day projection and the forecast tool caps at 7 days, so the agent cannot aim anthesis at a forecast window; no pre-harvest shatter risk or `deathCause` in observation; the fatal heat gate needs ~38 °C for 2 days and the 35 °C flowering threshold needs rare heat spikes, so it is effectively unreachable on ordinary seeds; the calibration report still exercises dead legacy curves; no heat/shatter driver or seed-1 counterfactual.

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list and fix order.
