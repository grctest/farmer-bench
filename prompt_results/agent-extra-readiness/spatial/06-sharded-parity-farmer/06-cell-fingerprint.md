# Stage 6 — Cell fingerprint

## What works (source-verified)

- `src/farmbench/engine/spatial/parallel/kernels.ts#hashF32` (lines 84–95) is the single fingerprint
  authority named by `lat.md/spatial-internals#Shards and reference close`. It is FNV-1a over the
  **exact float64 bytes** of each value (line 88 `F64_VIEW.setFloat64(0, cellValue, true)`, then
  8 bytes folded at `:89-92`), returned as an 8-hex-digit digest (`:94`). Despite the name it hashes
  float64 bytes, so it distinguishes any two non-`Object.is` numbers — a strict bit-exact digest.
- The harness uses it on the scalar close value, not on a raster: `performance.ts:549`
  `syncDigest = hashF32([syncClose.value])` and `:563`
  `shardedDigest = hashF32([shardedClose.value])`. Both digests are published in every
  `NightCloseParity` entry (`performance.ts#NightCloseParity:206-207`) and surfaced in
  `comparePerformanceProfile` failure text (`performance.ts:771,799`).
- The actual **verdict** is stronger than the digest: `performance.ts:556` uses
  `Object.is(syncClose.value, shardedClose.value)` for `bitIdentical` and sets `pass: bitIdentical`
  (`:568`, `:574-580`). So the harness is bit-identity, not merely within tolerance.
- Grid-level hashing elsewhere (`src/farmbench/engine/spatial/grid.ts#hashCells`, documented in
  `lat.md/spatial-internals#Cell addressing and hashing`) is a separate FNV-1a over Float32 bits
  and is unrelated to this scalar parity digest; do not conflate them.

## What is broken or missing for an agent

- The runner notice uses a **different** fingerprint criterion.
  `grid-tick.ts#shardParityNoticeForEntry:1538-1540` computes both `bitIdentical` and
  `checksumIdentical` (via `kernels.ts#checksumScalar`, which is `Number(value.toFixed(6))`), but
  the message at `:1547` and the effective verdict use `checksumIdentical`. The comment at
  `:1535-1537` states explicitly that the 6 dp checksum "is the comparison that decides parity".
  So an agent-facing notice can read "parity holds" while `bitIdentical` is false. Finding M2.
- `pool.ts#verifyNightCloseParity:167-168` likewise uses `checksumScalar` (6 dp) and `===`, so its
  `identical` field would tolerate sub-1e-6 divergence — and it has no caller (M1).

## How to fix

- Make all three surfaces use one criterion: `Object.is` for bit identity (or `hashF32` digests
  compared for equality). In `shardParityNoticeForEntry`, set the message from `bitIdentical` and
  keep `checksumIdentical` only as a secondary, explicitly-labelled tolerance row.
- In `verifyNightCloseParity`, replace `checksumScalar(...)` comparisons with `hashF32`/`Object.is`
  and wire it to the harness (M1).

## Evidence

source-verified (`kernels.ts#hashF32:84-95`, `#checksumScalar:98-100`;
`performance.ts:549,556,563,568,574-580,771,799`; `grid-tick.ts:1535-1547`). Runtime not re-probed.
