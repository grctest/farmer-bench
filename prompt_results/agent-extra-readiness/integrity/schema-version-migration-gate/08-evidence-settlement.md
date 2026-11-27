# Stage 8 — Evidence and settlement

**Design claim.** A fixed-seed `--seed 1` year plus the cited persistence tests should show migration-before-read enforced and no row slipping through.

**Source-verified settlement summary.**
- `MIGRATIONS` (v1..v10) is the single forward-only table (`migrations.ts:12-205`); latest = 10.
- `openRunStore` migrates writable handles (`run-store.ts:303`) and asserts exact-current schema on read-only handles (`:299`, `:846-859`).
- `migrate` rejects `user_version > latest` (`:811-815`), applies missing versions in per-step transactions with backfills at v3/v5/v8 (`:817-842`).
- `readSchemaVersion` is the single PRAGMA reader (`snapshot-storage.ts:23-27`) used by migrate, assertCurrentSchema, and persistLedgerAndEvents.
- `assertStateInvariants` enforces `FarmState.schemaVersion === 1` (`invariants.ts:105-106`) — a different version space from the store's `user_version`.
- Tests: `run-store.test.ts:30,114,282,295,368`; `integrity.test.ts:61,97,185`.

**What works (source-verified).** Future stores are rejected for both access modes; legacy writable stores are upgraded before any handle is returned; read-only access cannot migrate; snapshot reads re-verify hashes and invariants. The suspected "read path skips migration and loads pre-v5 rows" seam is not present through `openRunStore`.

**What is broken/missing for an agent.**
1. Neither version is observable through a dispatcher tool (Stages 1-2).
2. `assertStateInvariants`'s schemaVersion gate cannot reject a legacy/future store (Stage 1/6) — doc wording should be corrected.
3. v10 row hashes are not backfilled, so migrated legacy postings/events remain unverifiable (Stage 5).
4. Low-level helpers can be called with a raw `Database` and bypass the open-time gate (Stage 6); commit paths re-read version only for SQL selection, not rejection (Stage 7).
5. **Probe blocker:** `bun` unavailable; no store open/migration probe or `bun test` execution was performed.

**Settlement verdict.** The gate is live, forward-only and fail-closed at the store boundary in source; remaining work is migration completeness, helper encapsulation, and agent observability. See [findings-and-fixes.md](findings-and-fixes.md).

**Evidence class:** source-verified. No runtime probe run.
