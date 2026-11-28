# Findings and fixes

Severity-ranked. Every row cites a current-source `path:symbol` pair with its live-caller chain, or a `--seed 1` probe executed this run.

| Severity | Finding | Evidence (label) | Exact fix |
|---|---|---|---|
| Medium | `run` held by reference; rollback correctness depends on handler state-immutability | `session-snapshot.ts#snapshotSessionMutable:71`, `#restoreSessionMutable:106` vs `dispatcher.ts:1508,1560`; runtime-probed identity-swap case (source-verified + runtime-probed) | Deep-clone `run.state` in the snapshot, or enforce/test no-in-place mutation for handlers |
| Medium | No public read of pre-batch watermarks/checkpoint | `dispatcher.ts#ToolSession:280-300`, `session-snapshot.ts#SessionMutableSnapshot:11-35`; no tool in `registry.ts` (source-verified) | Add read-only `session_snapshot_status` tool |
| Low | Monotonic `failureCounts`/`lockedCalls` survive rollback by design | `session-snapshot.ts#restoreSessionMutable:122-134` (source-verified) | Document the side effect in `lat.md/error-model.md` |
| Low | No grid-mutating batch probe was run this pass | `06-grid-residue.md` source-only (source-verified) | Add a `--seed 1` batch that mutates grid cells then fails and re-reads `get_grid_status` |

## Now fixed / resolved vs. the prior audit
- **No public grid raster snapshot tool** — resolved: `src/farmbench/tools/registry/grid.ts:82` exposes `get_grid_status`, backed by `persistence/grid-snapshots.ts#getGridStatus:156`; runtime-probed as advertised. The stale Medium finding is removed.
- **Batch abort/restore on first failing step** — confirmed: `dispatcher.ts#invokeBatch:1656-1688` snapshots first, restores on `!result.ok`, and breaks; runtime-probed.
- **Deep-cloned grid store with roll-up cache invalidation** — confirmed: `session-snapshot.ts#cloneGridStore:55-63`, `#restoreSessionMutable:141-147`.

## Evidence conventions
- **source-verified** = current `src/`/`lat.md/` read this run with a live-caller chain.
- **runtime-probed** = `--seed 1` probe executed this run (see `08-evidence-and-settlement.md`).
- **committed-artifact** = committed docs/tools read this run.
