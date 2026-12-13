# Stage 5 - Evidence

Question: does the profile artifact carry platform/CPU metadata and a before/after p95 with a hash-parity proof?

## What works

`PerformanceProfile` (`src/farmbench/validity/performance.ts:230-241`) carries `schemaVersion`, `generatedAt`, `platform` (`process.platform-process.arch`), `nodeVersion`, optional `cpuModel`, optional `loadAvg1`, warmup/timed sample counts and the samples. Each sample (`performance.ts:212-229`) carries wall/CPU/heap figures plus p50/p95/max, and the grid sample carries `parity` and `parities` with `syncValue`/`shardedValue`, `bitIdentical`, sync/sharded digests and worker counts (`performance.ts:433-460`). The artifact is hashed and written by `--profile --out` (`scripts/validity-gates.ts:309-314`).

## What is broken

- `cpuModel` is optional and falls back to `'unknown'` (`performance.ts:581-585`), so a profile can be comparable-looking without real hardware metadata.
- The "hash-parity proof" is a checksum of one value from one synthetic input with `layers: 1`; it proves nothing about multi-layer or odd-sized rasters (stage 2).
- There is no before/after pair for realism on versus off; the profile is a single snapshot.

## Fix

Make `cpuModel` required (fail if unavailable), add the layer-aware parity cases, and record a realism-on/realism-off pair with hashes and NAV.

Runtime: not re-probed.
