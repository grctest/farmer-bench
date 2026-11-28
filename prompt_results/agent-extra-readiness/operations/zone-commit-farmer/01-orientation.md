# 01 — Orientation

## Question
Does the agent see zone coverage and the current field multiplier before committing?

## Documented intent
`lat.md/scheduler.md#Coverage encoding and zone commits` and `lat.md/engine-support.md#Zone commits and spatial health` describe mask progress and per-zone composition; `README.md#Rulesets` gates zones behind `realism_v1`.

## Source-verified trace
`src/farmbench/engine/observe.ts#buildObservation` projects work orders/fields; `src/farmbench/engine/scheduler/work-orders.ts#workOrderCoverageView` (lines 1123-1140) exposes `zones`, `zoneProgress`, `committedZones`, `doneRuns`, `doneAcres` as a read-only view. `src/farmbench/tools/registry/scheduler.ts#get_action_capacity` surfaces queued/paused/active counts only. A grep of `observe.ts` for `zoneFactor`, `multiplier`, `zoneComposition`, `spatialHealth` returned no field. `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema` supplies argument keys (e.g. `zones`, `zoneIds`, `zoneAcres`) but no multiplier read.

## Verdict
**GAP (Medium).** Zone progress and committed zones are visible; the composed multiplier the persona is told to watch is not a public read field.

## Fix
Add a `zoneComposition` view to `buildObservation` (per-zone factor + composed field multiplier, cached by state identity) so the agent can verify composition after each commit.

**Evidence:** source-verified (`observe.ts#buildObservation`, `work-orders.ts#workOrderCoverageView`, `registry/scheduler.ts#get_action_capacity`). No runtime probe was needed for a missing field.
