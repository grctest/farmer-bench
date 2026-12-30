# Stage 2 — Mutable seam coverage

Does `restoreSessionMutable` restore identity, round and reflection counters, failure counts,
locked calls, idempotency envelopes, transcript lengths, grid state and the store checkpoint?

## Contract

`lat.md/runner-internals.md#Session snapshots and perturbation` says
`src/farmbench/runner/session-snapshot.ts#SessionMutableSnapshot` captures every mutable seam:
run identity, round counters, reflection tracker counters, failure counts, locked calls,
idempotency envelopes, transcript lengths, a deep-cloned grid store and the store checkpoint;
restore deliberately keeps failure counts and locked calls monotonic and clears the roll-up cache.

## Seam-by-seam result

| Seam | Captured? | Restored? | Evidence |
|---|---|---|---|
| `run` identity/state | yes (reference) | yes — state hash matches pre-batch | `runtime-probed`: `stateHashMatchesPreBatch:true`, `runIdentityRestored:true` |
| round counters (`roundsUsed`, `roundsByPhase`) | yes | yes | `runtime-probed`: 1 after commit, 2 after batch, 1 after restore |
| reflection counters/phase | yes | yes | source: `restoreSessionMutable` lines 115–130 |
| failure counts | yes | monotonic merge (not exact) | `runtime-probed`: survives restore with count 1 → intended |
| locked calls | yes | monotonic union | `runtime-probed`: lock survives restore |
| idempotency envelopes | yes | yes (map replaced) | `runtime-probed`: size 8 after batch → 4 after restore |
| transcript length | yes (count only) | count only | `runtime-probed`: 5 after batch → 3 after restore |
| `persistedTranscriptLength` | yes | yes | `runtime-probed`: 1 → 1 |
| grid store | yes (deep clone) | yes, **by reference to snapshot** | `runtime-probed`: checksum restored; `restoredStoreAliasesSnapshot:true` |
| store checkpoint | yes | yes via `truncateRunAfter` | `runtime-probed`: day logs 2 → 1, snapshots 3 → 2 |
| `callIdFingerprints` | **no** | **no** | source: absent from `SessionMutableSnapshot` |
| `harnessErrors` | **no** | **no** | source: absent from `SessionMutableSnapshot` |
| `gridWorld.lastStats` | **no** | **no** | source: absent from snapshot |
| rollup cache | partial (entries cleared) | partial | `runtime-probed`: entries 2 → 0, but version/staleEntries untouched |

## Live-caller chain (the critical gap)

`src/farmbench/runner/dispatcher.ts#invokeBatch` (line 1806) calls
`snapshotSessionMutable` at line 1849, then uses the snapshot only for:
- `snapshotRun` / `snapshotPhase` for the "did the batch advance the phase?" check,
- `snapshot.idempotency` to precompute cached replays,
- `snapshot.roundsUsed` for round charging.

It never calls `restoreSessionMutable`. `rg -n restoreSessionMutable src scripts tests` shows the
function is imported only by `tests/unit/zz-todo-v3-contracts.test.ts`; the dispatcher only
re-exports it (`src/farmbench/runner/dispatcher.ts:108`).
`tests/unit/runner/invoke-batch-independence.test.ts` explicitly asserts that a rejected call
does **not** discard a successful sibling's effects.

## What works

- The restore routine faithfully restores state identity, rounds, reflection state, idempotency,
  transcript length, checkpoint watermarks and grid bytes when called directly.
- Monotonic strike merging is correct: failure counts and locks are unioned, never lowered.
- `truncateRunAfter` deletes only rows past the checkpoint (probe: `durableAfterRestore` equals
  `durableBefore`).

## What is broken or missing

1. **Rollback is not wired** — no production caller of `restoreSessionMutable`. Mixed batches are
   independent, so a failing call keeps the successful sibling's state mutation (probe:
   `logEntrySurvivedBatch:true`).
2. **`callIdFingerprints` not captured** — after a restore, a call id consumed in the bad batch
   still triggers `CALL_ID_CONFLICT` on reuse with different arguments.
3. **`harnessErrors` not captured** — a handler fault recorded in a rolled-back batch would still
   satisfy `session.harnessErrors.length > 0` in
   `src/farmbench/providers/session.ts:1378` and fail the attempt.
4. **Snapshot is mutated and re-aliased on restore** — `restoreSessionMutable` writes the live
   `roundsByPhase`, `idempotency` and grid entry objects back from the snapshot and merges the
   live strike maps into `snapshot.failureCounts/lockedCalls`. Probe:
   `restoredStoreAliasesSnapshot:true`, `restoredIdempotencyAliasesSnapshot:true`; a second
   restore then fails to roll back the grid (`gridChecksumRestored:false`).
5. **Transcript restore is length-only** — if a batch committed and trimmed a capped transcript,
   `session.transcript.length = snapshot.transcriptLength` cannot recreate the dropped head and
   can introduce sparse slots.

## Fix

- Wire rollback (or delete the claim): in `invokeBatch`, on any `!result.ok` call
  `restoreSessionMutable(session, snapshot)` and set `rolledBack: true` / `failedIndex` on the
  failure envelope, or change the docs to state independent-batch semantics.
- Add `callIdFingerprints: new Map(session.callIdFingerprints)` and
  `harnessErrors: session.harnessErrors.slice()` to `SessionMutableSnapshot` and restore them.
- Re-clone on restore: `session.gridWorld.store.set(key, cloneGridEntry(value))` (export
  `cloneGridEntry`), `session.roundsByPhase = new Map(snapshot.roundsByPhase)`,
  `session.idempotency = new Map(snapshot.idempotency)`, and copy `failureCounts`/`lockedCalls`
  before merging so the snapshot stays immutable.
- Capture `transcript: session.transcript.slice()` (bounded by `MAX_TRANSCRIPT_ENTRIES`) instead
  of a length count, or reject restore when the transcript was trimmed past the snapshot.

