# Stage 2 — Run directories and locks

## Documented contract

`lat.md/persistence-formats.md#Run directories and locks` says `createRunDirectory` provisions storage, `runDirectoryPath`/`runResultFilePath` safe-encode every external id (`safeSegment`: `~` + `encodeURIComponent`, reject >180 chars/empty/`..`) and check containment, `acquireRunLock` prevents concurrent writers, reclaims only a same-host dead-PID lock (legacy hostless locks never auto-reclaimed), `release` refuses if contents changed, and `forceReleaseRunLock` is the escape hatch.

## What works

- `src/farmbench/persistence/run-directory.ts#runDirectoryPath` / `runResultFilePath` encode each segment and verify the resolved path stays under `runs/`/`results/`.
- `acquireRunLock` writes pid/acquiredAt/token/hostname with mode 0600, retries once with `reclaimStaleLock` (compare-and-unlink via hard link, re-read), and `release` rejects when the lock file contents changed.
- `forceReleaseRunLock` unlinks the lock ignoring ENOENT.
- Probe (`/tmp/persistence-probe.ts`):
  - identity `{provider:'openrouter', modelKey:'../../escape', runId:'r/1'}` → segments `~openrouter`, `~..%2F..%2Fescape`, `~r%2F1`, contained under `runs/`
  - second `acquireRunLock` on a held lock → `Run is already locked: …`
  - `forceReleaseRunLock` then `release()` on the stale handle → `ENOENT` (ownership check fails, no silent delete of another owner)
- Test: `tests/unit/persistence/run-directory.test.ts` passes (safe segments, lock contention, reopen without replacing data).

## Broken or missing

- No defect found.

## Fix

- None required.
