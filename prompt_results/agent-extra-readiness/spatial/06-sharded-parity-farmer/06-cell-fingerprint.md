# Stage 6 — Cell fingerprint

`src/farmbench/engine/spatial/parallel/kernels.ts#hashF32:83-92` is now used in production: `src/farmbench/validity/performance.ts:9,391-392` computes `syncDigest` and `shardedDigest` from the scalar close values. `[SOURCE]` The stale "no production caller" finding is fixed.

## What the digest actually hashes

`hashF32` sets each value into a `DataView` with `setFloat32(..., true)` before FNV-1a (`:87-89`), so its input is float32 bits. `checksumScalar:95-97` rounds a value to 6 decimals. Both are coarser than a float64 raw-bit comparison. `[SOURCE]`

## `--seed 1` probe [RUNTIME]

- Harness ramp: `syncDigest = shardedDigest = c0b0ac4e`, `bitIdentical = true`.
- 32-cell ramp at `shardCount=4`: `Object.is(syncValue, shardedValue) = false` (1 ULP), yet both `hashF32([value])` digests are `2c3d9496` and both 6-dp checksums are `0.704393`.

## Works / broken / fix

Works: the primitive is deterministic and now published. Broken: the published digest cannot substantiate a bit-identical claim when values differ below float32 precision (F2). Fix: hash the 8 float64 bytes (`DataView.setFloat64`) or drop the digest fields and publish the exact double values plus `bitIdentical`.
