# Step 4 — Preserve ordering

Keep persistence commits, archive writes and evidence appends in the same sequence.

## Source-verified ordering

- `archive.ts:212-223` — `await buildRunArchive(...)` then `await writeFileAtomic(...)`; `buildRunArchive` folds the SQLite WAL before hashing and sorts entries by path (`archive.ts:145-190`, `lat.md/provenance-integrity.md:39`). No concurrent writer is introduced.
- `src/farmbench/persistence/run-directory.ts#acquireRunLock` (`:181` lock metadata with `new Date().toISOString()`) gives one exclusive writer per run; `lat.md/persistence-formats.md:21-27` documents PID/host checks and refusal to steal ownership.
- `src/farmbench/runner/session-commit.ts#commitSessionPhase` slices the transcript from `persistedTranscriptLength`, merges checkpoint ids by `Math.max`, then trims the in-memory tail (`lat.md/runner-internals.md:69`). `invokeBatch` rollback restores transcript length and truncates durable rows after the saved checkpoint (`session-snapshot.ts:136-159`), preserving memory/DB agreement.
- `season/orchestration.ts:395-407` allows parallel attempts but sorts `outcomes` by `runId` (`:408-414`) before manifest assembly and `sealManifestContentHashes` sorts again by `runId` (`lat.md/provenance-integrity.md:31`). Parallelism therefore cannot change which record lands in the final seal order.

## Runtime-probed

```
$ bun test tests/unit/providers/session-day-loop.test.ts tests/unit/season/concurrency.test.ts
  8 pass, 0 fail (5.35s)
$ bun test tests/unit/persistence/archive.test.ts tests/unit/season/manifest-seal.test.ts
  (not run separately — no claim made)
```

`bun run golden` and `bun run reference:check` both EXIT=0, consistent with unchanged commit/hash order.

## Verdict

No ordering change is proposed. Do not introduce `Promise.all` over persistence writes; the current sequential await chain is the ordering guarantee.
