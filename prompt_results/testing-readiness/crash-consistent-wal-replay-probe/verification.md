# Verification

## Evidence setup

- Seed: 1 (suggested by the brief). Ruleset: current (`realism_v1`).
  Opening scenario: canonical standard opening. Horizon: 365 days.
- Runtime: **not re-probed**. No `bun test`, no check chain, no model provider,
  no process kill. Evidence class: `source-verified` only.
- No file outside this target folder was modified.

## What was verified (source)

- Durability configuration: `run-store.ts:303-311` (`journal_mode = WAL` 308,
  `synchronous = FULL` 309, `busy_timeout` 304).
- One-transaction phase commit and snapshot cadence:
  `run-store.ts#commitPhaseImpl:1179-1211`.
- Day-log dedupe: `run-store.ts#appendDayLogImpl:1214-1237`.
- Snapshot dedupe and canonical hash pairing:
  `snapshot-storage.ts#writeSnapshotImpl:62-107`.
- Watermark append, rollback rescan and payload-equality guard:
  `snapshot-storage.ts#persistLedgerAndEvents:142-230`.
- Row-hash verification on read: `snapshot-storage.ts#parseHashedRow:233-248`,
  `readLedgerRows:267-274`, `readEventRows:277-284`.
- Stored state-hash verification: `snapshot-storage.ts#parseSnapshotRow:328-350`.
- Opening state immutability and v8 backfill: `run-store.ts:328-347`,
  `904-930`, `937-969`.
- Manifest write/verify: `run-manifest.ts#writeRunManifest:53-74`,
  `#verifyRunManifest:77-135`.
- Archive root, WAL checkpoint, bundle verify/import: `archive.ts:114-158`,
  `226-257`, `304-376`.
- Run lock and stale-lock reclaim: `run-directory.ts:212-225`, `237-315`.
- Migration table set (no per-Night intent table): `migrations.ts:12-205`.
- Resume path and hash comparison: `cli/commands/replay.ts:189-287`.
- Hash families: `core/canonical.ts#canonicalHash:56-64` vs
  `#sha256HexUtf8:79-81`; snapshot stores the latter
  (`snapshot-storage.ts:72-73`).
- Season resume/re-execute: `season/orchestration.ts:204-211`, `312-323`;
  `season/attempt.ts:436-449`; `season/progress.ts:48-104`, `111-175`.

## What was not verified

- No process kill or reopen was performed; all "what happens after a crash"
  statements are derived from transaction boundaries and the code that reads
  the store back.
- No double-post was observed empirically; the exactly-once claim rests on the
  content-addressed insert plus watermark logic.
- Power-loss durability of directory renames (LOW-1) and a busy WAL checkpoint
  (LOW-2) were not exercised.

## Existing test coverage consulted (read-only, not run)

- `tests/unit/persistence/run-store.test.ts:629` - reopen recovers the last
  snapshot and reports an incomplete inference request.
- `tests/unit/persistence/run-store.test.ts:687` - SIGKILL child process, reopen,
  score the stop point.
- `tests/unit/persistence/integrity.test.ts:184` - incremental phase commits and
  watermarks.
- `tests/unit/persistence/integrity.test.ts:246` - archive checkpoints WAL.
- `tests/unit/persistence/integrity.test.ts:314` - stale-lock reclaim.
- `tests/unit/persistence/integrity.test.ts:352` - atomic manifests, paged replay.
- `tests/unit/persistence/run-manifest.test.ts`, `archive.test.ts`,
  `run-manager.test.ts`, `run-directory.test.ts` - the same surfaces.

These tests corroborate the intended behaviour but were not executed for this
audit, so they are not runtime evidence.

## Search queries used

- `rg -n "journal|replay|recover|watermark|checkpoint|truncate|transaction" src/farmbench/persistence`
- `rg -n "commitSessionPhase|advanceSessionPhase|persistReflectionResolution" src/farmbench/runner`
- `rg -n "listIncompleteInferenceRequests|beginInferenceRequest|finishInferenceRequest" src`
- `rg -n "resume|readResumableManifests|progress" src/farmbench/season`
- `rg -n "Math.random|Date.now|new Date" src/farmbench/engine`
- `rg -n "canonicalHash|sha256HexUtf8|stateHash" src/farmbench/core src/farmbench/engine/facade.ts src/farmbench/persistence`

## Evidence summary

Crash *consistency* and exactly-once *row* posting are source-verified. The
per-Night-pass journal replay is absent, the replay-resume equality check is
broken across hash families, and season resume cannot reopen a killed attempt.
Verdict: **Partially functional** - Medium 4, Low 5.
