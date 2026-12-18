# Stage 4 — Future-store probe

**Prompt stage:** open a store newer than `MIGRATIONS`' latest version; is it rejected rather than silently accepted?

**Verdict: WORKS.** A future store is rejected on both the writable and the read-only path, and the writable rejection happens before any file-mutating pragma. The remaining weakness is that the version integer is trusted without range or shape validation. Finding: [FB-SV-09](findings-and-fixes.md#fb-sv-09--low-the-version-gate-trusts-pragma-user_version-as-an-unvalidated-integer-with-no-range-or-shape-check).

## Evidence traced

**Writable path.** `src/farmbench/persistence/run-store.ts#openRunStore` opens the `Database` (310-313), sets connection-local pragmas (`foreign_keys`, `busy_timeout`, 315-316), then calls `assertSupportedSchemaVersion(db)` (322) **before** `PRAGMA journal_mode = WAL` and `synchronous = FULL` (323-324) and before `migrate` (325). `assertSupportedSchemaVersion` (884-892):

```ts
const version = readSchemaVersion(db);
const latestVersion = MIGRATIONS[MIGRATIONS.length - 1]?.version ?? 0;
if (version > latestVersion) {
  throw new RangeError(
    `run store schema ${version} is newer than supported schema ${latestVersion}`,
  );
}
```

`migrate` re-runs the same assert at 847 before touching any migration.

**Read-only path.** `assertCurrentSchema` (895-908) throws the same "newer than supported schema" `RangeError` for `version > latest`, and additionally refuses `version < latest`.

**Committed evidence (test sources, not executed here):**

- `tests/unit/persistence/run-store.test.ts` 282-293: creates a database with `PRAGMA user_version = 999`, asserts `openRunStore(dbPath)` throws `/newer than supported schema/`.
- `tests/unit/persistence/migration-verification.test.ts` 394-424: same 999 fixture, then asserts the file bytes are unchanged, the directory still contains only `run.sqlite` (no `-wal`/`-shm`), `journal_mode` is still `delete`, and a normal store still opens in WAL mode. This is the strongest evidence that rejection precedes mutation.

**Where the version comes from.** `expectedSchemaVersion` (`run-store.ts`, 832-834) and both asserts use `MIGRATIONS.at(-1)?.version`, so a new migration raises the supported ceiling everywhere at once. `MIGRATIONS` is guarded contiguous at module load (`migrations.ts`, 205-223).

## What works

- A future store never yields a handle: neither `RunStore` nor `RunStoreReader` can be obtained, so no read or commit is possible through the public API.
- Rejection precedes WAL conversion; the file is byte-identical afterwards (committed test).
- The ceiling is derived from the migration table rather than a hand-maintained constant.

## What is broken or missing

- **No lower-bound or shape validation.** `PRAGMA user_version = -1` passes as "legacy" and triggers the whole migration chain; a store claiming `user_version = 10` without the v10 columns passes both asserts and fails later with a raw SQLite error (FB-SV-09).
- **Observation (not live-reachable):** `src/farmbench/persistence/archive.ts#checkpointSqlite` (116-135) opens the SQLite file directly and runs `PRAGMA wal_checkpoint(TRUNCATE)` with no version check. The CLI archive command reaches it only after `withSingleRun` has opened (and thus gated) the store (`cli/commands/archive-run.ts`, 14-17), so a future store cannot reach it today; a future direct caller of `buildRunArchive` could. A cheap guard would be to read `PRAGMA user_version` before the checkpoint and skip the checkpoint for an unsupported version.

## Fixes

1. Reject negative versions and verify the required tables/columns of the claimed version in `assertCurrentSchema`/`assertSupportedSchemaVersion` (FB-SV-09).
2. Add the version guard to `checkpointSqlite` if `buildRunArchive` is to remain a public entry point.
