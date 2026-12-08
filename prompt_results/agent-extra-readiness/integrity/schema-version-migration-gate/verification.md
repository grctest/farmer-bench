# Verification - schema version migration gate

## What was verified

- `readSchemaVersion` reads `PRAGMA user_version` (`snapshot-storage.ts:23-27`).
- `openRunStore` calls `assertCurrentSchema` for read-only and `migrate` for writable (`run-store.ts:305-311`).
- `migrate` rejects future versions (`824-828`) and applies each missing migration transactionally (`830-855`), with special backfills for v3, v5 and v8.
- `assertCurrentSchema` rejects both newer (`862-866`) and older (`867-871`) versions.
- `MIGRATIONS` is the single ordered source of truth, latest = last entry (`migrations.ts:12-205`).
- Watermark gates `>= 5` and `>= 10` exist in the append paths (`snapshot-storage.ts:149,163`).
- `parseSnapshotRow` accepts a null `state_hash` with no version check (`328-350`).
- Committed tests: `tests/unit/persistence/run-store.test.ts:30` (unversioned migrate), `:114` (per-version), `:282` (newer rejected), `:295` (readonly does not migrate).

## What was not verified

- No 365-day run, no live store open at a legacy/future version, and no dispatcher probe were executed. Runtime is **not re-probed**. No model provider was invoked.
- The test file was inspected for names/lines, not executed.

## rg queries used

- `schemaVersion|assertCurrentSchema|migrate` over `run-store.ts` (7 matches).
- `readSnapshotImpl|parseSnapshotRow|readWatermarks|readLatestSnapshotImpl` over `src/farmbench` (16 matches).
- `migrat|schema|user_version|readonly|newer` over `tests/unit/persistence/run-store.test.ts` (27 matches).

## Evidence summary

Source-verified: 2 findings (1 Medium, 1 Low). Committed-artifact: the migration tests. The core open-time gate was found fully functional.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime result: not re-probed.

## Enhancement pass

Re-verified against current source on 2026-12-07:

- `readSchemaVersion` is still the raw `PRAGMA user_version` read
  (`snapshot-storage.ts:23-27`); `migrate` and `assertCurrentSchema` still
  duplicate the bound (`run-store.ts:821-872`); open still migrates writable
  stores and asserts read-only ones (`run-store.ts:305-311`).
- `parseSnapshotRow` still has no version check (`snapshot-storage.ts:328-350`),
  and `readOpeningStateImpl` routes `run_opening` through it
  (`run-store.ts:918-930`) - so the missing gate also covers future versions.
- `MIGRATIONS` still ends at v10 (`migrations.ts:12-205`); the v10 entry adds
  `row_hash` without a backfill (192-204), and `parseHashedRow` still accepts a
  null digest (`snapshot-storage.ts:239`).
- Committed tests inspected by name only: `tests/unit/persistence/run-store.test.ts:30,114,282,296`
  (migrate, per-version, newer rejected, readonly does not migrate).

Could not re-verify: an actual store opened at a legacy/future version, and the
365-day season - runtime not re-probed.

Queries used: `schemaVersion|assertCurrentSchema|migrate`,
`readSnapshotImpl|parseSnapshotRow|readWatermarks`, `row_hash|MIGRATIONS`,
`newer|readonly|version` over `tests/unit/persistence`.

Evidence-class summary: all enhancement claims are source-verified or
committed-artifact; no runtime-probed claims changed.
