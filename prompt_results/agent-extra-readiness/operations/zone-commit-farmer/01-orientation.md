# 01 — Orientation

## Question
Does the agent see zone coverage and the current field multiplier before committing?

## Documented intent
Source: `lat.md/scheduler.md#Coverage encoding and zone commits`, `lat.md/engine-support.md#Zone commits and spatial health`, `README.md#Rulesets` (standard vs realism_v1). Docs say coverage masks track done cells/zones and `progressPct = doneAcres / acres * 100`.

## Source-verified trace
`src/farmbench/engine/observe.ts#buildObservation` projects work orders and field state; `workOrderCoverageView` (`work-orders.ts#workOrderCoverageView`:1123) exposes `zones`, `zoneProgress`, `committedZones`, `doneRuns`, `doneAcres` as a **presentation read**. `get_action_capacity` (`tools/registry/scheduler.ts#get_action_capacity`:176) surfaces queued/paused/active order counts, not per-zone multiplier. No `zoneFactor` or composed-multiplier field was found in the observation surface (grep of `observe*.ts`).

## Runtime probe
Not probed for a full realism run; standard `--seed 1` observation is source-verified only.

## Verdict
**GAP (Medium):** the agent can see zone progress and committed zones via the read view but there is no whole-field multiplier field to watch after each commit, so the documented `watches the multiplier after each commit` loop is not directly supported by a public read.

## Finding and fix
Add a `zoneComposition` field to `buildObservation`/status view reporting per-zone factors and the composed field multiplier.

**Fix:** Medium
