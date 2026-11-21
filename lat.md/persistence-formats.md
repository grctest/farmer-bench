# Persistence formats

Atomic writes, exclusive run directories, validated JSON, and hashed archives keep evidence durable and portable.

Persistence must never silently accept corrupted data, so every read re-validates and re-hashes. See [[persistence#Run store]] for the SQLite schema and [[testing#Golden runs]] for identity checks.

## Atomic writes

Files are written to a temporary path and renamed so readers never see partial data.

[[src/farmbench/persistence/atomic-write.ts#writeFileAtomic]] performs replace-on-rename, and [[src/farmbench/persistence/atomic-write.ts#writeFileAtomicExclusive]] fails if the target already exists. This is the primitive behind manifests and archives.

## Run directories and locks

Each run owns a directory with an exclusive lock and predictable result paths.

[[src/farmbench/persistence/run-directory.ts#RunIdentity]] identifies a run, and [[src/farmbench/persistence/run-directory.ts#createRunDirectory]] provisions storage. [[src/farmbench/persistence/run-directory.ts#acquireRunLock]] prevents concurrent writers, with [[src/farmbench/persistence/run-directory.ts#runDirectoryPath]] and [[src/farmbench/persistence/run-directory.ts#resultsDirectoryPath]] giving canonical locations; it reclaims a lock only when the host matches and the recorded PID is provably dead, and [[src/farmbench/persistence/run-directory.ts#forceReleaseRunLock]] is the operator escape hatch.

## Persisted JSON

Persisted payloads are parsed and validated before use, never trusted by shape.

[[src/farmbench/persistence/persisted-json.ts#PersistedDataError]] signals tamper or schema failure, and [[src/farmbench/persistence/persisted-json.ts#decodeJsonArtifact]] decodes bounded artifacts. [[src/farmbench/persistence/persisted-json.ts#parsePersistedState]] and [[src/farmbench/persistence/persisted-json.ts#parsePersistedScore]] re-validate on read. Enums and arrays are narrowed by [[src/farmbench/persistence/persisted-json.ts#parsePersistedOutcome]] and [[src/farmbench/persistence/persisted-json.ts#parsePersistedToolCalls]].

## Archives and bundles

Archives hash the artifact tree; bundles add export, verify, and import for sharing.

[[src/farmbench/persistence/archive.ts#buildRunArchive]] builds the tree and [[src/farmbench/persistence/archive.ts#DEFAULT_ARCHIVE_LIMITS]] bounds size. [[src/farmbench/persistence/archive.ts#verifyRunArchive]] re-hashes, and [[src/farmbench/persistence/archive.ts#exportRunBundle]], [[src/farmbench/persistence/archive.ts#verifyRunBundle]], and [[src/farmbench/persistence/archive.ts#importRunBundle]] move runs between machines. Bundles materialize bounded bytes rather than lazy `BunFile` values (which can archive empty files), and `run.lock` is excluded from archive manifests so releasing a lock cannot invalidate verification.

## Grid snapshots

Realism grid rasters persist beside state snapshots so replay restores exact truth.

[[src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots]] writes records bound to a snapshot, and [[src/farmbench/persistence/grid-snapshots.ts#readLatestGridSnapshots]] restores the newest.

## Migrations module

Schema migrations live in one forward-only table, separate from store reads and writes.

[[src/farmbench/persistence/migrations.ts#MIGRATIONS]] is the ordered migration list; [[src/farmbench/persistence/run-store.ts#openRunStore]] applies missing versions transactionally and records the schema version. Keep migration order stable and add new versions at the end.

## Snapshot storage module

Row-level snapshot, watermark, ledger/event, and task/memory storage live outside the store facade.

[[src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl]] writes a snapshot with ledger/events and task/memory rows, and [[src/farmbench/persistence/snapshot-storage.ts#pruneSnapshots]] applies retention. [[src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow]] verifies stored hashes on read, while [[src/farmbench/persistence/snapshot-storage.ts#readSnapshotImpl]] returns the newest or oldest state. [[src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents]] appends only records newer than the per-run watermark and rejects any post-commit edit to a ledger posting or event; [[src/farmbench/persistence/snapshot-storage.ts#readSchemaVersion]] gates the legacy full scan before migration v5 added watermarks. [[src/farmbench/persistence/snapshot-storage.ts#persistTasksAndMemory]] writes the normalized tasks/memory read model alongside the replay frame, [[src/farmbench/persistence/snapshot-storage.ts#readWatermarks]] and [[src/farmbench/persistence/snapshot-storage.ts#writeWatermarks]] manage append cursors, and [[src/farmbench/persistence/snapshot-storage.ts#readLatestSnapshotImpl]] reads the newest state.

## Run lifecycle helpers

Open, finish, and inspect helpers keep managed-run recovery and result rebuilds out of the store facade.

[[src/farmbench/persistence/run-manager.ts#inspectRun]] opens a store read-only, and [[src/farmbench/persistence/run-manager.ts#finishRun]] plus [[src/farmbench/persistence/run-manager.ts#markRunFailed]] record a run outcome idempotently. [[src/farmbench/persistence/run-directory.ts#runResultFilePath]] resolves result paths, and [[src/farmbench/persistence/archive.ts#ArchiveLimitError]] signals an oversized artifact tree.

## Prepared statement cache

Hot insert paths reuse prepared statements for the lifetime of one store handle.

[[src/farmbench/persistence/statement-cache.ts#StatementCache]] caches SQL text to statements, and [[src/farmbench/persistence/statement-cache.ts#statementsFor]] scopes a cache to one `Database`. [[src/farmbench/persistence/statement-cache.ts#closeStatementCache]] finalizes statements before the connection closes; ledger/event inserts, transcript appends, day logs, and snapshot rows use it.
