# Stage 1: Orientation

Under a fixed seed, does the agent see grid snapshot ids, checksums and a replay path through
the public tool surface?

| Gate | Status |
| --- | --- |
| Exposed | Partially |
| Reachable | Yes (`get_grid_status`) |
| Executed | Source-verified |
| Effective | Read-only |
| Observable | Yes |
| Settled | n/a |
| Repeatable | Yes |

## Trace

- Tool/schema: `get_grid_status` (`src/farmbench/tools/registry/grid.ts`).
- Registration/availability: registered tool; needs `db`/`runId` for snapshot rows
  (`GridToolContext`, `:28-31`).
- Handler: `gridSnapshotStatus` returns `snapshotId` and per-field/per-layer
  `dirtyChunkIds`; live summary returns checksums, `fieldQDay`, `qDayByZone` and LOD stats
  (`persistence/grid-snapshots.ts:133-161`, `tools/registry/grid.ts:48-120`).
- Engine mutation: none.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: reads `state_snapshot`/`grid_snapshot`.
- Observation/alert: not in `buildObservation`; tool-only.
- Ledger/NAV: none.
- Source symbol: `grid.ts:48`, `grid-snapshots.ts:133`.
- Evidence class: source-verified.

The agent can *inspect* snapshot ids, checksums and dirty chunks, but there is no tool that
*restores* a snapshot. Replay is an operator CLI path (`cli/commands/replay.ts`), not a
dispatchable tool (GS-04).
