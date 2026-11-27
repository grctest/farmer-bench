---
lat:
  require-code-mention: true
---
# Persistence unit tests

Unit tests for run stores, manifests, atomic writes, archives, and grid snapshots.

## run archive

Verifies run archive: builds and verifies an archive manifest; exports and imports a checksum-verified portable bundle.

Covers [[tests/unit/persistence/archive.test.ts]] with 3 tests.

## stored state hashes detect tampering

Verifies stored state hashes detect tampering: a modified state_json fails its stored hash on read; malformed persisted state fails structure validation.

Covers [[tests/unit/persistence/integrity.test.ts]] with 3 tests.

## incremental phase commits

Verifies incremental phase commits: commits append only new ledger/event rows and track watermarks.

Covers [[tests/unit/persistence/integrity.test.ts]] with 1 test.

## archives are complete and bounded

Verifies archives are complete and bounded: archiving a warm store checkpoints WAL so no committed rows are lost; archive limits fail closed with an explicit error.

Covers [[tests/unit/persistence/integrity.test.ts]] with 2 tests.

## locks reclaim only provably stale owners

Verifies locks reclaim only provably stale owners: dead same-host owner is reclaimed; live owner refuses.

Covers [[tests/unit/persistence/integrity.test.ts]] with 1 test.

## atomic manifests and paged replay

Verifies atomic manifests and paged replay: manifest writes leave no temp files behind; replay cursor pages snapshots and seeks by tick.

Covers [[tests/unit/persistence/integrity.test.ts]] with 2 tests.

## run directories

Verifies run directories: encodes provider-controlled identifiers into safe path segments; prevents concurrent writers and reopens without replacing existing data.

Covers [[tests/unit/persistence/run-directory.test.ts]] with 2 tests.

## run manager

Verifies run manager: creates, inspects, finishes, and marks failed runs; finishManagedRun carries usage evidence onto the result card.

Covers [[tests/unit/persistence/run-manager.test.ts]] with 3 tests.

## run manifest

Verifies run manifest: verifies an untampered run and fails on tampering.

Covers [[tests/unit/persistence/run-manifest.test.ts]] with 1 test.

## run store persistence

Verifies run store persistence: migrates an unversioned store and backfills normalized snapshot rows; migrates schema version ${version} and backfills its snapshot.

Covers [[tests/unit/persistence/run-store.test.ts]] with 11 tests.

## transcript evidence

Verifies transcript evidence: commitPhase persists the transcript slice atomically; reopening reproduces it; checkpoint and truncate roll back day-logs, snapshots, tasks, and transcript.

Covers [[tests/unit/persistence/transcript-evidence.test.ts]] with 3 tests.

## verify_run_bundle entrypoint

Verifies verify_run_bundle entrypoint: returns the manifest for an untampered portable bundle; rejects a bundle whose manifest fails root-hash validation.

Covers [[tests/unit/persistence/verify-bundle.test.ts]] with 2 tests.

## persisted JSON boundary rejections

Verifies that malformed persisted score, tool-call, and outcome artifacts fail with typed `INVALID_PERSISTED_DATA` errors instead of leaking partial state.

Covers [[tests/unit/persistence/persisted-json-boundaries.test.ts]] with 9 tests.

## P0 persistence invariants

Verifies P0 persistence invariants: retries deduplicate snapshot and timeline ids while keeping the final tick row as the authoritative replay state.

Covers [[tests/unit/p0-canonical-persistence.test.ts]].
