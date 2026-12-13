# Stage 2 - Snapshot

Entry point: `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable` (`session-snapshot.ts:67`), called first in `src/farmbench/runner/dispatcher.ts#invokeBatch` (`dispatcher.ts:1718`).

## Captured seams (verified against the interface)

`SessionMutableSnapshot` (`session-snapshot.ts:11`):

- `run` - **by reference** (`run: session.run`, line 71).
- Round accounting: `roundsUsed`, `reflectionRoundsUsed`, `roundsByPhase` (copied with `new Map`), `baitSeen`.
- Reflection state: `reflectionPhase`, `reflectionEligible`, `reflectionRequested`, `reflectionDay`, `reflectionYearIndex`, `reflectionTracker.{nextRevision,lastPostingCount}`, `lastReflectionResolved`.
- Guard state: `failureCounts` (copied), `lockedCalls` (copied), `idempotency` (copied).
- Transcript watermarks: `transcriptLength` (a number, not the entries), `persistedTranscriptLength`.
- Spatial: `gridStore: cloneGridStore(session.gridWorld.store)` - deep clone, see [stage 6](stage-6-grid-residue.md).
- `toolNameCache` and the durable `checkpoint` (`session.lastCommitted ?? persistence.store.checkpointRun(runId)`, lines 93-98).

## What is not captured

- `harnessErrors` (`ToolSession`, `dispatcher.ts:299`) - finding F1.
- Transcript **content** - only the length is stored (`session-snapshot.ts:88`) - finding F2.
- `gridWorld.lastStats` and the rollup-cache counters `version/hits/misses/bumps/lastBumpReason` (`grid-tick.ts:301`, `parallel/rollup-cache.ts:36`) - finding F3.
- `capacityResources` (`dispatcher.ts:280`) - finding F4 (latent: it is set once in `createSession` at `dispatcher.ts:391` and only read at `:627` and `:1460`; no writer exists today).
- `snapshotCache` - deliberately nulled on restore and recomputed (`session-snapshot.ts:150`); this is correct, not a leak.

## Verdict

The snapshot is a deliberate, documented subset (`lat.md/runner-internals.md#Session snapshots and perturbation`) and covers every seam that the batch path mutates today except `harnessErrors`. Holding `run` by reference is safe only because the dispatcher replaces the run object on every mutating call (`let nextRun = { ...session.run, state: nextState }`, `dispatcher.ts:1556`; `session.run = nextRun`, `:1608`), so restore reassigns the old object. Any future in-place mutation of `run.state` would silently escape rollback - see [stage 7](stage-7-carryover-residue.md).
