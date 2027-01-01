# Persistence format and migration farmer

Audit of the persistence surface at `src/farmbench/persistence`: do persisted JSON, snapshots, archives and databases validate their shape, version and hashes, and is a newer/legacy schema refused or migrated rather than silently misread?

Lens: `lat.md/persistence-formats.md`, `lat.md/persistence.md`, `lat.md/provenance-integrity.md#Snapshot integrity`, `lat.md/public-api.md#Versioning`, `README.md`.

## Index

| Stage | Document |
| --- | --- |
| 1. Atomic writes | [01-atomic-writes.md](01-atomic-writes.md) |
| 2. Run directories and locks | [02-run-directories-and-locks.md](02-run-directories-and-locks.md) |
| 3. Persisted JSON | [03-persisted-json.md](03-persisted-json.md) |
| 4. Archives and bundles | [04-archives-and-bundles.md](04-archives-and-bundles.md) |
| 5. Grid snapshots | [05-grid-snapshots.md](05-grid-snapshots.md) |
| 6. Migrations | [06-migrations.md](06-migrations.md) |
| 7. Snapshot storage | [07-snapshot-storage.md](07-snapshot-storage.md) |
| 8. Run lifecycle | [08-run-lifecycle.md](08-run-lifecycle.md) |
| 9. Prepared statement cache | [09-prepared-statement-cache.md](09-prepared-statement-cache.md) |
| 10. Read-only safety | [10-read-only-safety.md](10-read-only-safety.md) |
| 11. Evidence | [11-evidence.md](11-evidence.md) |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

## Method

Temp-directory probes (`/tmp/persistence-probe.ts`) plus focused `bun test` suites. No live provider or network call was made.

## Headline results

- Atomic replace/exclusive claim, lock contention/reclaim/force-release, malformed/unknown JSON rejection (`INVALID_PERSISTED_DATA`), future-schema refusal, legacy-readonly refusal, read-only-no-create, archive/bundle verification, manifests and snapshot storage all work.
- The schema version is now **13** (`MIGRATIONS` adds v13 `transcript_entry.result_json`), while `lat.md` still documents v1–v12 and four run-store migration tests hard-assert `user_version = 12` and fail.
- Two additional `run-store.test.ts` failures need triage: `scoreRunAtStop` opening NAV differs from `computeNav(opening)` after retention, and the process-kill recovery test reads empty child output.

## Deliverable location

`prompt_results/benchmark-readiness/internals/persistence-format-and-migration-farmer/`

## Verdict after implementation

All findings from the original audit are now implemented and verified; the persistence surface is enforced end-to-end and no item remains blocked:

- **M1 (schema doc/tests at v12 vs `MIGRATIONS` v13):** fixed. `lat.md/persistence-formats.md#Migrations module` and `lat.md/persistence.md#Run store` now describe v1–v13 including `transcript_entry.result_json`, and the four run-store migration tests assert `latestSchemaVersion()` instead of a hard-coded 12.
- **M2 (`scoreRunAtStop` opening mark):** verified. The scored opening mark (22,178,500) equals the canonical `navSnapshot(opening).holdingCents`; the earlier expectation used a baseline-free `computeNav(opening)` (22,137,700) and was stale. The post-retention and process-kill tests now assert the canonical opening and terminal marks.
- **M3 (process-kill recovery test):** fixed. The child writes its marker with `console.log` (the sandboxed child cannot `process.stdout.write` to a pipe), and the full recovery assertions now execute and pass.
- **L1 (grid-snapshot corruption probe):** fixed. The grid restore test now tampers `grid_snapshot.record_hash` and asserts `PersistedDataError` with `INVALID_PERSISTED_DATA`.

`tests/unit/persistence/run-store.test.ts` runs 13 pass / 0 fail. See [verification.md](verification.md) for the exact commands and results, and [findings-and-fixes.md](findings-and-fixes.md) for the per-finding implementation status.
