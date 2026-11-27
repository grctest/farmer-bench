# Findings and fixes — schema-version migration gate

Severity: **High** = unsupported version accepted on a normal path; **Medium** = reachable legacy/API gap or agent-invisible guarantee; **Low** = doc/validation drift. All **source-verified**; no runtime probe (bun unavailable).

## F1 (Medium) — `assertStateInvariants` schemaVersion gate checks the wrong version space

**Evidence.** `invariants.ts:105-106` enforces `state.schemaVersion === 1` (declared `types.ts:389`), i.e. the FarmState envelope version. The SQLite store version is `PRAGMA user_version` (latest 10, `migrations.ts:12-205`) read by `snapshot-storage.ts#readSchemaVersion:23-27`. The prompt's framing ("assembled state's schemaVersion invariant gate rejects a legacy or future version") is therefore inaccurate: that gate cannot reject a legacy/future *store*. It is not a live bypass because `openRunStore` enforces the store gate first.

**Fix.** Correct the docs to distinguish the two version spaces; if a defense-in-depth gate is wanted, carry `storeSchemaVersion` on `FarmRun` and assert it at settlement.

## F2 (Medium) — migration v10 does not backfill row hashes

**Evidence.** `migrations.ts:192-204` only `ALTER TABLE … ADD COLUMN row_hash` + indexes. Rows backfilled at v3 via `persistLedgerAndEvents` (`run-store.ts:970`) were written when `hasRowHashes` was false (`snapshot-storage.ts:163`), leaving NULL digests. `parseHashedRow` skips NULL (`:238-239`) and the conflict guard skips NULL (`:196-198`), so migrated evidence remains unverifiable.

**Fix.** Add `backfillRowHashes(db)` to `migrate`'s v10 branch and reject NULL hashes at v10+.

## F3 (Low) — low-level snapshot helpers bypass the open-time gate when called with a raw DB

**Evidence.** `parseSnapshotRow`/`readSnapshotImpl` (`snapshot-storage.ts:328-377`) don't call `readSchemaVersion` or `assertCurrentSchema`; they are exported and re-exported via `public/persistence.ts`. The gate lives only in `openRunStore` (`run-store.ts:295-304`).

**Fix.** Make these helpers module-private or add `assertCurrentSchema(db)` (skippable during `migrate`) at their entry.

## F4 (Low) — commit paths re-read version for SQL selection but do not re-reject future versions

**Evidence.** `persistLedgerAndEvents` uses `>= 5` and `>= 10` (`snapshot-storage.ts:149,163`), not an upper-bound check; `commitPhaseImpl` (`run-store.ts:1150`) doesn't re-assert version. An external DB edit raising `user_version` after handle creation would not be rejected mid-session.

**Fix.** Assert `version <= MIGRATIONS.at(-1)!.version` at each commit.

## F5 (Medium) — store version is not agent-observable

**Evidence.** No `get_schema_status` tool; `readSchemaVersion` has three internal callers only (`snapshot-storage.ts:149,163`, `run-store.ts:809,847`).

**Fix.** Expose `{storeVersion, latestSupported, stateSchemaVersion}` via a read-only tool and an `integrity` observation block.

## Verified working (not findings)

- Future store (`user_version > latest`) is rejected by both `migrate` and `assertCurrentSchema`.
- Legacy writable stores are migrated forward in per-step transactions before any handle is returned.
- Read-only handles refuse to migrate and reject legacy/future versions.
- `tests/unit/persistence/run-store.test.ts:282,295` source-specify future rejection and read-only refusal.
