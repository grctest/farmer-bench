# Findings and fixes - schema version migration gate

Ranked Critical / High / Medium / Low. Counts: Critical 0, High 0, Medium 1, Low 1.

## FB11-M1 - Snapshot row parser accepts a null state hash without a v5 version check

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (lines 328-350); `#readSnapshotImpl` (361-377); `#readWatermarks` (111-...)
- Why: The v5 watermark is enforced only where rows are *appended* (`readSchemaVersion(db) >= 5`, line 149) and at store open (`run-store.ts:305-311`). `parseSnapshotRow` never consults the version: `const stored = row.state_hash ?? null; if (stored !== null && stored !== recomputed) {...}`. A null hash is treated as "genuinely old" and the row is returned after only invariant validation. `readSnapshotImpl` takes a raw `Database`, so any caller that obtains a connection without going through `openRunStore` (a test harness, an ops script, a future helper) can read pre-v5 rows without the `>= 5` gate. The doc claim that the watermark gate protects reads is therefore only true transitively.
- Exact fix: thread the schema version into `parseSnapshotRow` (or have it read `PRAGMA user_version` itself) and throw a `PersistedDataError` when `state_hash` is null and `version < 5`. Alternatively make `readSnapshotImpl` assert `readSchemaVersion(db) >= 5` before selecting rows. Add a test that a v4 store with a null hash cannot be read via the low-level helper.
- Positive regression scenario: open a v4 row set through the low-level reader; expect a version error, not a parsed state.
- Negative regression scenario: a fully migrated v10 store reads normally, and a legacy store opened via `openRunStore` (which migrates) also reads normally.

## FB11-L1 - `readSchemaVersion` is a published helper with no self-contained supported-version gate

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#readSchemaVersion` (lines 23-27)
- Why: It returns the raw `PRAGMA user_version` and relies on every caller to compare against `MIGRATIONS`' last version. The comparison is duplicated in `migrate` (`run-store.ts:823-828`) and `assertCurrentSchema` (`861-871`), and the watermark callers compare only lower bounds (`>= 5`, `>= 10`). A new caller can easily forget the upper-bound check. This is the "published helper without its own enforced contract" pattern.
- Exact fix: add `assertSupportedSchemaVersion(db)` (or an optional `{ max }` argument to `readSchemaVersion`) and route `migrate`/`assertCurrentSchema`/watermark reads through it so "supported" has one definition.
- Positive regression scenario: a store at version 999 is rejected by every helper.
- Negative regression scenario: a store at the latest version passes.
