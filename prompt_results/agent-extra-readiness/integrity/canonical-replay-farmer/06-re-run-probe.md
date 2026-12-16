# Stage 6 — Re-run probe

Question: run the same fixed seed twice and compare hashes, frames and manifest byte-for-byte.

## What works

- Determinism is structural: all draws are `(seed, stream, day, phase, index)` addressed (`src/farmbench/core/rng.ts#uniform`), systems run in one canonical order (`tick.ts#CANONICAL_SYSTEM_ORDER`), and canonical JSON ignores key insertion order.
- The golden no-op canary asserts 24 consecutive `snapshot(run).stateHash` values plus seed, catalog hash, initial hash and final clock (`tests/golden/noop-run.test.ts`, `tests/golden/canary-hashes.ts`), which is exactly a byte-for-byte re-run comparison over the pinned window (committed-artifact).
- `writeRunManifest` uses `manifestTimestampFromClock`, not wall-clock time, so the manifest JSON is reproducible.

## What is broken or missing

- A full-year double run is not covered by the canary (24 ticks); the nightly harness's double-run covers day-granularity drivers instead (`lat.md/validity.md#Nightly harness`). No re-run was executed here (Bun absent).

## Evidence

- Source-verified determinism inputs; committed-artifact golden canary.
