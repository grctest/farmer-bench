# Snapshot identity — hash-and-dedupe farmer

审计路径 2: a `(run_id, tick, state_hash)` row must be unique.

## Intent (lat.md)

`lat.md/remediation-state.md#Canonical state and persistence` and `lat.md/provenance-integrity.md#Snapshot integrity` require snapshot writes to deduplicate `(run_id, tick, state_hash)` so reflection/retry re-commits of identical state do not duplicate derived timeline rows.

## Current source

- `src/farmbench/persistence/snapshot-storage.ts:70-84` — `writeSnapshotImpl` computes `stateJson = canonicalStringify(state)` and `stateHash = sha256HexUtf8(stateJson)` (uncached), then `SELECT id FROM state_snapshot WHERE run_id = ? AND tick = ? AND state_hash = ? ORDER BY id LIMIT 1` and only inserts when no row exists (`:79-84`).
- The unique index on `(run_id, tick, state_hash)` remains in the migration table (`persistence/migrations.ts`).
- `src/farmbench/persistence/run-store.ts:863-869,920-922` uses the same unprefixed digest for its rows.

## Observed state / rejection codes / score effect

- **source-verified:** the documented dedupe key and unique index are intact; a repeated commit of identical state at the same tick reuses the existing row. No duplicate derived timeline id is produced by this path.
- **runtime-probed:** no SQLite write probe was executed (would modify files outside the assigned folders); conclusion is source-verified.
- **Caveat from F-1:** if a caller relies on the stale `stateHash` from `facade.ts` to decide *whether* to write, the dedupe key computed *inside* `writeSnapshotImpl` is still correct because that function re-serializes with uncached `canonicalStringify`. So the dedupe path itself is sound; the desynchronisation risk is upstream identity reporting (F-1), not row duplication here.
- Rejection codes: none specific; dedupe is silent reuse.

## Verdict

**GUARDED / PASS.** Snapshot identity enforcement matches the doc. No finding on this path.

## Fix (proposal only)

None required for dedupe. When fixing F-1, keep `writeSnapshotImpl` on the uncached serializer so its digest remains independent of the facade cache, and add a regression that commits identical state twice at one tick and asserts a single row.

**Evidence:** source-verified.
