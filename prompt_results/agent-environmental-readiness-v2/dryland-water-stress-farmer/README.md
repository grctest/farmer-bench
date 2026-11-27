# Dryland water-stress farmer — agentic readiness (original v2 audit)

**Verdict: Partially ready.** Core gap: the stage-weighted Ky ET-deficit overlay is now live for rainfed stands with water-stress alerts, but ET demand is generic rather than stage/crop-specific, moisture-aware stand sizing is absent, and no fixed-seed dryland scenario proves that drought timing changes NAV.

Lens: dry spells creating stage-weighted ET deficits that cut rainfed yield with no irrigation rescue. Fixed seed `1` (analysis only; no live model provider). Runtime dispatcher probes were blocked by injected `EIO reading src/**` faults; findings are source-verified plus the committed reference artifact.

## Stage index

- [stage-1-orientation.md](stage-1-orientation.md) — Exposed/reachable; soil/rain/ET visible, deficit/stage risk partly visible.
- [stage-2-water-balance.md](stage-2-water-balance.md) — Functional daily infiltration/ET/drainage; precipitation now gamma-calibrated.
- [stage-3-deficit-formation.md](stage-3-deficit-formation.md) — Functional ET deficit for rainfed fields; demand is generic `et0/4`.
- [stage-4-stage-weighted-sensitivity.md](stage-4-stage-weighted-sensitivity.md) — Ky table is live and stage-keyed; ETm lacks a stage crop coefficient.
- [stage-5-rainfed-only-isolation.md](stage-5-rainfed-only-isolation.md) — No rescue; the effect stands on its own.
- [stage-6-harvest-settlement.md](stage-6-harvest-settlement.md) — Water factor reaches bushels, lots, cash and NAV.
- [stage-7-profit.md](stage-7-profit.md) — Seed 1 unprofitable; no dryland driver or stage-timing counterfactual.

## Key design docs

`lat.md/crops.md#Yield and harvest`, `lat.md/weather.md#Daily weather`, `lat.md/land-water.md`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md#Observation and memory`, `lat.md/scoring.md#NAV and outcomes`.

## Key symbols

`yield.ts#WATER_STRESS_KY`, `#etDeficitYieldFactor`, `#waterStressStageFor`, `#kyForCropStage`, `soil.ts#waterStress`, `#updateSoilWithFlux`, `agronomy.ts#etWaterQualityFactor`, `#createAgronomySystem`, `observe.ts#buildObservation`, `observe-alerts.ts#environmentalReadinessAlerts`, `input-schema-fallbacks.*`.

## What works

Daily water balance with infiltration, runoff, drainage and ET is real and stepped every phase (`soil.ts#updateSoilWithFlux:466-549`, `agronomy-field-weather.ts:203-209`); precipitation amounts now use `gammaPrecipMm` (`weather.ts:348-352`). The `irrigated` gate on the Ky overlay is **removed** (`agronomy.ts#etWaterQualityFactor:107-133`; called at `:1138-1149`), so a rainfed field computes and applies `WATER_STRESS_KY` (`yield.ts:167-254`) with stage mapping (`:201-228`). Telemetry exposes `waterStressKyStage`/`etDeficitFactor` (`agronomy.ts:1150-1182`, `observe-views.ts:1298-1303`) and a water-stress alert names `get_soil_report` (`observe-alerts.ts:868-879`). Settlement flows through `dailyQualityProduct` → `biologicalYield` → harvested bushels → lots → cash/NAV. `get_field_status` is registered (`registry/observability.ts:181-190`).

## What is broken

ET actual and potential are both derived from the same `et0/4` (`agronomy-field-weather.ts:204-205`, `agronomy.ts:1142-1143`), so atmospheric demand is not crop-coefficient/stage-specific; no ET-mm or `waterStress` fields reach `FieldObservation`; no moisture-aware stand sizing (population is still a seed-rate ratio); no dryland scenario, band or flowering-vs-vegetative counterfactual; seed 1 is unprofitable; a dead `waterStressFactor` alias remains.

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list and fix order.
