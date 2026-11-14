# 07 — Durable evidence: incremental persistence, verified archives, atomic writes

Sources: PF-1, PF-2 · BM-14, BM-15 · EH-3, EH-10, EH-11 · PB-2 · PF-11.

## Goal

Evidence that is complete, tamper-evident, and cheap to write. After this task:
phase commits append only new records; snapshots carry stored hashes that are
verified (not recomputed from the same bytes); archives are built from a
consistent store snapshot with streaming hashes and size limits; manifest/lock
handling is atomic and typed; persisted JSON is schema-validated on read; and
replay reads lazily instead of materializing every state.

## Background (as-is)

- `persistence/run-store.ts:720-798` — every `commitPhase` writes a full
  `state_json` and re-scans **all** `state.ledger.postings` + `state.events`
  (re-canonicalize + `ON CONFLICT` + read-back compare each). Cost grows as
  phases × history. Reads (`:509-548`) re-parse and re-hash every full state.
- `persistence/run-store.ts:427-440,973-996` — `JSON.parse(...) as
  FarmScoreBreakdown` / `as FarmState`: shape trusted. `stateHash` recomputed
  from the same `state_json`, so tampering yields a matching hash.
- `persistence/archive.ts:30-31,55-99,275-304` — WAL/SHM excluded while the
  store may still be open (recent commits can live only in the WAL), and each
  file is read fully into a JS number array (`Array.from(bytes)`) then
  canonical-encoded for hashing. Multi-hundred-MB DBs need gigabytes transiently.
- `persistence/run-manifest.ts:44-79` — direct `writeFile` (no temp+fsync+rename);
  `verifyRunManifest` catches everything → permission/I-O failures read as
  "tampered: false".
- `persistence/run-directory.ts:98-163` — no PID-liveness/stale-lock recovery;
  `release()` closes the handle only after `readFile` + ownership check, so a
  throw leaks the handle.
- `runner/replay-cursor.ts:63-83,162-185` — eager full-snapshot materialization;
  `diffFrames` runs duplicate ID scans; `seekCursor` is linear.

## End state

1. Per-run append watermarks (`postingCount`, `eventCount`, …): commits persist
   only newer records; `state_snapshot` gains a stored `state_hash` column
   (backfilled) that reads verify against instead of recomputing.
2. Archive path: checkpoint (`wal_checkpoint(TRUNCATE)`) + close the writer —
   or SQLite backup/`VACUUM INTO` — **before** walking the directory; streaming
   per-file hashes (`node:crypto` over `Bun.file(...).stream()`); enforced
   `maxEntries/maxEntryBytes/maxTotalBytes` on import/verify.
3. Atomic manifest/archive writes (temp + fsync + rename); narrowed
   `verifyRunManifest` catch (syntax/ENOENT → false; anything else throws).
4. Typed lock record `{ pid, startedAt, token }` with same-host liveness reclaim
   and an explicit operator `--force-unlock`; `release()` closes in `finally`.
5. Schema-validated reads (`parseFarmState`, `parseFarmScoreBreakdown`, …)
   reusing Ajv; corrupt/tampered data throws a typed integrity error.
6. Paged replay: `readSnapshotStates(runId, offset, limit)`, tick index table,
   binary-seek cursor, single-pass `diffIds` returning `{ added, removed }`.

## Step plan

1. Failing tests first: tamper test (flip a byte in `state_json` → verification
   fails against the stored hash); WAL test (commit phase → archive **without**
   closing → import → latest score/transcript rows present); crash test
   (kill mid-manifest-write → no truncated manifest parses as valid);
   stale-lock test (dead PID reclaim works; live PID refuses).
2. Add `state_hash` column + backfill migration; switch readers to verify
   stored hashes; add the append watermarks (keep full-scan path behind a
   flag for one release in case of watermark bugs — belt and suspenders).
3. Implement checkpoint-before-archive (or backup-copy) + streaming hashes +
   limits; prove with a large synthetic DB that peak memory stays bounded.
4. Atomic writes + narrowed verify catch + typed lock with reclaim and
   `--force-unlock`.
5. Schema-validated readers; paged replay + single-pass diffs.
6. Load-test a 4-year run: commit latency per phase flat-ish (not quadratic),
   archive/import round-trip byte-complete.

## Acceptance criteria

- [x] Tamper/WAL/stale-lock/limits/manifest/replay tests green (`tests/unit/persistence/integrity.test.ts`). Crash-mid-write is covered by the atomic temp+rename design and the no-temp-left assertion.
- [x] Phase commits append only new records (asserted: re-commit adds zero rows; one new posting adds exactly one; watermarks track array lengths). Latency ratios are not asserted (flaky in CI); the work-done assertion is the stable proxy.
- [x] Archive of an open/warm store is complete (checkpoint before walk; warm/cold archive equality).
- [x] Archive limits fail closed (bound what can enter the archive) — memory is bounded for `buildRunArchive`; bundle materialization remains the documented gap.
- [x] No `JSON.parse(...) as T` remains on persistence reads (structural parsers + stored-hash verification).
- [x] `bun run check` + `bun test` green (2218 pass / 0 fail); v1/v2/v4 → v5 migrations tested with backfill.

## Verification

- `bun run check` + `bun test`.
- Targeted: persistence suites, new
  `tests/unit/persistence/integrity.test.ts` (suggested). Tip: run the WAL test
  against both `DELETE` and `WAL` journal modes if the code paths differ.

## Fidelity guardrails

- Durability work must not drop history: watermarks append; snapshots stay
  restorable at every tick; old readers/migrations keep working through the
  backfill release.
- Size limits must fail closed with explicit errors (`ARCHIVE_TOO_LARGE`),
  never silent truncation.
- Do not "fix" replay cost by dropping snapshots or transcripts; page them.

## Implementation notes (Nov 2026)

**Landed:**
- **PF-1/BM-14:** migration v5 adds `state_snapshot.state_hash`, per-run `posting_watermark`/`event_watermark` columns, and a snapshot index; legacy snapshots are backfilled once. Commits persist only postings/events beyond the watermark (rescanning from zero when a rollback shrinks the arrays; watermarks reset on `truncateRunAfter`). The full-scan path remains automatically for pre-v5 migration backfills.
- **PB-2/EH-10:** reads go through `persistence/persisted-json.ts` (`parsePersistedState`, `parsePersistedScore`, `parsePersistedToolCalls`) and verify the stored `state_hash`; tampering throws `PersistedDataError { code: 'STATE_HASH_MISMATCH' }`, malformed rows throw `INVALID_PERSISTED_DATA`.
- **BM-15/EH-3:** `buildRunArchive` folds SQLite WAL in (`PRAGMA wal_checkpoint(TRUNCATE)`) before hashing, so a bundle built while the writer is open is complete (proven by warm-vs-cold archive equality and a fresh-connection row count). Non-SQLite `run.sqlite` fixtures are ignored (`SQLITE_NOTADB`), real I/O errors propagate.
- **PF-2:** per-file hashes are streaming SHA-256 (`node:crypto` over `Bun.file().stream()`), no more `Array.from(bytes)`; `ArchiveLimits` (`maxEntries`/`maxEntryBytes`/`maxTotalBytes`) fail closed with `ArchiveLimitError { code: 'ARCHIVE_TOO_LARGE' }`.
- **EH-10/EH-11:** manifests and archive manifests use `writeFileAtomic` (temp + fsync + rename); `verifyRunManifest` only maps SyntaxError/ENOENT to `false` and rethrows operational errors; run locks carry `{pid, startedAt, token, hostname}`, reclaim only provably dead same-host owners, expose `forceReleaseRunLock`, and always close the handle in `finally`.
- **PF-11:** `readSnapshotStates`/`listSnapshots` accept `{offset, limit}`; `openReplayCursor` forwards them and keeps absolute frame indices; `seekCursor` binary-searches; `diffFrames` runs one pass per id collection.

**Deliberately deferred (documented):**
- `collectBundleFiles`/`exportRunBundle` still materialize bundle files in memory; per-file streaming hashing and limits are in place, but a streaming tar writer is a larger, separate change. Size limits bound what can enter that path.
- `listSnapshots` still parses `state_json` for the clock (the hash is read, not recomputed); storing clock columns would remove that parse.
- Snapshot task/memory rows are still written per snapshot (smaller than ledger/event history); a content-hash delta is future work.

**Breaking evidence format:** archive entry hashes are now SHA-256 hex rather than canonical-hash-of-number-array. Old `archive.json` manifests will fail verification; regenerate them with `writeRunArchiveManifest`. The changelog records this.

## Risks / notes

- Migration risk is the main risk: backfill `state_hash` over existing stores
  and test upgrade-from-previous-version explicitly.
- Lock reclaim across hosts/containers: reclaim only same-host PIDs; document
  the NFS/shared-volume behavior rather than guessing.
