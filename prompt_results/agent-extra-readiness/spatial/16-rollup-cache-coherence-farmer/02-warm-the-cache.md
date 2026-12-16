# Stage 2 — Warm the cache

Question: reading a zone mean through the cached entry point, does it miss once and then hit at the current version?

## What works

- **source-verified** `createRollupCache` starts at `version: 0` with empty `entries` (`rollup-cache.ts:44-57`), and each world gets a fresh cache (`grid-tick.ts:339-347`).
- **source-verified** `cachedZoneMean` computes the key with the current version, increments `misses` on a miss, stores `{ value, version }`, and on a second call with the same key/version increments `hits` and returns the stored value (`rollup-cache.ts:153-170`).
- **source-verified** the live reader is `tools/registry/grid.ts:72` (moisture mean per zone strip).

## Gaps

- There is no tool action that deliberately warms then re-reads within one call, so the hit/miss counters are only observable across calls.

## Fix

- None required; the counters are in the status payload.
