# Step 4 — Preserve ordering of commits, archives, and evidence

Concurrency must not change which record lands first. This document traces the
ordering contracts through the multi-attempt scheduler and the persistence
chain. No code was changed.

## 4.1 Season scheduler: parallel execution, deterministic assembly

`season/orchestration.ts#orchestrateSeason` (`:177-484`) is the only place that
starts concurrent work:

1. Attempts are sorted by `runId` first (`:194-200`); `working` excludes resumed
   terminal attempts (`:201-208`).
2. `preflightModels` awaits preflight **sequentially** per model (`:491-540`),
   so preflight evidence order is stable.
3. `await Promise.all(Array.from({length: effectiveParallel}, async () => worker()))`
   (`:395-397`) runs at most `MAX_PARALLEL_RUNS_CAP` workers. Inside `worker()`,
   `nextIndex` is incremented synchronously before any `await` (`:323-325`), so
   attempt-to-worker assignment is stable; `acquireProvider` enforces the
   per-provider cap (`:331`, `:223-234`).
4. `outcomes.push(...)` happens in completion order, which is nondeterministic,
   **but** `outcomes.sort(...)` by `runId` at `:408-414` restores declaration
   order before any manifest is built. `manifests.sort(...)` repeats the sort at
   `:457-463`, and `medianNavByModel` reads the sorted `manifests` (`:476`,
   `:570-591`).
5. `writeSeasonManifest` is the single terminal write (`:464-472`), using
   `writeFileAtomicExclusive` (`season/manifests.ts:154-157`): an existing
   different manifest fails loudly rather than being overwritten.

Verdict: ordering is deliberately restored by sort after parallel collection —
the intended contract. No `Promise.race` is used to pick a "first" result, and
no commit order depends on timing.

## 4.2 Single-attempt persistence chain

`season/attempt.ts#executeAttemptInner` (`:358-709`) writes in this exact order
for a persisted attempt:

```
createManagedRun (dir + exclusive lock + store)   :407-420
runProviderDay loop (all tool effects + transcript) :471-512
store.writeSnapshot(terminal state)                :621-625
failManagedRun | finishManagedRun (score record)  :627-645
writeRunManifest                                    :646-651
writeRunArchiveManifest (hash + archive.json)      :652-655
opened.close() (close store, release lock)         :656-657
```

Each step is `await`ed before the next. The failure path (`:676-709`) repeats
the stop-point snapshot → fail → close order in guarded `try` blocks. Because
the archive is built after the score card and run manifest,
`persistence/archive.ts#buildRunArchive` (`:130-151`) sees a complete directory;
its `checkpointSqlite` step (`:107-126`, called at `:135`) folds the WAL in
before any file is hashed, and `TRANSIENT_FILES` excludes `run.sqlite-wal`,
`run.sqlite-shm`, and `run.lock` (`:37-41`, applied at `:163-169`).

## 4.3 Store-level atomicity (synchronous)

`persistence/run-store.ts` uses `db.transaction(...)` to keep day-log, snapshot,
ledger/event, task/memory, and transcript rows in one commit:
`createRun` (`:318-337`), `commitPhaseImpl` (`:1128-1157`),
`writeSnapshot` (`:481-486`), `truncateRunAfter` (`:553-563`).
`commitPhaseImpl` inserts the day log first (`:1142`), then the optional
snapshot (`:1145-1149`), then transcript rows (`:1150-1153`), then prunes
(`:1154`) — all inside one transaction, so readers never observe a partial
commit. `runner/session-commit.ts#commitSessionPhase` (`:61-94`) slices the
transcript at `persistedTranscriptLength` and advances the watermark only after
a successful commit (`:81-85`), so the current call's entry rides the next
commit (documented at `:54-59`).

## 4.4 File-level atomicity

`persistence/atomic-write.ts`:

- `writeFileAtomic` (`:14-40`): `open(temp,'wx')` → `writeFile` → `sync` →
  `close` → `rename`. Cleanup closes the handle and unlinks the temp file in
  `catch` (`:27-39`), preserving the original error.
- `writeFileAtomicExclusive` (`:47-86`): same sequence but `link(temp, path)`,
  returning `false` on `EEXIST` (`:62-70`) and always unlinking the temp file in
  `finally` (`:79-85`). This is what makes season-manifest writes non-clobbering.

`run-directory.ts#acquireRunLock` (`:176-199`) uses `open(lockPath,'wx')`, with a
single stale-lock reclaim attempt (`:151-164`) gated on same hostname and a
provably dead PID (`:136-144`); all fs operations are awaited.

## 4.5 Telemetry/evidence ordering

`providers/session.ts`:

- `pendingTurns` are buffered and flushed in batches of 32 (`recordTurn`
  `:389-430`, `flushTurns` `:371-388`); `result()` calls `flushTurns()` before
  returning (`:445`), so no bounded evidence is lost at outcome boundaries.
- `notify('started')` precedes the inference; `notify('completed')` is emitted
  only after a successful `invokeBatch` (`:601-609`, `:869-880`); failures emit
  `notify('failed')` first (`:701-711`, `:826-836`). This ordering is asserted by
  the code comment at `:869-870` and covered by offline provider tests.
- Telemetry store hooks are synchronous (`ProviderTelemetryStore`,
  `:131-148`) and every call is individually `try/caught` (`:611-622`,
  `:663-676`, `:680-694`, `:375-387`, `:431-440`). A telemetry failure becomes
  a bounded `telemetryErrors`/`observerErrors` entry via `dayEvidenceFields`
  (`:285-306`) and never changes the provider outcome.

## 4.6 Verdict

No ordering change is proposed. All persistence writes are awaited in sequence,
parallel work is re-sorted before assembly, and lock/archive chains exclude
transient files. The proposals in this audit (F-01…F-03) explicitly preserve
this sequence.
