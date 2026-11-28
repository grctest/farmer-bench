# 07 — Spatial health

## Question
Does the committed zone change spatial health as documented, once only?

## Documented intent
`lat.md/engine-support.md#Zone commits and spatial health` (line 79-81): "Zone commits bump the memo cache while `applyGridTickToState` advances the grid"; spatial kernels scope thresholds per cell/zone.

## Source-verified trace
`src/farmbench/engine/scheduler/index.ts:1012` calls `notifyZoneCommits(committedZones)` from `src/farmbench/engine/spatial/parallel/rollup-cache.ts#notifyZoneCommits:196-200` — it only calls `markRollupDirty`, so it invalidates cached zone means and bumps versions, never writes health state. The durable field effect is the scalar mutation in `zone-commit.ts#applyProportionalFieldEffect` (residue/weed seedbank/P stratification), which spatial readers later consume. `buildObservation` exposes no committed-zone spatial-health delta (grep: no `spatialHealth` field). The doc now states the memo-only relationship — the previous "doc claims direct spatial-health change" finding is **now fixed** as a doc-accuracy issue.

## Verdict
**GAP (Low→Medium).** Spatial-health consequence is indirect plus memo invalidation; the agent cannot observe a "changed once" delta through a public read.

## Fix
Add a per-zone committed/spatial-health delta to the status/observation view, or document in the agent-facing notice that spatial health is derived and memo-only.

**Evidence:** source-verified (`scheduler/index.ts:1012`, `rollup-cache.ts#notifyZoneCommits`, `observe.ts#buildObservation`, `lat.md/engine-support.md:81` committed-artifact).
