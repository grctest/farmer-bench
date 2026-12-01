# Persistence

Run history lives in SQLite with content-hashed snapshots, plus sealed manifests and archives.

The store is the durable audit trail: every phase commit binds state, transcript, and grid truth together. Manifests and archives make runs portable and verifiable. See [[scoring#NAV and outcomes]] for what gets scored from these snapshots.

Every phase commit binds the serialized `FarmState` and its `state_hash` to the day log, transcript slice and grid records for the same snapshot id, so replay restores one coherent frame rather than stitching independent tails. The low-level primitives are documented in [[persistence-formats]]; this page is the facade-level view of the same store.

Verification happens on read, not on write alone: a changed state cannot match its stored digest, a changed ledger or event row cannot match its per-row hash, and the opening state is kept in its own table so retention cannot rewrite the scoring baseline. Search results and leaderboards therefore read the same sealed facts a replay will use.

## Run store

One SQLite store persists metadata, snapshots, ledger events, transcripts, and provider turns.

[[src/farmbench/persistence/run-store.ts#openRunStore]] opens a versioned store with forward migrations, WAL mode, and read-only support. The [[src/farmbench/persistence/run-store.ts#RunStore]] interface covers run creation, phase commits, snapshot reads, day logs, inference requests, and transcript queries. Snapshots are content-hashed so tampered state fails verification on read.

Writers enable `PRAGMA foreign_keys = ON`, a 5000 ms busy timeout and WAL with `synchronous = FULL`; read-only handles skip migrations and assert the current schema through `PRAGMA user_version` instead. [[src/farmbench/persistence/migrations.ts#MIGRATIONS]] supplies the ordered forward versions — v5 adds `state_hash` and append watermarks, v8 the immutable `run_opening`, v10 per-row ledger/event hashes — so an old store is upgraded in place rather than rejected. Snapshot cadence is `phase` or `nightly` (`SnapshotMode`), a `snapshotRetention` of 0 disables pruning, and provider turns are capped by [[src/farmbench/persistence/run-store.ts#PROVIDER_TURN_RETENTION]] (5,000 rows, oldest dropped first). `commitPhase` writes day-log, snapshot, transcript and grid rows in one transaction; `checkpointRun` and `truncateRunAfter` rebuild a replay prefix while content-addressed ledger/event rows are intentionally retained.

## Manifests and archives

Manifests bind run identity and provenance; archives bind the full artifact tree.

[[src/farmbench/persistence/run-manager.ts#createManagedRun]] opens an exclusive run directory, [[src/farmbench/persistence/run-manager.ts#finishManagedRun]] and [[src/farmbench/persistence/run-manager.ts#failManagedRun]] close it with evidence, and [[src/farmbench/persistence/run-manifest.ts#writeRunManifest]] seals identity. [[src/farmbench/persistence/archive.ts#writeRunArchiveManifest]] hashes the artifact tree, with [[src/farmbench/persistence/archive.ts#verifyRunArchiveManifest]] and [[src/farmbench/persistence/archive.ts#verifyRunBundle]] as the independent verification paths. [[src/farmbench/persistence/run-manifest.ts#verifyRunManifest]] re-checks state and catalog hashes plus provenance on read, and [[src/farmbench/persistence/run-manager.ts#reconcileManagedRunResult]] rebuilds a score card from persisted score without replay.

`createManagedRun` takes the directory lock before opening the store and releases both on any failure; `finishRun` and `markRunFailed` are idempotent but throw when a stored outcome conflicts. The manifest stores `canonicalHash(state)`, the catalog hash and the run-mode provenance fields (ruleset, difficulty, observability, perturbation), with legacy manifests allowed to omit those fields. `verifyRunManifest` returns false for missing or malformed JSON but surfaces I/O errors, so an unreadable disk is never mistaken for tampering. Archive verification rebuilds the tree and compares the canonical archive hash; reconciliation reads only the persisted score. See [[persistence-formats#Archives and bundles]] for size limits and [[persistence-formats#Run lifecycle helpers]] for recovery paths.

## Canonical state and persistence

Hash and persistence seams now recompute truth instead of trusting cached or unversioned data.

[[src/farmbench/engine/facade.ts#stateHash]] returns the canonical hash of the current state for snapshots; its identity-keyed subtree cache stays valid because state updates spread into new objects rather than mutating in place. Snapshot writes deduplicate `(run_id, tick, state_hash)` in [[src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl]], and [[src/farmbench/cli/commands/run.ts#persistScoredRun]] writes a run store, manifest and archive for scored drivers. Ledger and event rows are verified at read time through [[src/farmbench/persistence/snapshot-storage.ts#readLedgerRows]]. Canonical sequence IDs replace length-based IDs, sale quantities use [[src/farmbench/core/money.ts#assertNonNegativeInteger]], and [[src/farmbench/engine/state/catalog-reference.ts#assertNoCatalogReferences]] runs at commit boundaries. Provenance stays out of hashed state, keeping explicit `standard` flags bit-identical.

`stateHash` delegates to `canonicalHashCached`, which serializes through the identity-keyed `canonicalStringifyCached` subtree cache. `writeSnapshotImpl` feeds one `canonicalStringify` result into both stored JSON and its `sha256HexUtf8` digest; a `SELECT` on `(run_id, tick, state_hash)` reuses an existing row because reflection resolution and retries may re-commit identical state at the same tick, which would otherwise duplicate derived timeline ids. [[src/farmbench/persistence/snapshot-storage.ts#readEventRows]] and `readLedgerRows` share [[src/farmbench/persistence/snapshot-storage.ts#parseHashedRow]], throwing `ROW_HASH_MISMATCH` when a stored digest disagrees with the decoded payload (a null digest marks unverified legacy data). [[src/farmbench/engine/state/catalog-reference.ts#detachCatalogReferences]] clones catalog objects held by reference at the commit boundary without changing canonical bytes. `assertNonNegativeInteger` rejects fractional or negative physical quantities; money remains signed. `persistScoredRun` is side-effect only — a storage failure cannot change the CLI exit status. See [[provenance-integrity#Provenance and integrity#Snapshot integrity]].
