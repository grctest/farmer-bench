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
| F-50-2 non-unique index | source-verified | Yes |
| F-50-3 unverified prompt cache | source-verified | Yes |
| F-50-4 dead cached API | source-verified | Yes |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No runtime probe was authorized or performed.
