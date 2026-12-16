# Findings and fixes

Severity-ranked, all source-verified (no runtime probe; the Bun runtime is not installed here).

## F1 — LOW: storage helpers trust a raw `Database` instead of a migrated handle

- Where: `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents` (and the other exported row helpers) accept `db: Database` and gate legacy behaviour only on `readSchemaVersion(db) >= 5` (line 149). The migration gate lives in `src/farmbench/persistence/run-store.ts#openRunStore` (lines 303–340).
- Why it matters: a caller that opens a legacy database directly (tests, scripts, future code) reaches the pre-v5 fallback without `assertCurrentSchema`; the fallback is a full scan, which is safe for v3–v4 layouts, but a future layout would be misread.
- Fix: assert `readSchemaVersion(db) === MIGRATIONS.at(-1)?.version` at the top of the storage entry points, or type the parameter as a branded `MigratedDatabase` produced only by `openRunStore`.

## F2 — LOW: version gates are duplicated

- Where: `assertSupportedSchemaVersion` is called both by `openRunStore` (line 322) and again inside `migrate` (line 846).
- Why it matters: harmless today (belt-and-braces), but two authorities can drift.
- Fix: keep the pre-pragma check in `openRunStore` (it must run before WAL) and have `migrate` assert only the post-state.

## F3 — LOW: no schema version in the agent observation
- Where: `RunStoreReader.readSchemaVersion`/`expectedSchemaVersion` are operator API only.
- Fix: include both in run-detail/verification readouts so an operator sees the gate state without code.

## F4 — LOW: no committed legacy/future store probe
- Where: the unit harness exists but no artifact records its output.
- Fix: add a small scripted probe that creates a v4 store, opens it read-only (expects `RangeError`), opens it writable (expects migration to v10), and sets `user_version = 99` (expects `RangeError`).

## Verdict

Unsupported versions are rejected on both paths and forward-only migrations run before any read or commit through the store facade; the gate is bypassable only by bypassing the facade.
