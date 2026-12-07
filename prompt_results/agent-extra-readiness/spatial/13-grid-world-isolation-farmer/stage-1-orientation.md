# Stage 1 - Orientation

Under `--seed 1`, does the agent see which world and rollup cache its session owns before it acts?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `get_grid_status` (`src/farmbench/tools/registry/grid.ts:138`) |
| Registration/availability | `gridToolEntries`, order 1.7, domain `observe`, phase `*` |
| Handler | `liveGridSummary` (`grid.ts:48`) returns `cache.scope`, `cache.version`, `cache.bumps`, `checksum`, `liveChecksum` |
| Engine mutation | none (read-only tool) |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | none |
| Observation/alert | Operator telemetry `sessionOperatorTelemetry` exposes `seed`, `rollupCache`, `spatial.checksum`, `spatial.scopes` (`dispatcher.ts:608-621`) |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/tools/registry/grid.ts#liveGridSummary`, `src/farmbench/runner/session-commit.ts#sessionSpatialTelemetry` |
| Evidence class | source-verified |

## Trace

Before acting, the agent can call `get_grid_status` and read, per field, the world-scoped cache `scope`, `version` and `bumps`, the archive `checksum`, and a `liveChecksum` over the whole world. The `scope` string (`world-N`) distinguishes concurrent sessions. Operator telemetry additionally lists every live cache scope. Orientation is therefore exposed and functional once at least one field grid has been allocated; before the first tick `liveGridSummary` returns `null` because `gridEntryFor` finds no entry.

Result: **functional** (with the normal first-tick caveat).
