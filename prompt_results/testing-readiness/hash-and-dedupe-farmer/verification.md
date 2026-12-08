# Verification

## What was verified

- `stateHash` uses uncached `canonicalHash` (`src/farmbench/engine/facade.ts:447-448`).
- `writeSnapshotImpl` serializes once without the identity cache and dedupes on `(run_id, tick, state_hash)` (`src/farmbench/persistence/snapshot-storage.ts:69-82`).
- The dedupe index is non-unique (`src/farmbench/persistence/migrations.ts:199-200`).
- `verifyRunArchive` rebuilds and compares canonical hashes (`src/farmbench/persistence/archive.ts:250-257`); `rootHash` is order-independent (`:149-157`).
- `sealManifestContentHashes` sorts by `runId` (`src/farmbench/season/manifests.ts:108-121`).
- `canonicalHashCached` has no caller outside its definition (`src/farmbench/core/canonical.ts:72`).
- `OBSERVATION_BODY_CACHE` is identity-keyed (`src/farmbench/providers/prompt.ts:482`, `:609-618`).

## What was not verified

- Runtime behavior: no test suite, check chain, dispatcher probe or model provider was run. "Runtime not re-probed."
- Actual duplicate-row rejection under concurrency (requires a live store).
- Replay hash equality on a real run (requires a sealed run directory).

## rg queries used

- `canonicalHashCached` over `src/farmbench/**/*.ts` -> 1 match (definition only).
- `stateHash|canonicalHash` over `src/farmbench/engine/facade.ts` -> lines 413, 429, 439, 447-448.
- `writeSnapshotImpl|\(run_id, tick, state_hash\)` over `src/farmbench/persistence/snapshot-storage.ts` -> lines 62, 79.
- `OBSERVATION_BODY_CACHE` over `src/farmbench/providers/prompt.ts` -> lines 482, 609, 613.

## Evidence summary

| Finding | Evidence class | Confirmed |
| --- | --- | --- |
| F-50-1 doc contradiction | source-verified | Yes |
| F-50-2 non-unique index | source-verified | Yes (scope corrected) |
| F-50-3 unverified prompt cache | source-verified | Yes |
| F-50-4 dead cached API | source-verified | Yes |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No runtime probe was authorized or performed.

## Enhancement pass

What was re-verified (all source-verified by direct file reads):

- `src/farmbench/engine/facade.ts:408-449` - `navSnapshot` and `snapshot`
  (identity-keyed NAV cache), `stateHash` = uncached `canonicalHash`.
- `src/farmbench/core/canonical.ts:1-160` - cache plumbing, verify flag, dead
  `canonicalHashCached` (`:72-76`).
- `src/farmbench/persistence/migrations.ts:192-205` - both dedupe indexes are
  plain `CREATE INDEX IF NOT EXISTS` (non-unique).
- `src/farmbench/persistence/snapshot-storage.ts:60-107` - one serialization,
  `SELECT ... ORDER BY id LIMIT 1` then `INSERT`.
- `src/farmbench/persistence/run-store.ts:874-995` - snapshot/opening hashes
  are `sha256HexUtf8(canonicalStringify(...))` on both write and read paths.
- `src/farmbench/persistence/archive.ts:135-257` - root hash over sorted
  entries; `verifyRunArchive` rebuilds and compares.
- `src/farmbench/season/manifests.ts:90-121` - sorted `runId` seal.
- `src/farmbench/providers/prompt.ts:460-639` - identity-keyed
  `OBSERVATION_BODY_CACHE`.
- `lat.md/persistence.md:27-33`, `lat.md/design-decisions.md:31-35`.

Grep/read queries used in this pass: `canonicalHashCached`,
`canonicalStringifyCached`, `idx_state_snapshot_dedup`, `OBSERVATION_BODY_CACHE`,
`STATE_HASH_MISMATCH|sha256HexUtf8`, plus reads of the files above. The
environment's grep is intermittently unreliable, so every result was confirmed
by a direct read.

What could not be verified: concurrent duplicate-row rejection and replay hash
equality (both need a live store or sealed run); runtime not re-probed.

Evidence-class summary for this pass: source-verified 4 dispositions;
committed-artifact 0; runtime-probed 0; historical 0. Dispositions: confirmed 3
/ corrected 1 / invalidated 0 / new 0.
