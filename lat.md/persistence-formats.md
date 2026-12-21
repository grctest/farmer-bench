# Persistence formats

Atomic writes, exclusive run directories, validated JSON, and hashed archives keep evidence durable and portable.

Persistence must never silently accept corrupted data, so every read re-validates and re-hashes. See [[persistence#Run store]] for the SQLite schema and [[testing#Golden runs]] for identity checks.

Reads never cast `JSON.parse` results straight to state types: [[src/farmbench/persistence/persisted-json.ts#decodeJsonArtifact]] wraps syntax failures in a typed error, and every stored hash is recomputed from the canonical string before a row is trusted. Archive bundles are size-capped and path-checked before extraction. The directory and lock rules below are what make concurrent writers fail loudly instead of interleaving.

The layer boundary matters: the store facade owns transactions, these helpers own row mechanics, and `persisted-json.ts` owns shape narrowing. A new persisted field therefore needs a column in [[src/farmbench/persistence/migrations.ts#MIGRATIONS]], a check in [[src/farmbench/persistence/persisted-json.ts#parsePersistedState]] and a hash path through [[src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl]], or verification will reject it. Read-only handles share these parsers with writers, which is why a corrupt row fails identically during replay and during verification.

## Atomic writes

Files are written to a temporary path and renamed so readers never see partial data.

[[src/farmbench/persistence/atomic-write.ts#writeFileAtomic]] performs replace-on-rename, and [[src/farmbench/persistence/atomic-write.ts#writeFileAtomicExclusive]] fails if the target already exists. This is the primitive behind manifests and archives.

Both helpers create a `.<uuid>.tmp` file in the destination directory with mode 0600, write and `fsync` it, then `rename`; a rename is atomic within one filesystem, so a crash leaves either the previous complete file or the new one. The exclusive variant uses `link` instead of `rename`, returning false on `EEXIST` so two writers cannot both claim a manifest, and removes the temp in `finally`. This is why a manifest or `archive.json` can never expose half-written JSON to a verifier.

Both helpers rethrow the original error after cleanup, preserving the cause instead of masking a write failure with a cleanup failure; the exclusive variant's `finally` removes its temp even on `EEXIST`. A failed exclusive claim is a normal `false`, not an exception, so a caller can probe for an existing manifest without treating contention as corruption.

## Run directories and locks

Each run owns a directory with an exclusive lock and predictable result paths.

[[src/farmbench/persistence/run-directory.ts#RunIdentity]] identifies a run, and [[src/farmbench/persistence/run-directory.ts#createRunDirectory]] provisions storage. [[src/farmbench/persistence/run-directory.ts#acquireRunLock]] prevents concurrent writers, with [[src/farmbench/persistence/run-directory.ts#runDirectoryPath]] and [[src/farmbench/persistence/run-directory.ts#resultsDirectoryPath]] giving canonical locations; it reclaims a lock only when the host matches and the recorded PID is provably dead, and [[src/farmbench/persistence/run-directory.ts#forceReleaseRunLock]] is the operator escape hatch.

[[src/farmbench/persistence/run-directory.ts#runResultFilePath]] resolves a result into `<dataDir>/results/<provider>/<model>/<runId>.json`. Every external id goes through `safeSegment`, which prefixes `~` to `encodeURIComponent(value)` and rejects segments over 180 characters or empty values; the path helpers then verify the resolved path stays under `runs/` or `results/`, throwing on `..` traversal or absolute escapes. A lock file records pid, acquisition time, a UUID token and hostname; acquisition tries twice, reclaiming only a same-host lock whose PID is gone (`ESRCH`) — legacy hostless locks are never auto-reclaimed. Reclaim is now a compare-and-unlink: it hard-links the exact lock inode, re-reads the claimed copy to confirm it is unchanged, then unlinks the name, so a live lock swapped in between check and removal cannot be deleted. `release` refuses if the file contents changed under it, so a second writer cannot silently steal ownership, and a managed run keeps its lock until `store.close()` succeeds.

## Persisted JSON

Persisted payloads are parsed and validated before use, never trusted by shape.

[[src/farmbench/persistence/persisted-json.ts#PersistedDataError]] signals tamper or schema failure, and [[src/farmbench/persistence/persisted-json.ts#decodeJsonArtifact]] decodes bounded artifacts. [[src/farmbench/persistence/persisted-json.ts#parsePersistedState]] and [[src/farmbench/persistence/persisted-json.ts#parsePersistedScore]] re-validate on read. Enums and arrays are narrowed by [[src/farmbench/persistence/persisted-json.ts#parsePersistedOutcome]] and [[src/farmbench/persistence/persisted-json.ts#parsePersistedToolCalls]].

`PersistedDataError` carries `INVALID_PERSISTED_DATA`, `STATE_HASH_MISMATCH` or `ROW_HASH_MISMATCH`. `parsePersistedState` checks the load-bearing shape — clock `ticks`/`yearIndex`/`day`, a phase restricted to morning/afternoon/evening/night, `finance.cashCents`, `ledger.postings`, `land.parcels`, `machinery.machines` and the other arrays — without duplicating the whole engine schema; tamper detection is the stored `state_hash`, and a NULL hash now fails closed instead of being replaced by the recomputed digest (v5/v10 backfill every row). `parsePersistedScore` requires safe-integer totals and enforces `profitCents === terminal.total - opening.total`; `parsePersistedOutcome` fails closed on any string outside the published outcome enum.

Snapshot readers also apply [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]], including [[src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState]], which rejects non-boolean run-configuration feature flags before they can alter engine behavior.

[[src/farmbench/persistence/persisted-json.ts#parsePersistedToolCalls]] rejects any non-string entry, keeping transcript evidence safe to render, and `parsePersistedState` treats `memory`, `extendedSystems` and `coop` as optional so older snapshots still load. The guards deliberately check only load-bearing fields: a full engine schema would duplicate `FarmState` and drift from it. `decodeJsonArtifact` takes a human-readable label so the error names the exact artifact that failed.

## Archives and bundles

Archives hash the artifact tree; bundles add export, verify, and import for sharing.

[[src/farmbench/persistence/archive.ts#buildRunArchive]] builds the tree and [[src/farmbench/persistence/archive.ts#DEFAULT_ARCHIVE_LIMITS]] bounds size. [[src/farmbench/persistence/archive.ts#verifyRunArchive]] re-hashes, and [[src/farmbench/persistence/archive.ts#exportRunBundle]], [[src/farmbench/persistence/archive.ts#verifyRunBundle]], and [[src/farmbench/persistence/archive.ts#importRunBundle]] move runs between machines. Bundles materialize bounded bytes rather than lazy `BunFile` values (which can archive empty files), and `run.lock` is excluded from archive manifests so releasing a lock cannot invalidate verification.

`buildRunArchive` first folds the SQLite WAL back into `run.sqlite` so committed rows are present, then skips `archive.json`, `run.sqlite-wal`, `run.sqlite-shm` and `run.lock`, sorts entries by path and folds path/size/hash triples into `rootHash`. The limits are 10,000 entries, 2 GiB per entry, 8 GiB total and 8 GiB compressed bundle; exceeding them raises [[src/farmbench/persistence/archive.ts#ArchiveLimitError]] with code `ARCHIVE_TOO_LARGE`. `verifyRunBundle` checks declared sizes and the decompressed entries' lazy `File` metadata before reading or hashing any content, rejects traversal or non-relative paths and verifies each file's SHA-256; `importRunBundle` bounds the same metadata, hashes and writes the exact bytes per entry with no verify-then-re-read window, rejects non-regular entries, and only then renames staging into place. See [[provenance-integrity#Archive roots]].

## Grid snapshots

Realism grid rasters persist beside state snapshots so replay restores exact truth.

[[src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots]] writes records bound to a snapshot, and [[src/farmbench/persistence/grid-snapshots.ts#readLatestGridSnapshots]] restores the newest.

Records use the `grid-chunk-delta-v1` wire format: every layer's raster is encoded as dirty-chunk deltas, canonicalized and stored with a SHA-256 `record_hash` keyed to the newest `state_snapshot` id. `readLatestGridSnapshots` rejects a hash mismatch with `PersistedDataError`; [[src/farmbench/persistence/grid-snapshots.ts#restoreGridSnapshotsForReplay]] rebuilds rasters through `restoreFieldGrid` plus `decodeFieldDelta` and returns `gridLiveChecksum`. [[src/farmbench/persistence/grid-snapshots.ts#getGridStatus]] exposes the same deltas as per-layer dirty chunk ids for replay and observability.

Layer names are sorted before encoding, so the same raster always hashes identically regardless of insertion order. Records are bound to the newest state snapshot id rather than stored independently, which is what lets `readLatestGridSnapshots` return a grid that matches the current replay frame — a refreshed snapshot swaps the whole set. `getGridStatus` reports dirty chunk ids without decoding rasters, so observability stays cheap. A run with no grid rows returns an empty array rather than a stale default raster.

## Migrations module

Schema migrations live in one forward-only table, separate from store reads and writes.

[[src/farmbench/persistence/migrations.ts#MIGRATIONS]] is the ordered migration list; [[src/farmbench/persistence/run-store.ts#openRunStore]] applies missing versions transactionally and records the schema version. Keep migration order stable and add new versions at the end.

The list currently runs from v1 (base tables) to v10: v2 adds `run_score`, v4 `transcript_entry`, v5 `state_hash` plus posting/event watermarks, v6 `provider_turn`, v7 clock columns and their index, v8 the immutable `run_opening`, v9 `grid_snapshot`, and v10 per-row hashes with dedup indexes. Readers gate legacy behaviour on `readSchemaVersion`, so a store below v5 rescans instead of trusting watermarks and one below v10 skips row hashes. Never reorder an entry: the array index *is* the schema version recorded in `PRAGMA user_version`.

v7 backfills `year_index`, `day` and `phase` from `state_json` with `json_extract`, so a metadata-only snapshot listing never selects the full state blob. v8's `run_opening` table is deliberately separate from `state_snapshot`: retention may prune recent snapshots, but scoring must never fall back to a later state as the opening mark. Legacy snapshots are blessed only by an invariant set pinned to their `schemaVersion` ([[src/farmbench/persistence/run-store.ts#assertLegacyInvariants]]), so a future hub change cannot retroactively reject an old store and unknown versions fail closed. v10's row-hash backfill is cross-checked against snapshot content: every posting/event digest in the retained snapshots must appear among the table's row hashes, so an altered row cannot be laundered by a freshly computed digest.

## Snapshot storage module

Row-level snapshot, watermark, ledger/event, and task/memory storage live outside the store facade.

[[src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl]] writes a snapshot with ledger/events and task/memory rows, and [[src/farmbench/persistence/snapshot-storage.ts#pruneSnapshots]] applies retention. [[src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow]] verifies stored hashes on read, while [[src/farmbench/persistence/snapshot-storage.ts#readSnapshotImpl]] returns the newest or oldest state. [[src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents]] appends only records newer than the per-run watermark and rejects any post-commit edit to a ledger posting or event; [[src/farmbench/persistence/snapshot-storage.ts#readSchemaVersion]] gates the legacy full scan before migration v5 added watermarks. [[src/farmbench/persistence/snapshot-storage.ts#persistTasksAndMemory]] writes the normalized tasks/memory read model alongside the replay frame, [[src/farmbench/persistence/snapshot-storage.ts#readWatermarks]] and [[src/farmbench/persistence/snapshot-storage.ts#writeWatermarks]] manage append cursors, and [[src/farmbench/persistence/snapshot-storage.ts#readLatestSnapshotImpl]] reads the newest state.

`writeSnapshotImpl` canonicalizes once for both JSON and SHA-256, then reuses an existing row with the same `(run_id, tick, state_hash)` so reflection retries cannot duplicate snapshots or derived timeline ids. A rollback that shrinks the ledger/event arrays below the watermark forces a rescan from zero, where content-addressed inserts make re-persistence idempotent. `pruneSnapshots` keeps the newest `retention` snapshots and deletes dependent task, memory and grid rows with them; `parseSnapshotRow` re-verifies the hash and `assertStateInvariants` on every read, wrapping failures in `PersistedDataError`.

## Run lifecycle helpers

Open, finish, and inspect helpers keep managed-run recovery and result rebuilds out of the store facade.

[[src/farmbench/persistence/run-manager.ts#inspectRun]] opens a store read-only, and [[src/farmbench/persistence/run-manager.ts#finishRun]] plus [[src/farmbench/persistence/run-manager.ts#markRunFailed]] record a run outcome idempotently. [[src/farmbench/persistence/run-directory.ts#runResultFilePath]] resolves result paths, and [[src/farmbench/persistence/archive.ts#ArchiveLimitError]] signals an oversized artifact tree.

`inspectRun` takes no write lock, whereas `createManagedRun` acquires one before opening the store. `finishRun` and `markRunFailed` return a stored score when the outcome agrees and throw on a conflicting one, so a late retry cannot relabel a completed run as failed. The archive error carries code `ARCHIVE_TOO_LARGE`; see [[persistence#Manifests and archives]] for the sealing flow these helpers support.

`validateManagedResultTarget` rejects an empty season id and resolves the result path before any score is written, so a misconfigured data directory fails early. [[src/farmbench/persistence/run-manager.ts#failManagedRun]] marks the result excluded with a `failureClass`, while [[src/farmbench/persistence/run-manager.ts#finishManagedRun]] may seal provenance; both write the score card through the results module. `inspectRun` exposes a `RunStoreReader` slice with no write methods, so an inspector cannot accidentally commit.

## Prepared statement cache

Hot insert paths reuse prepared statements for the lifetime of one store handle.

[[src/farmbench/persistence/statement-cache.ts#StatementCache]] caches SQL text to statements, and [[src/farmbench/persistence/statement-cache.ts#statementsFor]] scopes a cache to one `Database`. [[src/farmbench/persistence/statement-cache.ts#closeStatementCache]] finalizes statements before the connection closes; ledger/event inserts, transcript appends, day logs, and snapshot rows use it.

`bun:sqlite` re-plans on every `prepare`, so `StatementCache.get` prepares once per distinct SQL string and `close()` finalizes each statement exactly once even if one finalize throws. A `WeakMap` binds caches to `Database` objects, so two open stores never share statements, and `closeStatementCache` drops the entry before close. Durability is unchanged — cached statements still run inside the same transactions as uncached ones.

A cache is never shared across databases because a `Statement` belongs to the connection that prepared it; the `WeakMap` key makes that structural rather than a naming convention. `close()` swallows individual finalize errors but still clears the map, so one stale statement cannot leak a handle into the next store opened on the same path.
