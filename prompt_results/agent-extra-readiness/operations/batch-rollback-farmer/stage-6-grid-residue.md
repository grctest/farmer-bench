# Stage 6 - Grid residue

Is the deep-cloned grid raster restored with no mutated cells surviving?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Partial | `get_grid_status` shows live geometry/checksum (`tools/registry/grid.ts`, 138-139). |
| Reachable | Yes | Batch tools that touch the grid run through `invokeToolInternal`. |
| Executed | Yes | Restore runs on failed batches. |
| Effective | Yes | Store cleared and repopulated with cloned entries (`session-snapshot.ts`, 141-144). |
| Observable | Partial | Agent can query grid status before/after, but no automatic diff. |
| Settled/durable | Yes | Persisted grid snapshots are separate from the session store. |
| Repeatable | Yes | Clones are deterministic. |

## Trace

- **Tool/schema:** grid-mutating tool handlers receive `context.gridWorld` (`dispatcher.ts`, 1446).
- **Registration/availability:** grid tools are observe-domain reads; mutations happen inside other domain handlers.
- **Handler:** mutates `gridWorld.store` entries.
- **Engine mutation:** field rasters, dirty chunks, thermal arrays.
- **Scheduler/Night caller:** grid tick runs at Night.
- **Persisted state/invariants:** `rollupCache` cleared so stale roll-ups cannot reference rolled-back rasters (`session-snapshot.ts`, 147).
- **Observation/alert:** `get_grid_status` live checksum.
- **Ledger/NAV:** not directly affected.
- **Source symbol:** `src/farmbench/runner/session-snapshot.ts#cloneGridStore`, `#restoreSessionMutable`.
- **Evidence class:** source-verified.

## Result

Functional. The clone covers `field`, `dirty` (bitset restored), `thermalUnweighted`, `thermalCount` and `zoneIndexCache` (38-52). Note that after restore the snapshot's cloned entries become the live entries; the snapshot is single-use inside `invokeBatch`, so this is safe, but reuse of a snapshot would alias restored state.
