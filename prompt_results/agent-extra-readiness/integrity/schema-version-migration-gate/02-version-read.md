# Stage 2 — Version read

**Design claim.** `lat.md/persistence-formats.md#Snapshot storage module`: `readSchemaVersion` gates the legacy full scan before v5 watermarks; the prompt asks whether it returns the authoritative `PRAGMA user_version` on every path.

**Source-verified implementation.** `src/farmbench/persistence/snapshot-storage.ts#readSchemaVersion` (`:23-27`):
```
const statement = statementsFor(db).get('PRAGMA user_version');
const row = statement.get() as { user_version: number };
return row.user_version;
```
It reads the SQLite header value through the statement cache (`statement-cache.ts#statementsFor`, `:89-91` of `persistence-formats.md`). No caching of the value itself, so each call sees the current PRAGMA.

**Live callers (exhaustive grep).**
- `persistLedgerAndEvents` at `snapshot-storage.ts:149` (`hasWatermarks = version >= 5`) and `:163` (`hasRowHashes = version >= 10`);
- `run-store.ts#migrate` at `:809`;
- `run-store.ts#assertCurrentSchema` at `:847`.

**What works.** The single helper is the authority for all three decision points; no caller re-derives `user_version` with a different query except `readOne` in the test harness (`tests/unit/persistence/run-store.test.ts:308`).

**What is broken/missing.** `readSchemaVersion` is not consulted by `parseSnapshotRow`/`readSnapshotImpl` themselves (`snapshot-storage.ts:328-377`) — those rely on `openRunStore` having already migrated/asserted. That is safe for handles created by `openRunStore`, but a caller using a raw `Database` with these helpers directly would bypass the gate entirely. Also no agent-facing read.

**Fix.** Assert `readSchemaVersion(db) === latest` at the top of `parseSnapshotRow`/`persistLedgerAndEvents` when called outside a migration, or make those helpers private to `run-store.ts`.

**Evidence class:** source-verified. No runtime probe run.
