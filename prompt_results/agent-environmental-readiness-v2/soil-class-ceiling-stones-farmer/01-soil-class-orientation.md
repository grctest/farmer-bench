# Stage 1 — Soil class orientation

> Does the agent see each field's soil class and its implied yield ceiling?

## What works

- **Class table and provenance.** `src/farmbench/engine/soil-grading.ts#SOIL_CLASS_YIELD_MULT` is loaded from `catalog/data/realism/grading.json` with a neutral fallback (`A+ 1.0, A 0.97, B+ 0.92, B 0.85, C 0.72`). `soilClassYieldMultiplier` resolves an unknown class to `1`. `soilClassYieldTableProvenance` publishes the table home and `external-review-pending` status.
- **Dedicated soil read.** `src/farmbench/tools/registry/observe.ts#observeToolEntries` registers `get_soil_report` (order 20, phase `*`). Its response carries `soilClass`, `soilClassYieldMultiplier`, `soilClassCeilingProvenance`, `lime` (`status`, `stale`, `ceilingDragRetained`, reason, payback flag), and a labelled low-confidence texture prior until a test is available.
- **Field reads.** `get_fields`, `get_field_status` and the observation (`src/farmbench/engine/observe-views.ts#buildObservation` field view) surface `soilClass`, and the observation additionally publishes `soilClassMultiplier`, `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct`, `stoneStrikeOddsPct`, `waterFilledPoreSpace`, `limeStatus`, `limeStale` and `limeAdvice`. `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` computes `limeStale` for the observation.
- **Docs.** `lat.md/enterprise-economics.md` (Varieties and soil grading) states the class ceiling is separate from pH sufficiency and that liming cannot lift a class-B ceiling. `lat.md/crops.md#Soil` owns the soil state. `lat.md/tool-catalog.md` lists `get_soil_report` as a read-only orientation tool.

## Runtime probe (`seed=1`, `createRun` + public `invokeTool`)

- `get_field_status {field_id:'F-001'}` → `OK`; field `F-001` is `soilClass: "B"`, 40 acres, loam, `stoneLoad: 2`.
- `get_fields {}` → `OK`; the field object includes `soilClass: "B"`, `stoneLoad: 2` and both zones `Z-01`/`Z-02` with `soilClass: "B"`.
- `get_soil_report {}` → `OK`; returns `soilClass: "B"`, `soilClassYieldMultiplier: 0.85`, `soilClassCeilingProvenance: {home, evidenceStatus:"untracked", review:"external-review-pending"}`, `lime.status:"none"`, `lime.stale:false`.
- `get_observation {}` → `OK`; the field view contains `soilClass:"B"`, `soilClassMultiplier:0.85`, `stoneLoad:2`, `stoneCeiling:1`, `stoneBruiseRiskPct:8`, `stoneStrikeOddsPct:20`, `limeStatus:"applied"`, and (with a seeded stale-lime state) `limeStale:true` plus a read-only `limeAdvice`.

## What is broken or missing for an AI agent

- **Finding F-03 — `get_soil_report` cannot be scoped to one field at the boundary.** The handler (`src/farmbench/tools/registry/observe.ts`, `get_soil_report` invoke) reads `fieldId`/`field_id`, but the generated schema for the tool (`recommend...`/fallback generator in `src/farmbench/tools/registry.ts#fallbackInputSchema` → `readToolArgKeys`) omits those keys because the tool description never names a "field". A call `get_soil_report {field_id:'F-001'}` returned `VALIDATION_ERROR: must NOT have additional properties`; only the no-arg call succeeds (returning every field).
- **Finding F-02 affects lime orientation.** `recommend_lime` (`src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries`, order in the read tools) is meant to be the per-zone lime recommendation read, but its generated schema omits `targetPh`/`bufferPh`, so it is uncallable (see Stage 5).
- **Provisional provenance.** Both the observation (`evidenceStatus: "untracked"`) and `soilClassCeilingProvenance` flag the class table as `external-review-pending`; the ceiling is consequential in scoring but not externally calibrated.

## Fixes

- Add an explicit `inputSchema` to `get_soil_report` with `fieldId`/`field_id` (plus any other documented aliases), or widen `readToolArgKeys`/the tool-arg fallback so handler-read field keys survive even when the description does not say "field".
- Add the missing `recommend_lime` args at the same place (Stage 5 fix).
- Once the class table is reviewed, replace `evidenceStatus: 'untracked'` with the calibrated status so the provenance surface stops advertising an untracked table.

## Cited files

- `lat.md/enterprise-economics.md` (Varieties and soil grading)
- `lat.md/crops.md` (Soil)
- `lat.md/tool-catalog.md` (observe tool list)
- `src/farmbench/engine/soil-grading.ts#SOIL_CLASS_YIELD_MULT`, `#soilClassYieldMultiplier`, `#soilClassYieldTableProvenance`
- `src/farmbench/tools/registry/observe.ts` (`get_soil_report`)
- `src/farmbench/engine/observe-views.ts#buildObservation`
- `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`
- `src/farmbench/tools/registry.ts#fallbackInputSchema`
