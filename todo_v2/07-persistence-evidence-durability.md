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

- [ ] Tamper/WAL/crash/stale-lock tests green.
- [ ] Phase-commit cost scales with new records, not total history (measure
      early-phase vs late-phase commit latency; assert bounded ratio).
- [ ] Archive of an open/warm store imports with all committed rows present.
- [ ] Peak archive memory bounded (assert via a large fixture + limit tests).
- [ ] No `JSON.parse(...) as T` remains on persistence reads (grep clean).
- [ ] `bun run check` + `bun test` green; schema migration tested up from the
      previous version.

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

## Risks / notes

- Migration risk is the main risk: backfill `state_hash` over existing stores
  and test upgrade-from-previous-version explicitly.
- Lock reclaim across hosts/containers: reclaim only same-host PIDs; document
  the NFS/shared-volume behavior rather than guessing.
