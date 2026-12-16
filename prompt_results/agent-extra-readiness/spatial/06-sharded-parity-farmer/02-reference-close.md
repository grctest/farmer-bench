# Stage 2 — Reference close

Question: capture `nightCloseSync` output and its `hashF32` fingerprint on a synthetic input.

## What works

- **source-verified** `nightCloseSync` (`parallel/pool.ts:39-50`) returns
  `{ value: referenceNightClose(rasters, layers, herd, cellsPerField), workers: 0, fallback: true }`.
- **source-verified** `referenceNightClose` (`parallel/kernels.ts:51-67`) is the single reference authority: it sums every raster sequentially with `gridShardSum`, sums the herd, and returns
  `gridSum/(cellsPerField*fields) + herdSum/max(1, herd.length)/1000`.
- **source-verified** `hashF32` (`kernels.ts:73-84`) is an FNV-1a 32-bit hash over the exact float64 bytes of each value, yielding a stable 8-hex fingerprint.
- **source-verified** the harness computes `syncDigest = hashF32([syncClose.value])`
  (`validity/performance.ts:549`).

## Gaps

- The fingerprint hashes a single scalar (`[value]`), so it fingerprints the final value, not the per-cell array; it cannot localize a divergence to a shard.

## Fix

- Hash the per-shard partial vector as well (or compare partials directly) to attribute a divergence.
