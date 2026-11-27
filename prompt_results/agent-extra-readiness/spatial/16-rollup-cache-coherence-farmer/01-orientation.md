# 1. Orientation — what the agent can see before acting

Under `--seed 1` with `realism_v1`, an agent should see zone means, the cache version/bump counter, and field quality before it decides. This stage checks what `get_observation`, `get_field_status`, `get_grid_status`, and `sessionOperatorTelemetry` actually expose.

## What works

- `createRun({ seed: '1', rulesetId: 'realism_v1', spatial: { cellM: 10 } })` produces a gridded field `F-001` with zones (`Z-01` in the seed-1 opening) and a run-scoped `GridWorld` with its own rollup cache at version 0 and empty entries, matching `lat.md/spatial-realism.md#Grid truth` and `lat.md/design-decisions.md#Resource discipline`.
- The public tool surface is reachable: `get_observation`, `get_field_status`, `get_zone_detail`, `get_grid_status`, `get_nav_breakdown` are all `phase: '*'`, registered, and present in `providerVisibleTools(run.state)`.
- `get_grid_status` returns grid geometry, active orders, and (once a grid exists) a `liveGrid` block with `cellM`, `checksum`, `moistureMm`, and `zoneMoistureMm`.

## What is broken or missing

- **No zone mean, cache version, or field quality in orientation.** The `--seed 1` probe shows `buildObservation` contains no `qDay`/`fieldQDay`/`qDayByZone`, no `rollupCache`/`cacheVersion`/`cacheBumps`, and no `zoneMoistureMm`. `get_field_status` returns scalar soil/stand rows plus zones and prescriptions, but no live-grid summary; `get_grid_status` returns zone moisture only after a tick has allocated the raster.
- **Cache stats are operator-only and from the wrong cache.** `sessionOperatorTelemetry` is called only from `season/attempt.ts:581`, not from any tool, so no agent-facing payload contains cache version/bumps. Even that telemetry reads `globalRollupCache` (`dispatcher.ts:551`), not the per-run world cache the tools read.
- **Field quality has no reader at all.** `qDayRollup` output lands in `grid-tick.ts#lastGridTickStats`, a module-local diagnostics array whose only live references are in `tests/unit/engine/grid-tick-wiring.test.ts` and `tests/unit/engine/realism-materialization.test.ts`.

## Probe evidence

`/tmp/opencode/probe-spatial-16/cache-coherence-probe.ts` (seed 1):

```
OBS_MENTIONS {"qDay":false,"rollup":false,"zoneMoisture":false}
TOOL_VISIBILITY [get_observation, get_field_status, get_zone_detail, get_grid_status, get_nav_breakdown]  (all phase '*')
PROVIDER_VISIBLE [same five]
TOOL get_field_status code OK liveGrid? false zoneMoisture? false version? false
TOOL get_grid_status code OK liveGrid? true zoneMoisture? true version? false
CACHE initial world {"version":0,"entries":0,...} global {"version":0,...} telemetry {"version":0,...}
```

Before any tick, `liveGrid` is `null` in `get_grid_status` because `gridEntryFor` has no entry yet; after one `end_phase` it is populated.

## How to fix

1. Add a read-only `get_rollup_coherence` tool (or extend `get_grid_status`) that returns `rollupCacheStats(session.gridWorld.rollupCache)` together with `qDayByZone` and `fieldQDay` for the requested field.
2. Extend `buildObservation` with a `spatialQuality` block sourced from the same per-run world cache, so the agent sees version and quality in the morning briefing before acting.
3. Correct the audit prompt/tool documentation: the cached reader is `get_grid_status#liveGridSummary`, not `get_field_status`.

See findings F2 and F4 in [findings-and-fixes.md](findings-and-fixes.md).

## Anchors

`lat.md/spatial-realism.md#Grid truth`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Registry groups`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/registry/observability.ts#getFieldStatus`, `src/farmbench/runner/dispatcher.ts#sessionOperatorTelemetry`.
