# Stage 8 - Evidence and settlement

## What the agent can observe after a failed batch

- Each returned envelope carries `stateHash`, `navCents`, `roundsUsed/Left` (`ToolEnvelopeBase`, `dispatcher.ts:321`). Earlier calls are marked `ROLLED_BACK` with `failedIndex` (`:1803-1814`) and the failed/later calls are corrected to the restored hash via `snapshotCached` (`:1775`, `:1794-1801`).
- The next `get_observation` shows work-order fields restored from `run.state` (`observe.ts:1651`), so carry-over residue is inspectable.
- Round charging after a failed batch is visible in `rounds.used` (`tool-codes.ts#withObservationRounds`).

## Grid observability

- `stateHash` hashes `run.state` (`envelopeStateHash`, `dispatcher.ts:648`), not `session.gridWorld`, so the envelope digest alone cannot testify about raster rollback.
- The agent does have a live raster read: `get_grid_status` (`src/farmbench/tools/registry/grid.ts:138`) returns `liveChecksum: gridLiveChecksum(world)` (`grid.ts:90`) and per-field `checksum` when the dispatcher supplies `gridWorld`, `seed` and `rollupCache` (`dispatcher.ts:1458-1474`). Comparing the checksum before and after a failed batch is the intended evidence path.
- What is not exposed is the persisted `GridTickSnapshot` record (`grid-tick.ts:1445`, read via `persistence/grid-snapshots.ts`); that is operator-side evidence, not needed for live rollback confirmation.
- One diagnostic leak remains: `liveGridSummary` calls `lastGridTickStats()` without the world (`grid.ts:86`), so concurrent sessions can see another run's tick stats - finding F5.
- **Harness-fault residue.** `harnessErrors` is not in any agent read and survives rollback (F1); it feeds attempt-level classification, so its effect is on scoring, not on the agent's view.

## Settlement

- Durable phase rows are rolled back with `truncateRunAfter` to the saved checkpoint (`session-snapshot.ts:151-159`); ledger/event rows are content-addressed and converge on retry (documented in `run-store.ts:155-159`).
- The failed batch still charges a round when it had an uncached call and budget remained (`dispatcher.ts:1749-1755`), and strikes are monotonic (`session-snapshot.ts:122-134`) - both deliberate, both visible in the envelope.

## Fix

Expose the spatial checksum (and rollup stats) in the observation payload; that single field would make grid rollback auditable by the agent with no new engine data.
