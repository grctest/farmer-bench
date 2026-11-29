# Findings and fixes — soil-class ceiling stones farmer (re-run against current source)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[R]** runtime-probed, **[A]** committed-artifact.

## Current findings

### F1 — Medium [S][R] Class provenance is not carried in `buildObservation`
`get_soil_report` publishes `soilClassYieldMultiplier` and `soilClassCeilingProvenance` (`tools/registry/observe.ts:1030-1034`, resolving most of the former provenance gap), but `buildObservation` still publishes bare `soilClass` (`observe-views.ts:1458`). A runtime probe of the field observation found `soilClass`, `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct`, `limeStale`, with no `soilClassMultiplier`/`evidenceStatus`. **Fix:** add `soilClassMultiplier`, `evidenceStatus` and review state to `FieldObservation` and `get_field_status`.

### F2 — Medium [S] Harvest-time compaction uplift lacks implement weight/tyre pressure
`soil-grading.ts#soilGradingQualityFactor:437-446` calls `compactionUplift` with only `saturation` and `waterFilledPoreSpace`; `SoilGradingQualityInput` has no weight/pressure fields. The work-order path does pass them (`src/farmbench/engine/crop-completion.ts:1026`). **Fix:** extend the input and pass weight/pressure at harvest, or align the WFPS threshold with the trafficability band and label the term honestly.

### F3 — Medium [S][A] Grading proof covers stone load only
`lensCounterfactuals.soil-class-ceiling-stones-farmer` (`scripted-year-baseline.json:467-473`, seed 3, delta 50,413, pass true) is `fieldLens(..., {stoneLoad:0,...FERTILE}, {stoneLoad:3,...DEPLETED}, ['clean','stony'])` (`lifecycle-drivers-environmental.ts:733-739`); it does not exercise class ceiling, wet compaction or stale lime, and all three reference seeds are unprofitable (`:21,:31,:41`). **Fix:** add class-ceiling and stale-lime arms on a profitable seed.

### F4 — Low [S][R] Stone picking reachable only through a generic work order
`stone_pick` is handled at `tools/registry-work-orders.ts:351` with no dedicated tool; a runtime tool-inventory probe found no `pick_stones`. **Fix:** add a `pick_stones` alias tool or document the operation in `lat.md/tool-catalog.md#Field and animals`.

## Now fixed since the previous audit

- **Former H-1 — stale-lime drag unreachable within the horizon:** RESOLVED. `soil-grading.ts:301-303,347-365` defaults to the within-horizon window (274 days) while honoring an explicit three-season request; `crop-completion-harvest.ts:630-640` passes lime state and `limeStalenessYieldFactor` is applied (`:412,461`). A runtime probe confirmed `limeStale` in the field observation. `lat.md/crops.md#Soil` documents the rule. [S][R]
- **Former M-2 (part) — class ceiling provenance not carried to agent:** RESOLVED in `get_soil_report` (`observe.ts:1030-1034`); the residual `buildObservation` gap is F1. [S]

## Verified working (not findings)

Class ceiling multiplies settled yield (`crop-completion.ts:690,970`, `soil-grading.ts:457`); stone dockage and damage are live (`soil-grading.ts:240-246,459`, `crop-completion-harvest.ts:226-259,612-628`); work-order wet compaction uses real weight/pressure (`crop-completion.ts:1026-1046`); class/stone/compaction/lime state is exposed (`observe-views.ts:1458`, `observe.ts:1030-1060`, field observation `stoneCeiling`/`limeStale`). No provider invoked; no source, config or artifact modified.
