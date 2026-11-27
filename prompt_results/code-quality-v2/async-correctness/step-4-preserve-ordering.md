# Step 4 — Preserve ordering of commits, archives, and evidence

Spec §3.4: keep persistence commits, archive writes, and evidence appends in the
same sequence; do not introduce concurrency that changes which record lands
first.

## 4.1 Verified ordering (read-only)

**Season orchestration** (`season/orchestration.ts`):

- Attempts are sorted by `runId` at `:194-200`; bounded workers are awaited via
  `Promise.all` at `:395-397`; outcomes are re-sorted by `runId` at `:408-414`
  before any manifest is built (`:415-456`); manifests are sorted again at
  `:457-463` and written once, awaited, at `:464-472`
  (`writeSeasonManifest` → `writeFileAtomicExclusive`,
  `season/manifests.ts:214-219`).
- `recordProgress` is awaited for `started` (`:335-339`) and terminal events
  (`:355-365`), and for interrupted attempts at `:398-407`. Its only state is
  the `progressTerminal` set, appended after a successful `appendSeasonProgress`
  (`:280-286`). Failure strings are kept in `progressErrors` (`:287-293,
  480-482`), not thrown.
- Harness recovery `recordHarnessFailure` is awaited in `runId` order
  (`:416-438`); `startSeasonAttempt`/`completeSeasonAttempt`/
  `failSeasonAttempt` are pure state transitions in that same loop
  (`:444-455`).

**Attempt lifecycle** (`season/attempt.ts:673-733`), all awaited in sequence:

1. `opened.store.writeSnapshot(...)` with `snapshotSessionGrid(session)` — the
   exact terminal state before scoring (`:686-690`).
2. `await failManagedRun(...)` (`:692-701`) **or** `await finishManagedRun(...)`
   (`:703-710`).
3. `await writeRunManifest(...)` (`:711-716`).
4. `await writeRunArchiveManifest(...)` (`:717-720`) — hashes the directory
   only after the manifest/result files exist.
5. `await opened.close()` then `closed = true` (`:721-722`).
6. Only then is `contentHash` recomputed with `archivePath`/`archiveDigest`
   (`:724-732`).

**Archive construction** (`persistence/archive.ts:137-223`): WAL is folded in
**before** any hashing (`:142-145`, `checkpointSqlite` at `:114-133`); `walk`
awaits each `readdir`/`lstat`/`hashFile` sequentially (`:168-206`); entries are
sorted by path before root hashing (`:146-156`); `writeRunArchiveManifest`
awaits `writeFileAtomic` after building the tree (`:212-223`).
`writeFileAtomic` does temp → write → fsync → close → rename
(`persistence/atomic-write.ts:14-40`); the exclusive variant uses `link` and
always removes the temp file (`:47-86`).

**Locks**: `createManagedRun` acquires the directory lock before opening the
store and releases it on either failure path (`run-manager.ts:64-103`); `close`
is idempotent and closes store before releasing the lock (`:104-120`). CLI read
paths use `withSingleRun`, which closes the store in `finally`
(`cli/with-single-run.ts:45-61`).

**Evidence appends**: `appendSeasonProgress` appends one JSONL line, fsyncs, and
closes (`season/progress.ts:36-56`); run-store transcript/ledger/event inserts
are transactional and awaited/synchronous in commit order
(`persistence/run-store.ts:617-708`, `snapshot-storage.ts` per
`lat.md/persistence-formats.md:47`).

## 4.2 Ordering gaps

1. **Swallowed close/lock release (Medium-Low).** In the harness recovery path,
   `await opened.close()` is wrapped in a bare `catch {}` that discards the
   error (`season/attempt.ts:764-768`). Because `close()` can throw from either
   `store.close()` or `lock.release()` (`run-manager.ts:105-119`), a failed
   release can leave `run.lock` behind while the attempt is reported as a clean
   `harness_error` — evidence and durable state disagree. This is the ordering
   counterpart of A-04; proposed fix is the same typed recovery record, possibly
   with an operator `forceReleaseRunLock` hint (`persistence/run-directory.ts:
   167`, per `lat.md/persistence-formats.md:17`).
2. **No new concurrency introduced by the fixes.** The double timeout wrapper
   (A-02) duplicates timers/listeners but does not reorder commits; all runs
   remain re-sorted before manifest assembly. Any fix must keep that invariant.

## 4.3 Do-not-regress list

`lat.md/provenance-integrity.md:25-29` and `lat.md/design-decisions.md#Hash
order` require frozen Night finance order, canonical system order, evidence
sorting, and archive roots. None of the proposed fixes touches these; A-01
changes only which manifest fields are hashed, not the order of any write.
