# Findings and fixes — schema-version migration gate

Severity: **High** = unsupported version accepted on a normal path; **Medium** = reachable legacy/API gap or agent-invisible guarantee; **Low** = doc/validation drift. Evidence labels: all findings `source-verified` (current file/symbol + live-caller chain); no `runtime-probed` result (`bun` unavailable; Node 26 only).

## F1 (Medium) — `assertStateInvariants` schemaVersion gate checks the wrong version space

**Evidence (`source-verified`).** `src/farmbench/engine/state/invariants.ts:107-108` enforces `state.schemaVersion === 1` (declared in `engine/state/types.ts:389`), i.e. the `FarmState` envelope version. The SQLite store version is `PRAGMA user_version` (latest 10, `migrations.ts:12-205`) read by `snapshot-storage.ts#readSchemaVersion:23-27`. The prompt's framing ("the assembled state's schemaVersion invariant gate rejects a legacy or future store") is inaccurate: that gate cannot reject a legacy/future *store*. It is not a live bypass because `openRunStore` enforces the store gate first (`run-store.ts:299-304`).

**Fix.** Correct the docs to distinguish the two version spaces; if a defense-in-depth gate is wanted, carry `storeSchemaVersion` on `FarmRun` and assert it at settlement.

## F2 (Medium) — migration v10 does not backfill row hashes

**Evidence (`source-verified`).** `migrations.ts:192-204` only executes `ALTER TABLE … ADD COLUMN row_hash` plus indexes. Rows backfilled at v3 via `persistLedgerAndEvents` (`run-store.ts:956-972`) were written when `hasRowHashes` was false (`snapshot-storage.ts:163`), leaving NULL digests. `parseHashedRow` skips NULL (`:238-239`) and the conflict guard skips NULL (`:196-198,215-217`), so migrated evidence remains unverifiable.

**Fix.** Add `backfillRowHashes(db)` to the v10 branch of `run-store.ts#migrate` (`:836-840`) and reject NULL hashes at v10+.

## F3 (Low) — low-level snapshot helpers bypass the open-time gate when called with a raw DB

**Evidence (`source-verified`).** `parseSnapshotRow`/`readSnapshotImpl` (`snapshot-storage.ts:328-377`) do not call `readSchemaVersion` or `assertCurrentSchema`; they are exported and re-exported via `src/farmbench/public/persistence.ts`. The gate lives only in `openRunStore` (`run-store.ts:299-304`).

**Fix.** Make these helpers module-private or add `assertCurrentSchema(db)` (skippable during `migrate`) at their entry.

## F4 (Low) — commit paths re-read version for SQL selection but do not re-reject future versions

**Evidence (`source-verified`).** `persistLedgerAndEvents` uses `>= 5` and `>= 10` (`snapshot-storage.ts:149,163`), not an upper-bound check; `commitPhaseImpl` (`run-store.ts:1150`) does not re-assert version. An external DB edit raising `user_version` after handle creation would not be rejected mid-session.

**Fix.** Assert `version <= MIGRATIONS.at(-1)!.version` (and `=== latest` for writers) at each commit.

## F5 (Medium) — store version is not agent-observable

**Evidence (`source-verified`).** No `get_schema_status` tool is registered; `readSchemaVersion` has four internal callers only (`snapshot-storage.ts:149,163`; `run-store.ts:809,847`). The persona cannot see whether the store is at the supported version before committing.

**Fix.** Expose `{storeVersion, latestSupported, stateSchemaVersion}` via a read-only tool and an `integrity` observation block.

## Verified working (not findings)

- Future stores (`user_version > latest`) are rejected by both `migrate` (`run-store.ts:811-815`) and `assertCurrentSchema` (`:849-853`) (`source-verified`).
- Legacy writable stores are migrated forward in per-step transactions before any handle is returned (`:817-842`) (`source-verified`).
- Read-only handles refuse to migrate and reject legacy/future versions (`:846-859`) (`source-verified`).
- `tests/unit/persistence/run-store.test.ts` source-specifies future rejection and read-only refusal; `tests/unit/persistence/integrity.test.ts` covers integrity (`committed-artifact`).

## Now-fixed since the prior audit

None for this lens. Current `migrations.ts`, `run-store.ts`, `snapshot-storage.ts` and `invariants.ts` still exhibit F1–F5; the Nov 28 `invariants.ts` change added only work-order coverage checks, not a schemaVersion/store-version gate.
