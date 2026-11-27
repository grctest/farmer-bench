# Stage 3 — Legacy-store probe

**Design claim.** Opening a pre-v5 store must run forward migrations to the latest version before any snapshot is read.

**Source-verified chain.** `src/farmbench/persistence/run-store.ts#openRunStore` (`:275-316`): writable handle → `migrate(db)` at `:303`; read-only handle → `assertCurrentSchema(db)` at `:299` (which rejects `< latest`, `:854-858`). `migrate` (`:808-843`) reads `version = readSchemaVersion(db)` (`:809`), computes `latestVersion = MIGRATIONS[MIGRATIONS.length-1].version` (`:810`), and applies only migrations with `version > current` (`:817-842`) in per-migration `db.transaction(...)` blocks, setting `PRAGMA user_version` to each applied version inside the transaction. Special backfills: v3 → `backfillNormalizedRecords` (`:819-823`, calls `persistLedgerAndEvents` at `:970`), v5 → `backfillStateHashes` (`:824-829`), v8 → `backfillOpeningStates` (`:830-835`).

**Test specification.** `tests/unit/persistence/run-store.test.ts:30` ("migrates an unversioned store and backfills normalized snapshot rows"), `:114` ("migrates schema version N and backfills its snapshot"), `:295` ("does not migrate older stores during read-only access").

**What works.** Forward-only, transactional, version recorded atomically; a legacy writable store is fully upgraded before any read/write through the returned handle. Read-only access refuses legacy stores rather than silently reading pre-v5 rows.

**What is broken/missing.** Migration v10 (`migrations.ts:192-204`) adds `row_hash` columns but does not backfill them; rows backfilled at v3 have NULL hashes forever (see lens 06 F1 / lens 11 F2). Also `migrate` sets `user_version` to the *migration.version* inside each transaction; if a migration throws mid-way, the transaction rolls back that step, leaving earlier steps applied — correct forward behavior, but there is no single all-or-nothing upgrade across all steps.

**Fix.** Add `backfillRowHashes(db)` to the v10 migration branch and assert all hashes non-null before returning the handle.

**Evidence class:** source-verified. No runtime probe run.
