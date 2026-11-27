# Stage 1 — Orientation

## Question

Under `--seed 1`, does the agent see which world and rollup cache its session owns before it acts?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid truth` (line 17) says `GridWorld` and `createGridWorld` "give each run an owned world keyed by `seed::fieldId` with its own rollup cache", and `lat.md/architecture.md#Run lifecycle` (lines 17–19) places session creation and phase commits around that world. `lat.md/tool-catalog.md#Observation and memory` (line 11) names `observabilityToolEntries` as the telemetry-view group. The audit lens requires that ownership be visible before the first mutation.

## What works

- `get_grid_status` is registered and reachable: `src/farmbench/tools/registry/observability.ts#getGridStatus:450` (phase `'*'`) is included in `#observabilityToolEntries:1425`; the `--seed 1` probe returned `ok:true`, `code:'OK'` under `realism_v1`.
- The tool reveals raster *geometry* and, after a tick, live truth: probe `dataKeys:['grids','total','nextCursor']`, grid row keys `['fieldId','grid','liveGrid','activeOrders','dirtyZones']`, and `liveGridKeys:['cellM','checksum','moistureMm','zoneMoistureMm']` with `cellM:10`, checksum `a9778d2b`. That matches `lat.md/spatial-realism.md#Grid truth`'s geometry/checksum contract.
- The session does hold distinct world/cache objects from the first call: `distinctWorlds:true`, `distinctCaches:true`, `cacheIsGlobal:false` (`isolation-probe.ts`).

## What is broken or missing for an AI agent

- **No world or cache identity is agent-visible.** The serialized `get_grid_status` payload contains no `worldId`, no `seed`, no cache `version`, and no `bumps`: probe `mentionsWorldId:false`, `mentionsCacheVersion:false`; a full season keeps `statusMentionsCacheVersion:false`. The agent can see *a* checksum but cannot tell which world/cache produced it.
- **Before the first action there is no live truth at all.** `liveGridBeforeTick:null` and `GS_B_checksumBefore:null`: `gridEntryFor` returns `undefined` until a tick allocates the grid (`grid-tick.ts#ensureFieldGrid:286`). The agent opens the season blind to the very state the lens asks it to verify.
- **The only published cache evidence is the wrong cache.** `sessionOperatorTelemetry` (`dispatcher.ts:551`) returns `rollupCacheStats(globalRollupCache)`; in the probe `A`, `B` and `global` telemetry were byte-identical (`AequalsB:true`, `AequalsGlobal:true`) even while the session cache was working. The manifest consumer at `season/attempt.ts:581` therefore records zeros for every session.
- `smoke --seed 1` — the persona probe named in the prompt — reports `phasesAdvanced:4`, `ticks:4` and "does not run farm mechanics"; it creates no session and no world, so it cannot supply orientation evidence.

## Fix

1. Extend `liveGridSummary` in `src/farmbench/tools/registry/observability.ts#liveGridSummary:412-447` to include `seed`, `worldId` (a stable per-session id stored on `GridWorld`), `cacheVersion`, `cacheBumps`, `lastBumpReason`, and `entries` drawn from `context.rollupCache`, so an agent can state which world/cache it owns.
2. In `getGridStatus` (`observability.ts:481-525`), emit a `liveGrid:null` row with an explicit `status:'not_allocated'` and the session's `seed`/`worldId` instead of an unexplained null, so pre-action orientation is honest.
3. Make `sessionOperatorTelemetry` report `rollupCacheStats(session.gridWorld.rollupCache)` (see finding F1) and add a `get_grid_status --seed 1` smoke variant that actually builds a world.

## Evidence citations

`src/farmbench/tools/registry/observability.ts#getGridStatus:450`, `#liveGridSummary:412-447`, `#observabilityToolEntries:1425`; `src/farmbench/runner/dispatcher.ts#sessionOperatorTelemetry:524-552`; `src/farmbench/tools/registry-types.ts#ToolInvocationContext:29-39`; `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid:286`, `#gridEntryFor:352`; `isolation-probe.ts` fields `orientation`, `telemetry`; `season-probe.ts` field `evidence`.
