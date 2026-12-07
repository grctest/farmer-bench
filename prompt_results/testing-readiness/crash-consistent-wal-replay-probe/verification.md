# Verification

## Evidence setup

- Seed: 42. Ruleset: current (`realism_v1`). Opening scenario: "standard diversified farm".
  Horizon: 365 days.
- Runtime: **not re-probed**. No `bun test`, no check chain, no model provider, no lat CLI.
- Evidence classes: source-verified only.

## What was verified

- WAL + `synchronous = FULL` configuration: `run-store.ts:308`.
- Single-transaction phase commit and snapshot cadence: `run-store.ts:1178-1211`.
- Watermark-based exactly-once ledger/event append and rollback rescan:
  `snapshot-storage.ts:111-160`.
- Snapshot dedupe on `(run_id, tick, state_hash)`: `snapshot-storage.ts:62-108`.
- Per-row hash verification on read: `snapshot-storage.ts:267-289`, `parseHashedRow`.
- Manifest and archive verification: `run-manifest.ts:77-135`, `archive.ts:226-257`.
- Atomic file writes (temp + fsync + rename): `atomic-write.ts:14-86`.
- Resume path: `replay.ts:189-287`.
- Absence of a per-Night-pass journal: `migrations.ts` table set, `run-store.ts` interface.

## What was not verified

- No process kill / reopen was performed (runtime not re-probed).
- No double-post was observed empirically; the claim is from watermark/row logic.
- Power-loss durability of the directory rename was not tested.

## Search queries used

- `rg -n "journal|replay|recover|watermark|checkpoint|truncate|BEGIN|transaction" src/farmbench/persistence`
- `rg -n "export function|STATE_HASH_MISMATCH|CATALOG|canonicalHash" src/farmbench/persistence/run-manifest.ts`
- `rg -n "export function|wal_checkpoint|checksum|rootHash" src/farmbench/persistence/archive.ts`
- `rg -n "function assembleNav|assertSafeInteger|Number\\.isFinite" src/farmbench/engine/scoring.ts`

## Evidence summary

Durability and exactly-once posting are source-verified; the literal per-pass journal is
absent. Verdict: **Partially functional**, Medium 1, Low 2.
