# Stage 2 — Version read

**Prompt stage:** trace `readSchemaVersion`; does it return the authoritative `PRAGMA user_version` on every path?

**Verdict: WORKS as a primitive.** It always reads the live `PRAGMA user_version` from the given connection. The gap is that no snapshot-read path consults it, and nothing validates the value it returns. Findings: [FB-SV-01](findings-and-fixes.md#fb-sv-01--high-a-null-state_hash-is-accepted-as-legacy-at-any-schema-version-so-the-v5-hash-gate-is-bypassable-on-every-snapshot-read), [FB-SV-09](findings-and-fixes.md#fb-sv-09--low-the-version-gate-trusts-pragma-user_version-as-an-unvalidated-integer-with-no-range-or-shape-check).

## Evidence traced

**Definition.** `src/farmbench/persistence/snapshot-storage.ts#readSchemaVersion` (23-27):

```ts
export function readSchemaVersion(db: Database): number {
  const statement = statementsFor(db).get('PRAGMA user_version');
  const row = statement.get() as { user_version: number };
  return row.user_version;
}
```

It re-executes the cached statement on every call, so it returns the connection's current header value, including uncommitted values inside a transaction. There is no cached copy and no fallback.

**Every live caller (exhaustive search over `src`, `tests`, `scripts`):**

| Caller | Location | Use |
|---|---|---|
| `persistLedgerAndEvents` | `snapshot-storage.ts`, 149 and 163 | `>= 5` watermark gate, `>= 10` row-hash gate |
| `RunStore.readSchemaVersion` | `run-store.ts`, 828-830 | public/operator method |
| `migrate` | `run-store.ts`, 846 | starting version for the forward loop |
| `assertSupportedSchemaVersion` | `run-store.ts`, 885 | upper-bound check |
| `assertCurrentSchema` | `run-store.ts`, 896 | exact-version check for read-only |
| `GET /api/runs/:runRef/integrity` | `_elysia/app/src/routes/runs.ts`, 785 | displays `schemaVersion` |
| migration tests | `tests/unit/persistence/migration-verification.test.ts`, 264, 301 | asserts migrated version |

**Latest-version authority.** `expectedSchemaVersion` (`run-store.ts`, 832-834) returns `MIGRATIONS.at(-1)?.version ?? 0`; the two assert functions compute the same expression locally (886, 897). The migration table itself is guarded as contiguous 1..N (`migrations.ts#assertMigrationSequence`, 211-223, invoked at module load and again at `run-store.ts` 845).

## What works

- The value is always the database's real `user_version`, never a cached constant.
- The latest supported version comes from one place, `MIGRATIONS`, and is exposed through `expectedSchemaVersion`.
- Negative/oversized values cannot silently wrap: SQLite returns the signed 32-bit value, and the future-version check catches the oversized side.

## What is broken or missing for an AI agent

- **No read path uses it.** `lat.md/persistence-formats.md` line 65 says "Readers gate legacy behaviour on `readSchemaVersion`", but only the *writer* path (`persistLedgerAndEvents`) calls it. `parseSnapshotRow`/`readSnapshotImpl` never do, which is exactly how a NULL `state_hash` is accepted in a v10 store (FB-SV-01).
- **No validation.** The gate compares the integer to the latest version but never rejects a negative value or verifies the actual table shape behind a claimed version (FB-SV-09).
- **No agent-facing consumer.** The only non-test consumer of the public method is the dashboard route (stage 1).
- **Caveat inside migrations:** during the v3 transaction, `persistLedgerAndEvents` observes version 2 (the v3 branch sets `user_version` only after the backfill, `run-store.ts` 851-855). That is correct for the empty v3 SQL, but any future backfill that calls a version-gated helper would take the pre-migration branch against a partially migrated schema. Backfills should receive their target version explicitly instead of re-reading it.

## Fixes

1. Add a small `readStoreVersion(db)` helper that returns `{ version, latest, supported, current }` and use it in `readSnapshotImpl` (pass `requireHash` to `parseSnapshotRow`) and in the version asserts.
2. Reject `version < 0` and verify the latest migration's required tables/columns before returning a handle (FB-SV-09).
3. Surface the pair through an agent read tool or the integrity route's tolerant inspect path (FB-SV-02).
