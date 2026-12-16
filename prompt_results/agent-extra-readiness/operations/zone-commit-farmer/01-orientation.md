# Stage 1 — Orientation

Question: does the agent see zone coverage and the current field multiplier before committing?

## What works

- **source-verified** `tools/registry/scheduler.ts:1149` returns
  `workOrderCoverageView(prior)` with `zones`, `zoneProgress`, `doneAcres`, `doneRuns`,
  `committedZones` and `mapNote` (work-orders.ts:1389-1408), so the agent can see each zone's
  progress and which zones are already committed.
- **source-verified** `observe-views.ts:2069` adds the bounded coverage note to the order view.
- **source-verified** field multipliers are persisted on the field record
  (`residueKgHa`, `weedSeedbank`, `phosphorusStratification`, `soil.ph`, `stoneLoad`, ...), which
  observation reads; the commit is the writer for those fields
  (`scheduler/zone-commit.ts#applyProportionalFieldEffect`).

## Gaps

- The agent sees the field scalars but not the *expected* post-commit multiplier per zone, so it cannot verify composition before spending hours.

## Fix

- Add a read-only `previewZoneCommit(order, zoneId)` returning the field scalars before/after by calling the pure factor math without writing.
