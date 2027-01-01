---
lat:
  require-code-mention: true
---
# Persistence unit tests

Unit tests for run stores, manifests, atomic writes, archives, and grid snapshots.

## run archive

Verifies run archive: builds and verifies an archive manifest; exports and imports a checksum-verified portable bundle.

Covers [[tests/unit/persistence/archive.test.ts]] with 3 tests.

[[src/farmbench/persistence/archive.ts#buildRunArchive]] folds path/size/hash triples from every file into `rootHash` via [[src/farmbench/core/canonical.ts#canonicalHash]], while [[src/farmbench/persistence/archive.ts#verifyRunArchive]] and [[src/farmbench/persistence/archive.ts#verifyRunArchiveManifest]] re-hash on read, so a changed byte, an inflated size or a different `runId` fails verification. [[src/farmbench/persistence/archive.ts#exportRunBundle]] and [[src/farmbench/persistence/archive.ts#importRunBundle]] round-trip a gzip bundle with checksums intact and refuse an existing destination, preventing an import from silently overwriting prior evidence. The tamper case rewrites `state.json` inside the tar and must be rejected with `checksum mismatch`. See [[persistence-formats#Archives and bundles]] and [[provenance-integrity#Archive roots]].

## stored state hashes detect tampering

Verifies stored state hashes detect tampering: a modified state_json fails its stored hash on read; malformed persisted state fails structure validation.

Covers [[tests/unit/persistence/integrity.test.ts]] with 3 tests.

[[src/farmbench/persistence/run-store.ts#RunStore]] recomputes the stored `state_hash` on every [[src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow]] read, so an edited `state_json` fails with `STATE_HASH_MISMATCH` from [[src/farmbench/persistence/persisted-json.ts#PersistedDataError]] rather than being used as truth. A shape-valid row whose invariants are broken (negative cash, duplicate field ids) is rejected with `INVALID_PERSISTED_DATA`, and a truncated `{"clock":{}}` payload fails structure validation. The tampering is done directly in SQLite to prove the guard lives at the read boundary, not in the writer. See [[persistence-formats#Persisted JSON]] and [[persistence-formats#Snapshot storage module]].

## incremental phase commits

Verifies incremental phase commits: commits append only new ledger/event rows and track watermarks.

Covers [[tests/unit/persistence/integrity.test.ts]] with 1 test.

[[src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents]] appends only rows newer than the per-run watermark read by [[src/farmbench/persistence/snapshot-storage.ts#readWatermarks]], so re-committing an identical state is a no-op and one new posting adds exactly one ledger row. The watermarks in `run_meta` must equal the posting/event counts, which is what makes reflection retries idempotent instead of double-crediting the ledger. See [[persistence-formats#Snapshot storage module]] and [[scoring#NAV and outcomes]].

## archives are complete and bounded

Verifies archives are complete and bounded: archiving a warm store checkpoints WAL so no committed rows are lost; archive limits fail closed with an explicit error.

Covers [[tests/unit/persistence/integrity.test.ts]] with 2 tests.

[[src/farmbench/persistence/archive.ts#buildRunArchive]] checkpoints the SQLite WAL (`PRAGMA wal_checkpoint(TRUNCATE)`) before hashing, so a warm store's committed rows are present in the manifest and a cold re-archive has identical entries. [[src/farmbench/persistence/archive.ts#DEFAULT_ARCHIVE_LIMITS]] caps archives at 10,000 entries, 2 GiB per entry and 8 GiB total/compressed; exceeding them raises [[src/farmbench/persistence/archive.ts#ArchiveLimitError]] with code `ARCHIVE_TOO_LARGE` rather than silently truncating a bundle. This keeps a hostile or runaway artifact tree from being published as complete evidence. See [[persistence-formats#Archives and bundles]].

## locks reclaim only provably stale owners

Verifies locks reclaim only provably stale owners: dead same-host owner is reclaimed; live owner refuses.

Covers [[tests/unit/persistence/integrity.test.ts]] with 1 test.

[[src/farmbench/persistence/run-directory.ts#acquireRunLock]] reclaims a lock only when the recorded hostname matches this host and the PID is provably gone; a live owner's lock is refused with `already locked`. [[src/farmbench/persistence/run-directory.ts#forceReleaseRunLock]] is the explicit operator escape hatch that clears a stale claim. Without the host/PID check a concurrent writer could be stolen from, interleaving commits into one run directory. See [[persistence-formats#Run directories and locks]].

## atomic manifests and paged replay

Verifies atomic manifests and paged replay: manifest writes leave no temp files behind; replay cursor pages snapshots and seeks by tick.

Covers [[tests/unit/persistence/integrity.test.ts]] with 2 tests.

[[src/farmbench/persistence/run-manifest.ts#writeRunManifest]] writes through `writeFileAtomic`, and the test asserts no `.tmp` files survive and `manifest.json` is present, so a verifier can never see half-written JSON. [[src/farmbench/runner/replay-cursor.ts#openReplayCursor]] pages snapshot frames by `offset`/`limit` and seeks by tick, letting replay inspect a window without loading the whole history. See [[persistence-formats#Atomic writes]] and [[cli-and-operations#Replay and reporting]].

## run directories

Verifies run directories: encodes provider-controlled identifiers into safe path segments; prevents concurrent writers and reopens without replacing existing data.

Covers [[tests/unit/persistence/run-directory.test.ts]] with 2 tests.

[[src/farmbench/persistence/run-directory.ts#runDirectoryPath]] encodes provider-controlled ids (model key `../../model:name`, run id `run/1`) into safe segments so a malicious id cannot escape the `runs/` tree. [[src/farmbench/persistence/run-directory.ts#createRunDirectory]] is idempotent for the same identity and [[src/farmbench/persistence/run-directory.ts#acquireRunLock]] blocks a second writer, so reopening cannot replace existing run data. The double-release and reopen checks guard lock handle lifecycle as well as path safety. See [[persistence-formats#Run directories and locks]].

## run manager

Verifies run manager: creates, inspects, finishes, and marks failed runs; managed-run close is repeatable and finishManagedRun carries usage evidence onto the result card.

Covers [[tests/unit/persistence/run-manager.test.ts]] with 4 tests.

[[src/farmbench/persistence/run-manager.ts#createManagedRun]] acquires a lock and opens a writable store, while [[src/farmbench/persistence/run-manager.ts#inspectRun]] opens read-only so an inspector cannot mutate status. [[src/farmbench/persistence/run-manager.ts#finishManagedRun]], [[src/farmbench/persistence/run-manager.ts#failManagedRun]] and [[src/farmbench/persistence/run-manager.ts#reconcileManagedRunResult]] write status/score cards idempotently (a repeated finish returns the same card) and a deleted card can be rebuilt from the store. The close test pins repeatable store/lock cleanup, the usage-evidence case pins that token counts are carried onto the result card, and the failure case pins `agent_failure` plus a retained incomplete inference request. See [[persistence-formats#Run lifecycle helpers]] and [[scoring#Failure attribution]].

## run manifest

Verifies run manifest: verifies an untampered run and fails on tampering.

Covers [[tests/unit/persistence/run-manifest.test.ts]] with 1 test.

[[src/farmbench/persistence/run-manifest.ts#writeRunManifest]] stores the canonical `state_hash`, `catalogHash`, run id and run-mode provenance; [[src/farmbench/persistence/run-manifest.ts#verifyRunManifest]] recomputes them on read. Changing the state, the expected run id or the catalog hash makes verification return `false`, so a manifest cannot be replayed against a different run or a tampered state. See [[persistence-formats#Persisted JSON]] and [[persistence-formats#Atomic writes]].

## run store persistence

Verifies run store persistence: migrates an unversioned store and backfills normalized snapshot rows; migrates schema versions 1, 2, and 4 and backfills each snapshot.

Covers [[tests/unit/persistence/run-store.test.ts]] with 11 tests.

[[src/farmbench/persistence/migrations.ts#MIGRATIONS]] is applied forward-only by [[src/farmbench/persistence/run-store.ts#openRunStore]] to `user_version` 10: versions 1/2/4 fixtures are migrated and normalized task/memory rows backfilled, a version-999 database is rejected as `newer than supported schema`, and read-only access refuses to migrate an old store. Retention is capped by `snapshotRetention`, but [[src/farmbench/persistence/snapshot-storage.ts#readSnapshotImpl]] keeps the immutable `run_opening` so [[src/farmbench/engine/scoring.ts#computeNav]] can still score the true opening after older snapshots are pruned. The grid, phase-commit rollback, crash-recovery and WAL cases pin that committed rows survive a kill and that `journal_mode = wal` with `synchronous = 2`. See [[persistence-formats#Migrations module]] and [[persistence-formats#Grid snapshots]].

## transcript evidence

Verifies transcript evidence: commitPhase persists the transcript slice atomically; reopening reproduces it; checkpoint and truncate roll back day-logs, snapshots, tasks, and transcript.

Covers [[tests/unit/persistence/transcript-evidence.test.ts]] with 3 tests.

[[src/farmbench/persistence/run-store.ts#RunStore]] commits the transcript slice atomically with the phase's day log, snapshot, tasks and memory, and a reopened store reproduces the same `seq`-ordered entries; a partial commit would lose the agent's tool-call history. The same interface exposes checkpoint/truncate so a rolled-back attempt removes day logs, snapshots, tasks and transcript together, preventing orphan evidence from a discarded attempt. The `scoreRunAtStop` case pins that both NAV bases are persisted and re-readable. See [[persistence-formats#Snapshot storage module]] and [[scoring#NAV and outcomes]].

## verify_run_bundle entrypoint

Verifies verify_run_bundle entrypoint: returns the manifest for an untampered portable bundle; rejects a bundle whose manifest fails root-hash validation.

Covers [[tests/unit/persistence/verify-bundle.test.ts]] with 2 tests.

[[src/farmbench/persistence/archive.ts#verifyRunBundle]] validates a portable bundle's checksums and root hash without extracting it or importing a run store, so the `verify-run` CLI can certify evidence off-machine. A rewritten `archive.json` rootHash must be rejected, closing the path where an attacker edits the manifest along with the files. See [[persistence-formats#Archives and bundles]] and [[cli-and-operations#Archive and verification commands]].

## persisted JSON boundary rejections

Verifies that malformed persisted score, tool-call, and outcome artifacts fail with typed `INVALID_PERSISTED_DATA` errors instead of leaking partial state.

Covers [[tests/unit/persistence/persisted-json-boundaries.test.ts]] with 9 tests.

[[src/farmbench/persistence/persisted-json.ts#decodeJsonArtifact]], [[src/farmbench/persistence/persisted-json.ts#parsePersistedScore]], [[src/farmbench/persistence/persisted-json.ts#parsePersistedToolCalls]] and [[src/farmbench/persistence/persisted-json.ts#parsePersistedOutcome]] narrow untrusted JSON into typed values and wrap failures as [[src/farmbench/persistence/persisted-json.ts#PersistedDataError]] with code `INVALID_PERSISTED_DATA`. `parsePersistedScore` enforces safe-integer totals and `profitCents === terminal.total - opening.total`, so a tampered score cannot be loaded with inconsistent profit; `parsePersistedOutcome` accepts only the five published outcomes. Happy-path cases assert the exact same object/array is returned, keeping validation allocation-free on the hot read path. See [[persistence-formats#Persisted JSON]] and [[error-model#Validation boundaries]].

## migration verification

Verifies the forward-only migration path and its row evidence.

The shipped list is contiguous, duplicated or skipped versions are rejected, legacy stores migrate from every schema version with complete row evidence, NULL row hashes fail closed as mismatches, and a future-version store is rejected before any pragma mutates it.

Covers [[tests/unit/persistence/migration-verification.test.ts]] with 7 tests.

The migration table integrity and legacy-store cases run in [[tests/unit/persistence/migration-verification.test.ts]].

Defined in [[src/farmbench/persistence/migrations.ts#MIGRATIONS]].

## P0 persistence invariants

Verifies P0 persistence invariants: retries deduplicate snapshot and timeline ids while keeping the final tick row as the authoritative replay state.

Covers [[tests/unit/p0-canonical-persistence.test.ts]].

[[src/farmbench/persistence/run-store.ts#RunStore]] commit retries reuse the same snapshot id via content-addressed inserts, so a retried tick cannot create duplicate snapshot/timeline rows and the final tick row remains the authoritative replay state. [[src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow]] recomputes per-row ledger digests, so editing a posting memo in SQLite is caught as `ROW_HASH_MISMATCH` at read. These are the v10 dedup/row-hash guarantees from [[persistence-formats#Migrations module]] applied to real retry and tamper flows. See [[persistence-formats#Snapshot storage module]].

## post-commit immutability

Verifies that committed ledger postings and events cannot be rewritten below the append watermark, that snapshot/ledger disagreement fails reconciliation, and that `verify-run` and `get_commit_integrity` surface the tamper evidence.

Covers [[tests/unit/persistence/integrity.test.ts]] with the post-commit immutability cases.

[[src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents]] re-verifies the committed prefix against the stored rows when an append is at or above the watermark, so an in-place edit throws `ROW_HASH_MISMATCH` for both ledger postings and events. [[src/farmbench/persistence/snapshot-storage.ts#assertSnapshotMatchesNormalizedRows]] catches a snapshot frame that disagrees with the normalized rows even when each row hash is valid, and [[src/farmbench/persistence/run-store.ts#RunStore]] calls it from `readSnapshotStates`, `readSnapshotImpl` and `readOpeningStateImpl`. [[src/farmbench/cli/commands/verify-run.ts#runVerifyRun]] recomputes ledger/event row hashes and snapshot states, and the read-only `get_commit_integrity` tool returns per-row `verified` summaries with the state-hash crosswalk. See [[persistence-formats#Snapshot storage module]] and [[tool-catalog#Tool catalog#Observation and memory]].
