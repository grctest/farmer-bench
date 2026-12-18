# Stage 2 — Mutable seam coverage

**Question:** does `restoreSessionMutable` restore identity, round and reflection
counters, failure counts, locked calls, idempotency envelopes, transcript
lengths, grid state and the store checkpoint?

## Contract from the docs

`lat.md/runner-internals.md#Session snapshots and perturbation`:

> `SessionMutableSnapshot` captures every mutable seam: run identity, round
> counters, reflection tracker counters, failure counts, locked calls,
> idempotency envelopes, transcript lengths, a deep-cloned grid store
> (`cloneGridStore`) and the store checkpoint. … Durable rows are reverted with
> `truncateRunAfter` to the saved checkpoint.

`lat.md/tools.md#Dispatcher sessions` contradicts it: `invokeBatch` has "no
batch-level rollback", and `restoreSessionMutable` "is unused by the dispatcher".

## Seam-by-seam result

`ToolSession` is declared at `src/farmbench/runner/dispatcher.ts:259-317`;
`SessionMutableSnapshot` at `src/farmbench/runner/session-snapshot.ts:11-35`;
capture at `67-99`; restore at `102-160`.

| Seam | Captured? | Restored? | Notes |
|------|-----------|-----------|-------|
| `run` (identity + FarmState) | reference (`session-snapshot.ts:71`) | yes (`106`) | Not cloned; relies on the immutable-state contract (`lat.md/design-decisions.md#Immutable state`). |
| `baitSeen` | yes (`72`) | yes (`107`) | |
| `roundsUsed`, `reflectionRoundsUsed` | yes (`73-74`) | yes (`108-109`) | |
| `roundsByPhase` | copied `Map` (`75`) | yes, adopted by reference (`110`) | Snapshot map becomes live map. |
| `reflectionPhase/Eligible/Requested/Day/YearIndex` | yes (`76-80`) | yes (`111-115`) | |
| `reflectionTracker.nextRevision` | yes (`82`) | merged with `Math.max` (`116-119`) | Deliberately monotonic. |
| `reflectionTracker.lastPostingCount` | yes (`83`) | yes (`120-121`) | |
| `reflectionTracker.objectRevisions` / `contentRevisions` | no | no | Content-addressed caches; harmless to keep. |
| `failureCounts` | copied `Map` (`85`) | max-merged then assigned (`125-133`) | Deliberately monotonic. |
| `lockedCalls` | copied `Set` (`86`) | union-merged then assigned (`130-134`) | Deliberately monotonic. |
| `idempotency` | copied `Map` (`87`) | yes (`135`) | |
| `transcript` | length only (`88`) | `length = snapshot.transcriptLength` (`136`) | **Contents not captured; unsafe after a front trim.** |
| `persistedTranscriptLength` | yes (`89`) | `min(snapshot value, snapshot length)` (`137-140`) | Can disagree with the durable prefix after a front trim. |
| `gridWorld.store` | deep-cloned (`90`, `38-63`) | cleared then re-inserted (`141-144`) | Entries are the snapshot's clones, not copies of them. |
| `gridWorld.rollupCache.entries` | no | cleared (`147`) | Memo is invalidated, but `version`/hits/misses/bumps/lastBumpReason are not restored. |
| `gridWorld.lastStats` | no | no | Diagnostics from the failed batch survive. |
| pending zone-commit deltas (`src/farmbench/engine/spatial/grid-tick.ts:414-441`) | no | no | **Module-global queue; survives rollback and crosses sessions.** |
| `lastReflectionResolved` | reference (`91`) | yes (`148`) | Object is replaced, never mutated (`phase-advance.ts:70`). |
| `toolNameCache` | reference (`92`) | yes (`149`) | Object is replaced, never mutated (`dispatcher.ts:1740-1745`). |
| `snapshotCache` | no | set to `null` (`150`) | Correct: recompute from restored state. |
| `checkpoint` / `lastCommitted` | yes (`93-98`) | `truncateRunAfter` + `lastCommitted = checkpoint` (`151-159`) | Ledger/event/provider-turn rows outside the checkpoint are not removed (see findings HI-3, ME-4). |
| `callIdFingerprints` | **no** | **no** | Mutable seam (`dispatcher.ts:294`), written at `1036`, checked at `1012-1033`, cleared at `827/1507/1663/1690`. |
| `harnessErrors` | **no** | **no** | Append-only fault evidence (`dispatcher.ts:298,1073-1080`). Retention may be intentional but is undocumented. |
| `capacityResources` | no | no | Never re-assigned after `createSession`, so not a live seam today. |
| `observability`, `entryPath`, `marketRhythmEnabledBy`, `horizonEndAbsoluteDay`, `telemetryId`, `systems`, `expectedSystems` | no | no | Immutable after construction. |
| `SNAPSHOT_CACHE_REVERIFICATIONS` WeakMap (`dispatcher.ts:569`) | no | no | Verification telemetry counter only. |

## What works

- The grid store is genuinely deep-copied at capture: `cloneGridEntry`
  (`src/farmbench/runner/session-snapshot.ts:38-52`) allocates a new
  `DirtyChunks` and restores its bits, `structuredClone`s the SoA `FieldGrid`,
  and slices both thermal arrays. `zoneIndexCache` is cloned when present.
- The rollup cache's entry map is cleared on restore
  (`src/farmbench/runner/session-snapshot.ts:145-147`), so no memo can reference
  rolled-back rasters.
- `snapshotCache` is invalidated rather than restored, which is the only correct
  choice under state-identity caching.
- Failure counts and locked calls are monotonic across restore, so the 3-strike
  `LIMIT_REACHED` lock is not erased by the rollback (stage 3).

## What is broken or missing

1. **`restoreSessionMutable` is never called in production.** `invokeBatch` is
   its only snapshot consumer and never restores
   (`src/farmbench/runner/dispatcher.ts:1799,1812-1858`). The only caller in the
   repository is `tests/unit/zz-todo-v3-contracts.test.ts:255`; the only other
   references are the declaration (`session-snapshot.ts:102`) and the dispatcher
   re-export (`dispatcher.ts:107`). The test at `zz-todo-v3-contracts.test.ts:233-254`
   pins the snapshot key set and omits `callIdFingerprints`/`harnessErrors`, so the
   incomplete contract is encoded as expected behaviour.
2. **`callIdFingerprints` is omitted.** After a rollback, a retried call id with
   corrected arguments is rejected as `CALL_ID_CONFLICT`
   (`src/farmbench/runner/dispatcher.ts:1012-1037`) even though the first call
   never committed.
3. **Transcript length is not transcript content.** See stage 5 / finding HI-2.
4. **Pending zone-commit deltas are not a session seam at all.** See stage 4 /
   finding CR-1.
5. **Restore adopts snapshot-owned maps by reference** (`roundsByPhase`,
   `failureCounts`, `lockedCalls`, `idempotency`). A second restore of the same
   snapshot after further calls sees post-restore mutations. There is no
   documented one-shot contract.

## How to fix

1. Wire `restoreSessionMutable` into `invokeBatch` (or delete the snapshot path
   and the docs that promise it) — see finding HI-1.
2. Add to `SessionMutableSnapshot` and restore:
   `callIdFingerprints: new Map(...)`, and either the transcript tail entries
   themselves or a `transcriptEntries` slice from `persistedTranscriptLength`
   (HI-2). Decide and document `harnessErrors` (restore vs retained evidence).
3. Add a `clearPendingZoneCommitDeltas(world)` hook from
   `src/farmbench/engine/spatial/grid-tick.ts` and call it from
   `restoreSessionMutable` (CR-1).
4. Copy on restore (`new Map(snapshot.failureCounts)` etc.) or document that a
   `SessionMutableSnapshot` is single-use.
