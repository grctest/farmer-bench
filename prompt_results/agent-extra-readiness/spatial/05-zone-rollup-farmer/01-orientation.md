# 01 — Orientation

## Scope

Under `--seed 1`, does the agent see per-zone soil/crop state, zone acreage,
field quality and the NAV breakdown before it acts?

## What works

- The run resolves `rulesetId: realism_v1` with `spatial: { cellM: 1, zonesEnabled: true, gridEnabled: true }` and `gridTickEnabled(state) === true`.
- Field `F-001` (40 ac) opens with two zones, `Z-01` 20 ac (yield potential 113) and `Z-02` 20 ac (87). Both `buildObservation` and `get_management_zones` expose the zone rows and their acres; `get_zone_detail` exposes the zone's acreage, crop/pest/disease state, yield potential and per-zone grid metadata.
- `get_nav_breakdown` returns a reconciled opening NAV (`totalCents` ≈ 22.1M, `components`, `reconciliation`) before the agent takes any action.
- `get_grid_status` exposes the frozen 1 m grid geometry (200 × 809 cells, 64-cell chunks) and `liveGrid` is `null` until a tick allocates the world.

## What is broken or missing

- **Field quality is not visible before the agent acts.** The observation, `get_zone_detail` and `get_management_zones` contain no `qDay`/`qDayByZone`/`gridQuality` field (probe 1: `mentionsQDay: false`, `mentionsGridQuality: false`, `exposesQDay: false`). `get_grid_status.liveGrid` is `null` pre-tick, and after a tick it exposes `qDayByZone` only from process-local `lastGridTickStats()`.
- **`state.gridQuality` has no read path in any tool.** The persisted seam is read by scoring and harvest, never by the observation or zone readers, so an agent cannot see the rollup outcome it is supposed to optimise against.

## Evidence

- `probes/probe-01-orientation.seed1.out` (runtime-probed, seed 1): zones, NAV, geometry present; `qDay` absent from observation / zone detail / management zones; `liveGrid` null.
- Source: `src/farmbench/engine/observe.ts#buildObservation` (5509) has no `qDay` projection; `src/farmbench/tools/registry/observability.ts` (`get_zone_detail`) and `src/farmbench/tools/registry/advanced-systems.ts` (`get_management_zones`) never read `state.gridQuality`.

## Fix

Project the closed quality into the field observation and zone readers:

- In `src/farmbench/engine/observe.ts#buildObservation`, add `fieldQuality: { qDay, qDayByZone }` from `state.gridQuality?.fields[field.id]` when present.
- In `get_zone_detail` (`observability.ts`), include `qDay` for the zone from the same seam.
- In `get_grid_status` (`tools/registry/grid.ts`), prefer `state.gridQuality?.fields[fieldId]` over `lastGridTickStats()` so the readout survives a fresh session/restore.

