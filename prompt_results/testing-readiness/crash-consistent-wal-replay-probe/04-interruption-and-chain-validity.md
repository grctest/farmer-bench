# IP-4: chain validity after recovery (state, row hashes, manifest, archive, grid)

Objective 4 (chain validity).

## Interruption point

The process dies at any point between the last phase commit and the final
seal (`writeRunManifest` / `writeRunArchiveManifest`), or an operator reads the
run back afterwards.

## What the design intends

`lat.md/provenance-integrity.md` (Snapshot integrity): "Snapshots store a state
hash and re-verify it on every read." (Archive roots): "Archives hash the
artifact tree so export, import, and verify share one root." `lat.md/
persistence.md`: "Verification happens on read, not on write alone".

## The chain, as implemented

1. Snapshot state hash: written by `writeSnapshotImpl` as
   `sha256HexUtf8(canonicalStringify(state))` (`snapshot-storage.ts:72-73`),
   re-derived on read by `parseSnapshotRow` (328-350) -> `STATE_HASH_MISMATCH`.
2. Opening state: `run_opening` written once in `createRun`'s transaction
   (`run-store.ts:328-347`, `writeOpeningImpl` 904-915) and never rewritten;
   scoring refuses to invent a replacement (`scoreRunAtStop`, 415-422).
3. Per-row ledger/event hashes: `parseHashedRow` (`snapshot-storage.ts:233-248`)
   -> `ROW_HASH_MISMATCH`; null digests mark legacy unverified rows.
4. Grid truth: `readLatestGridSnapshots` (`src/farmbench/persistence/grid-snapshots.ts:86-114`)
   verifies each `record_hash`; `restoreGridSnapshotsForReplay` (228-267)
   additionally verifies `checksumV2` after delta overlay.
5. Manifest: `writeRunManifest` stores `canonicalHash(state)` plus catalog hash
   and run-mode provenance (`run-manifest.ts:53-74`); `verifyRunManifest`
   (77-135) re-derives and returns false for absent/malformed manifests while
   surfacing I/O errors (122-133).
6. Archive: `buildRunArchive` (`archive.ts:137-158`) folds path/size/hash
   entries into `canonicalHash({runId, entries})`; `verifyRunArchive` (250-257)
   rebuilds and compares; `verifyRunBundle` (304-326) and `importRunBundle`
   (329-376) verify bundled bytes before use.

## Source-derived state changes after recovery

- A torn phase commit cannot exist (IP-2), so the snapshot chain is a prefix of
  real commits; each row re-verifies on read.
- A manifest missing because of a crash before the seal makes
  `verifyRunManifest` return `false`; it does not repair itself. `archive-run`
  can rewrite both manifest and archive, but only for a scored run
  (`src/farmbench/cli/commands/archive-run.ts:17-32`).
- Grid records are attached to the newest snapshot id
  (`grid-snapshots.ts:117-130`); on replay only the newest grid is restored
  (`readLatestGridSnapshots`), which matches the newest frame.

## Rejection codes

- `STATE_HASH_MISMATCH`, `ROW_HASH_MISMATCH`, `INVALID_PERSISTED_DATA`
  (`persisted-json.ts:15-32`).
- `ARCHIVE_TOO_LARGE` (`archive.ts:63-78`) when limits are exceeded.
- `verify-run` exits 1 with "Run archive or state manifest verification
  failed." (`src/farmbench/cli/commands/verify-run.ts:38-44`).

## Score effects

Scoring reads the verified opening and terminal snapshots only; a broken chain
raises instead of returning a number (`parsePersistedScore`,
`persisted-json.ts:200-235`). A crash before the manifest/seal does not corrupt
a score that was already committed - but it can leave a scored run unsealed.

## Weak links found

- `checkpointSqlite` ignores the busy result of `wal_checkpoint(TRUNCATE)`
  (`archive.ts:114-133`, checkpoint at 127): an archive built while another
  connection is open can silently omit committed rows that still live in the
  WAL, and it still verifies against its own tree. **LOW-2**.
- `verifyRunArchiveManifest` is not read-only: it checkpoints (writes) the
  database it verifies, and fails on a read-only copy. Same location.
- The manifest is written outside the SQLite transaction and is never repaired
  automatically; a crash between score and seal leaves an unsealed run.
  Described under MED-1/MED-3 in [findings-and-fixes.md](findings-and-fixes.md).

Runtime behavior not re-probed.
