# Persistence

Run history lives in SQLite with hash-chained snapshots, plus sealed manifests and archives.

The store is the durable audit trail: every phase commit binds state, transcript, and grid truth together. Manifests and archives make runs portable and verifiable. See [[scoring#NAV and outcomes]] for what gets scored from these snapshots.

## Run store

One SQLite store persists metadata, snapshots, ledger events, transcripts, and provider turns.

[[src/farmbench/persistence/run-store.ts#openRunStore]] opens a versioned store with forward migrations, WAL mode, and read-only support. The [[src/farmbench/persistence/run-store.ts#RunStore]] interface covers run creation, phase commits, snapshot reads, day logs, inference requests, and transcript queries. Snapshots are content-hashed so tampered state fails verification on read.

## Manifests and archives

Manifests bind run identity and provenance; archives bind the full artifact tree.

[[src/farmbench/persistence/run-manager.ts#createManagedRun]] opens an exclusive run directory, [[src/farmbench/persistence/run-manager.ts#finishManagedRun]] and [[src/farmbench/persistence/run-manager.ts#failManagedRun]] close it with evidence, and [[src/farmbench/persistence/run-manifest.ts#writeRunManifest]] seals identity. [[src/farmbench/persistence/archive.ts#writeRunArchiveManifest]] hashes the artifact tree, with [[src/farmbench/persistence/archive.ts#verifyRunArchiveManifest]] and [[src/farmbench/persistence/archive.ts#verifyRunBundle]] as the independent verification paths. [[src/farmbench/persistence/run-manifest.ts#verifyRunManifest]] re-checks state and catalog hashes plus provenance on read, and [[src/farmbench/persistence/run-manager.ts#reconcileManagedRunResult]] rebuilds a score card from persisted score without replay.
