# Stage 2 - Snapshot

Does `snapshotSessionMutable` deep-clone the grid store while holding `run` by reference, and what else does it capture?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Internal | `snapshotSessionMutable` is exported from the runner, not a tool. |
| Reachable | Yes | Called by `invokeBatch` (`src/farmbench/runner/dispatcher.ts`, 1698). |
| Executed | Yes | Every batch snapshots before the first call. |
| Effective | Mostly | Captures 19 seams (below); omits `harnessErrors`. |
| Observable | Partial | Agent sees only the resulting state hash/NAV, not the snapshot. |
| Settled/durable | N/A | In-memory; checkpoint reference only. |
| Repeatable | Yes | Pure read of session fields plus grid clone. |

## Trace

`src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable` (67-99) returns `SessionMutableSnapshot` (10-35) with:

- `run: session.run` - **by reference** (line 71).
- `baitSeen`, `roundsUsed`, `reflectionRoundsUsed`, `roundsByPhase` (copied `Map`), `reflectionPhase`, `reflectionEligible`, `reflectionRequested`, `reflectionDay`, `reflectionYearIndex`, `reflectionTracker` (`nextRevision`, `lastPostingCount`).
- `failureCounts` (copied `Map`), `lockedCalls` (copied `Set`), `idempotency` (copied `Map`), `transcriptLength`, `persistedTranscriptLength`.
- `gridStore: cloneGridStore(session.gridWorld.store)` (line 90) - deep clone.
- `lastReflectionResolved`, `toolNameCache`, `checkpoint` (from `lastCommitted` or `store.checkpointRun`, 93-98).

`cloneGridStore` (55-63) calls `cloneGridEntry` (38-52) per entry: new `DirtyChunks` with restored bitset, `structuredClone(entry.field)`, sliced thermal arrays, cloned `zoneIndexCache`.

**Not captured:** `harnessErrors` (declared `dispatcher.ts`, 297), `capacityResources` (never reassigned after `createSession`), `snapshotCache` (cleared on restore), `lastCommitted` (derived from checkpoint).

- **Source symbol:** `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable`.
- **Evidence class:** source-verified.

## Result

Partial. The grid store is genuinely deep-cloned while `run` is held by reference, exactly as the docs state (`lat.md/runner-internals.md#Session snapshots and perturbation`). The omission of `harnessErrors` is a real gap: it is a mutable session seam that survives rollback (finding F09-1).
