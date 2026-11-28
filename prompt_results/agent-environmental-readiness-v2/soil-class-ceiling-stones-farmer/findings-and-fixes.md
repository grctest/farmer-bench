# Findings and fixes — soil-class ceiling stones farmer (current re-audit)

Severity-ranked against current `src/`. Evidence: **S** source-verified, **R** runtime-probed, **A** committed-artifact.

## F-1 (Medium) — Class provenance not carried in `buildObservation` [S]
`get_soil_report` now publishes `soilClassYieldMultiplier` and `soilClassCeilingProvenance` (`tools/registry/observe.ts:1030-1034`, resolving most of old M-2), but `observe-views.ts:1727` still publishes bare `soilClass` only. **Fix:** add `soilClassMultiplier`, `evidenceStatus` and `review` to `FieldObservation` and `get_field_status`.

## F-2 (Medium) — Harvest-time compaction uplift lacks implement weight/tyre pressure [S]
`soil-grading.ts#soilGradingQualityFactor:440-446` calls `compactionUplift` with only `saturation` and `waterFilledPoreSpace`; `SoilGradingQualityInput:417-430` has no weight/pressure fields. The work-order path does pass them (`crop-completion.ts:1075-1103`). **Fix:** extend the input and pass weight/pressure at harvest, or align the WFPS threshold with the trafficability band and label the term honestly.

## F-3 (Medium) — Grading proof covers stone load only [S,A]
`lensCounterfactuals.soil-class-ceiling-stones-farmer` (scripted-year-baseline.json, seed 3, delta 50413, pass true) is `fieldLens(..., {stoneLoad:0,...} vs {stoneLoad:3,...}, ['clean','stony'])` (`lifecycle-drivers-environmental.ts:730-736`); it does not exercise class ceiling, wet compaction or stale lime, and all reference seeds are unprofitable. **Fix:** add class-ceiling and stale-lime counterfactual arms on a profitable seed.

## F-4 (Low) — Stone picking reachable only through a generic work order [S]
`stone_pick` exists at `registry-work-orders.ts:351` with no dedicated tool, though observation advertises grading levers. **Fix:** add a `pick_stones` alias tool or document the operation in `lat.md/tool-catalog.md`.

## Resolved (previously reported, no longer reproduces)
- **Old H-1 — stale-lime drag unreachable within the horizon:** RESOLVED. `soil-grading.ts:312-314` within-horizon default 274 days, `:358` default, `crop-completion.ts:1756-1772` caller, `:461` `limeStalenessYieldFactor` applied; runtime probe confirmed stale within horizon at day 300 and explicit three-season disclosure. `lat.md/crops.md#Soil` documents it.
- **Old M-2 (part) — class ceiling provenance not carried to agent:** RESOLVED in `get_soil_report` (`observe.ts:1030-1034`); residual `buildObservation` gap is F-1.

## Verified working (not findings)
Class ceiling multiplies settled yield (`crop-completion.ts:947,1742`, `soil-grading.ts:457`); stone dockage and damage are live (`soil-grading.ts:459`, `registry-work-orders.ts:351`); work-order wet compaction uses real weight/pressure (`crop-completion.ts:1075-1103`); class/stone/compaction/lime state is exposed (`observe-views.ts:1727,1831`, `observe.ts:1030-1060`).
