# Stage: grid-world isolation

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Yes | `get_grid_status` exposes zone means and cache scope. |
| Reachable | Yes (source-verified) | [[src/farmbench/tools/registry/grid.ts#gridToolEntries]]. |
| Executed | Not runtime-probed | - |
| Effective | Session path: yes. Global fallback: no. | See CS-1. |
| Observable/recoverable | Yes | `cache.scope`, `version`, `bumps` in the tool output. |
| Settled/durable | Memo only | Never enters `FarmState` or a hash. |
| Repeatable/economical | Yes | Deterministic per scope. |

## Per-stage trace

- **Tool/schema:** `get_grid_status` (observe, read-only, phase `*`), reading `zoneMoistureMm` through
  [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean]] with the context cache.
- **Registration/availability:** registered in the default registry; the live summary returns `null` when
  `gridWorld`, `seed` or `rollupCache` is absent from the context.
- **Handler:** [[src/farmbench/tools/registry/grid.ts#liveGridSummary]] passes `context.rollupCache`, which
  [[src/farmbench/runner/dispatcher.ts#ToolSession]] sets to `session.gridWorld.rollupCache` (line 1447).
- **Engine mutation:** none - the cache is a pure memo (`cachedZoneMean` returns `zoneMean` on a miss).
- **Scheduler/Night caller:** [[src/farmbench/engine/scheduler/index.ts]] calls `notifyZoneCommits` after zone
  commits (line 1096).
- **Persisted state/invariants:** the cache is not persisted and not hashed; [[src/farmbench/runner/session-snapshot.ts]]
  clears `gridWorld.rollupCache.entries` on batch restore (line 147) so it cannot reference rolled-back rasters.
- **Observation/alert:** cache stats are surfaced as telemetry, not as farm state.
- **Ledger/NAV:** no interaction.

## Isolation result

`createRollupCache` assigns `world-N` from a module counter and keys entries as
`${scope}|${fieldId}|${zoneId}|${layer}|v${version}`
([[src/farmbench/engine/spatial/parallel/rollup-cache.ts#zoneKeyFor]]). Two sessions in one process get different
scopes, so a value computed in session A is never returned for session B even for the same field/zone/layer.

The exception is [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#globalRollupCache]]: a module singleton with
the fixed scope `world-1`, used whenever no explicit world is passed ([[src/farmbench/engine/spatial/grid-tick.ts]]
line 1270). Any two world-less callers share it. Grid geometry is not part of the key, so a zone mean from one grid
can answer another grid's strip read. See CS-1.
