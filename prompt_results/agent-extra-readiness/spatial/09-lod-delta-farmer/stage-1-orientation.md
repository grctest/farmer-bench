# Stage 1 — Orientation

Under a fixed seed, does the agent see the chosen `cellM` and any LOD downgrade warning in its
morning briefing before it acts?

**Verdict: Partially functional.** The agent can read `cellM` and the stored LOD warning from
`get_grid_status`, and a downgrade notice is appended to state notices that the observation
builder publishes. But under the default 256 MB cap a normal opening field never downgrades, so
the orientation path shows the ladder without ever exercising a warning.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `get_grid_status` exposes `cellM`, `lod.ladder`, `lod.degraded`, `lod.warning`, `lod.estMB` (`src/farmbench/tools/registry/grid.ts:97-120`). |
| Reachable | Tool is `observe`, phase `*`, read-only (`registry/grid.ts:134-144`). |
| Executed | Live summary requires `context.gridWorld`, `seed`, `rollupCache`; dispatcher sessions supply all three (`runner/dispatcher.ts:1446-1447`). |
| Effective | `cellM` is the real allocated entry value (`grid-tick.ts:98`). |
| Observable | Downgrade notice code `GRID_LOD_DOWNGRADE` is pushed to `state.notices` (`grid-tick.ts:1099-1114`) and notices are published by `observe-views.ts:3495`. |
| Settled | Notice persists in state; `cellM` persists in the run-scoped world/snapshot. |
| Repeatable | Deterministic; no RNG in the LOD path. |

## Stage trace

- **Tool/schema:** `get_grid_status` (`src/farmbench/tools/registry/grid.ts`).
- **Registration/availability:** observe domain, order 1.7, phase `*`, read-only.
- **Handler:** `gridToolEntries[0].tool.invoke` → `liveGridSummary`.
- **Engine mutation:** none (read-only).
- **Scheduler/Night caller:** LOD notice is emitted from `applyGridTickToState` on any phase
  (`grid-tick.ts:1099`); requested `cellM` comes from `field.gridRef.cellM`
  (`grid-tick.ts:1086`), created at scenario build with the 1 m default (`scenario.ts:432`,
  `run-config.ts:89`).
- **Persisted state/invariants:** `GridFieldEntry.cellM`, `lodWarning`, `lodWarned`.
- **Observation/alert:** `NOTICE-GRID-LOD-<fieldId>`.
- **Ledger/NAV:** none directly.
- **Source symbols:** `src/farmbench/engine/spatial/parallel/lod.ts#decideLOD`,
  `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState`,
  `src/farmbench/tools/registry/grid.ts#liveGridSummary`.
- **Evidence class:** source-verified.

See F09-08: with the default cap, typical fields are far below 256 MB, so the downgrade branch is
not exercised by the standard 365-day run.
