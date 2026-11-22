# Stage 1 — Soil class orientation

Before locking a crop plan, the agent needs to see each field's soil class and its implied yield ceiling, plus the companion grading state (compaction, stone load, lime status). The read surface is **partial**: soil class and its multiplier are genuinely exposed by a dedicated tool, but they are absent from the default per-round `Observation`, and stone load and compaction are not in any soil read. The agent can learn the ceiling only if it knows to call `get_soil_report`.

## What works

- `get_soil_report` (`src/farmbench/tools/registry/observe.ts:756-995`, name at `:758`, `phase: '*'`) returns, per field: `soilClass` (`:941`), `soilClassYieldMultiplier` computed live from `soilClassYieldMultiplier(field.soilClass)` (`:942-944`), `soilClassCeilingProvenance` from `soilClassYieldTableProvenance()` (`:945`), soil-test history/results (`:799-928,989`), and a low-confidence texture `coarseEstimate` when untested (`:932-934`). [[lat.md/precision-agronomy#Soil testing]] [[lat.md/enterprise-economics#Varieties and soil grading]]
- `get_soil_status` is a registered alias of the same handler (`src/farmbench/tools/registry/observability.ts:1219-1232`), so either name reaches the same data.
- `get_field_status` publishes the raw `soilClass` string per field (`src/farmbench/tools/registry/observability.ts:158-172`, tool name at `:94`). The opening field's class is real and varied across the catalog: starting lease `home_place_40` is class **B**, while buyable/leasable parcels are A+, A, B+, C (`src/farmbench/catalog/data/parcels.json`; `land-auctions.ts:239,322,420`, `leases.ts:151,262`). [[lat.md/state-model#Opening scenarios]]
- Fallback schemas let a native tool caller supply `fieldId`/`field_id` to `get_soil_report` and `get_field_status` (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.get_soil_report` / `tools.get_field_status`; loader at `input-schema-fallbacks.ts:11-13,240-247`). [[lat.md/tool-domains#Schema fallbacks]]
- `compaction` *is* surfaced in the compact field view: `FieldObservation.compaction` (`src/farmbench/engine/observe.ts:185`) is populated from `field.compaction` by `buildObservation` (`:691-693`). Trafficable, soil water, and soil temperature are also present (`:176-178`). [[lat.md/tool-catalog#Observation and memory]]
- Lime status is included in `get_soil_report` through `limeStaleStatus(...)` (`observe.ts:946-981`), so a call can return `{status, stale, ceilingDragRetained, seasonsSinceApplication, reason}` (see stage 5).

## What is broken or missing for an AI agent

- **Soil class and ceiling are absent from the default `Observation`.** `FieldObservation` (`observe.ts:173-190`) has no `soilClass`, `soilCeiling`, `stoneLoad`, or `lime`, and `buildObservation` (`:672-700`) projects none of them. The per-round prompt therefore cannot carry the one fact that actually drives settled yield; the agent must independently call `get_soil_report` and carry the class in memory. [[lat.md/tools#Observations]]
- **Stone load is unobservable.** No tool and no observation field returns `field.stoneLoad`. The only hint is a non-blocking warning string `stone_load:<n>:pick_before_lifting` emitted by `createPlantingWorkOrder` for potato/sugar_beet on stony fields (`src/farmbench/tools/registry-work-order-planting.ts:652-655`), which in a real run never fires because `stoneLoad` is never initialized (stage 4, F-01).
- **Compaction and ceiling are split across surfaces.** `get_field_status` shows raw class but not multiplier; `get_soil_report` shows multiplier but not compaction; compaction appears only in `Observation`. There is no single "soil grading briefing" that an agent can batch once before planning, so orientation requires stitching three views.
- **The ceiling is labelled provisional, not decision-grade.** `soilClassCeilingProvenance()` reports `evidenceStatus:'provisional'`, `review:'external-review-pending'` (`soil-grading.ts:65-75`), and `grading.json` itself is `source:'estimate', confidence:'low'`. An agent cannot tell from the tool output how much to trust the 0.85 B-class cap; the tool returns the number without a calibrated confidence band.
- **No enabling alert at plan time.** `buildObservation`'s alert assembly (`observe.ts:885-937`) has no soil-grading source, so a poor class, high stone load, or stale lime never raises an `AlertObservation` with an `enablingTool` before the crop plan is locked.

## How to fix

- Add `soilClass`, `soilClassYieldMultiplier`, `stoneLoad`, `limeStatus`, and `compaction` to `FieldObservation` (`observe.ts:173-190`) and populate them in `buildObservation` (`:672-700`) from `field.soilClass`, `soilClassYieldMultiplier`, `field.stoneLoad`, `field.lime`, and `field.compaction`.
- Add a `soilGradingAlerts()` source to `buildObservation` (`observe.ts:885-937`) that, for each field with a sub-1.0 ceiling or `stoneLoad > 0`, emits an alert naming the concrete lever (e.g. `enablingTool:'start_work_order'` with `operation:'stone_pick'`, or `enablingTool:'buy_land'` for a better class).
- Return a single consolidated grading block from `get_soil_report` that includes `compaction` and `stoneLoad` alongside the multiplier, and publish a numeric confidence band or explicit `calibrationStatus` next to `soilClassYieldMultiplier` so the agent can discount provisional values.

## Evidence

Source-verified: `tools/registry/observe.ts:756-995`; `tools/registry/observability.ts:94,158-172,1219-1232`; `engine/observe.ts:173-190,667-700,885-937`; `engine/soil-grading.ts:61-84,164-208`; `input-schema-fallbacks.json` tool entries; `catalog/data/parcels.json`; `engine/scenario.ts:364-374`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
