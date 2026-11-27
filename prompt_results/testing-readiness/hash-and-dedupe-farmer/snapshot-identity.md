# Path 2 — Snapshot identity

**Verdict: GUARDED. The `(run_id, tick, state_hash)` key is checked before insert, so a re-commit of identical state reuses the derived row.**

## Intent

`lat.md/remediation-state.md#Canonical state and persistence` (lines 17-21) says snapshot writes deduplicate `(run_id, tick, state_hash)` in `writeSnapshotImpl` because reflection resolution and retries may re-commit identical state at the same tick, which would otherwise duplicate derived timeline ids. `lat.md/persistence.md#Run store` (lines 11-17) says snapshots are content-hashed.

## Reality (source-verified)

- `src/farmbench/persistence/snapshot-storage.ts:62-107` (`writeSnapshotImpl`):
  - `:72-73` — one `canonicalStringify(state)` result feeds both the stored `state_json` and `sha256HexUtf8(stateJson)` for the hash. The comment at `:69-71` explicitly says serialization omits the identity cache so an in-place mutation cannot yield a stale digest.
  - `:77-82` — `SELECT id FROM state_snapshot WHERE run_id = ? AND tick = ? AND state_hash = ? ORDER BY id LIMIT 1`; a hit returns the existing id **before** any insert or derived-row write.
  - `:83-101` — insert is a fresh prepared statement with `lastInsertRowid`; `:102-105` writes tasks, memory and grid snapshots only for the newly created row.
- `src/farmbench/persistence/migrations.ts:200` creates the unique index on `(run_id, tick, state_hash)`, so the dedup key is also enforced at the schema level.
- `src/farmbench/persistence/run-store.ts:338,486,1160` route all phase commits and run creation through `writeSnapshotImpl`; no parallel snapshot writer was found.

## Observed effect

Two commits of byte-identical state at the same tick cannot create two snapshot rows or two derived task/memory/grid id sets. This is the successful outcome expected by the prompt's check 2. **Source-verified only; no SQLite probe was executed** (Bun/`bun:sqlite` runtime unavailable in this shell).

## Design note

The stored digest is `sha256HexUtf8(canonicalStringify(state))`, **not** `canonicalHash(state)` (which prefixes `farmbench-canonical-json-v1\0`). `run-manifest.ts:61` writes `canonicalHash(state)` as the manifest `stateHash`. The two values are different by construction; each artifact is internally consistent, but a reader must not expect the snapshot column and manifest field to match. See [chain-validity.md](chain-validity.md).

## Classification

| Check | Class |
|---|---|
| Dedup key matches documented triple | guarded |
| Derived rows not duplicated on reused id | guarded |
| Digest formula uniform across artifacts | partial (two authorities, documented) |

**Runtime probe:** not run.
