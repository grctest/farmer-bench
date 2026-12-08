# Findings and fixes - schema version migration gate

Ranked Critical / High / Medium / Low. Counts: Critical 0, High 0, Medium 1, Low 2 (1 original Low + 1 enhancement-pass finding).

## FB11-M1 (Medium, corrected: no version assertion at all) - Snapshot row parser accepts a null state hash without a v5 version check

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (lines 328-350); `#readSnapshotImpl` (361-377); `#readWatermarks` (111-...)
- Why: The v5 watermark is enforced only where rows are *appended* (`readSchemaVersion(db) >= 5`, line 149) and at store open (`run-store.ts:305-311`). `parseSnapshotRow` never consults the version: `const stored = row.state_hash ?? null; if (stored !== null && stored !== recomputed) {...}`. A null hash is treated as "genuinely old" and the row is returned after only invariant validation. `readSnapshotImpl` takes a raw `Database`, so any caller that obtains a connection without going through `openRunStore` (a test harness, an ops script, a future helper) can read pre-v5 rows without the `>= 5` gate. The doc claim that the watermark gate protects reads is therefore only true transitively.
- Exact fix: thread the schema version into `parseSnapshotRow` (or have it read `PRAGMA user_version` itself) and throw a `PersistedDataError` when `state_hash` is null and `version < 5`. Alternatively make `readSnapshotImpl` assert `readSchemaVersion(db) >= 5` before selecting rows. Add a test that a v4 store with a null hash cannot be read via the low-level helper.
- Positive regression scenario: open a v4 row set through the low-level reader; expect a version error, not a parsed state.
- Negative regression scenario: a fully migrated v10 store reads normally, and a legacy store opened via `openRunStore` (which migrates) also reads normally.
- Corrected (scope): `parseSnapshotRow` performs no version check at all (`snapshot-storage.ts:328-350`, source-verified), so the same hole exists for a *future* store: a row from a newer schema is parsed and invariants-checked as if it were current. `readOpeningStateImpl` also funnels `run_opening` rows through it (`run-store.ts:918-930`). The null-hash/v5 case is one instance of a missing lower-and-upper version gate, not the whole finding.
- Improved fix: assert the version is inside `[5, MIGRATIONS latest]` (not just `>= 5`) in `parseSnapshotRow` or in every raw-`Database` reader, and share the bound with FB11-L1's `assertSupportedSchemaVersion`. Coordinate with postcommit-immutability F-06-1/F-06-3: failing closed on a null hash requires the row-hash backfill to land first.

## FB11-L1 - `readSchemaVersion` is a published helper with no self-contained supported-version gate

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#readSchemaVersion` (lines 23-27)
- Why: It returns the raw `PRAGMA user_version` and relies on every caller to compare against `MIGRATIONS`' last version. The comparison is duplicated in `migrate` (`run-store.ts:823-828`) and `assertCurrentSchema` (`861-871`), and the watermark callers compare only lower bounds (`>= 5`, `>= 10`). A new caller can easily forget the upper-bound check. This is the "published helper without its own enforced contract" pattern.
- Exact fix: add `assertSupportedSchemaVersion(db)` (or an optional `{ max }` argument to `readSchemaVersion`) and route `migrate`/`assertCurrentSchema`/watermark reads through it so "supported" has one definition.
- Positive regression scenario: a store at version 999 is rejected by every helper.
- Negative regression scenario: a store at the latest version passes.
- Re-verified: `readSchemaVersion` is still the raw PRAGMA read (`snapshot-storage.ts:23-27`, source-verified) and the comparison is still duplicated in `migrate` (`run-store.ts:821-828`) and `assertCurrentSchema` (`859-872`).

---

## New findings (enhancement pass)

## NEW-01 (Low) - v10 adds `row_hash` without backfilling existing ledger/event rows

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/persistence/migrations.ts` (192-204); `src/farmbench/persistence/snapshot-storage.ts#parseHashedRow` (233-248); `src/farmbench/persistence/run-store.ts#migrate` (830-855).
- Why: the forward migration adds the `row_hash` columns and dedup indexes but never computes a digest for rows written before v10, and `parseHashedRow` accepts a null digest (`snapshot-storage.ts:239`). A migrated legacy store therefore reports schema v10 while its ledger/event evidence stays unverifiable. Only `state_snapshot.state_hash` is backfilled (`run-store.ts:971-995`).
- Fix: add a v11 migration that recomputes each ledger/event `row_hash` from its payload, then treat a null digest as an error. This is the same root cause as postcommit-immutability-farmer F-06-1: define the fix once (canonical owner F-06-1) and cross-link, do not implement two different backfills.
- Regression: positive - a migrated legacy row with a tampered payload is rejected after the backfill. Negative - an untouched legacy row still reads back identical and the latest version is still `MIGRATIONS`' last entry.

---

## Enhancement pass summary

| ID | Disposition |
| --- | --- |
| FB11-M1 | Corrected: no version assertion at all (also affects future-version rows and `run_opening`); severity unchanged (Medium); fix improved to a shared lower+upper bound |
| FB11-L1 | Confirmed (`snapshot-storage.ts:23-27`, `run-store.ts:821-872`) |
| NEW-01 | New Low: v10 row-hash backfill gap; canonical ID F-06-1 in postcommit-immutability-farmer |

Counts: confirmed 1, corrected 1, invalidated 0, superseded 0, needs-runtime 0,
new 1. Fixed setup: seed 42, current ruleset, "standard diversified farm",
365 days; runtime not re-probed.
