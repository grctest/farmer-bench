# Stage 8 — Evidence and settlement

Question: does the harness publish a comparison of two real implementations with a trustworthy verdict, or is parity asserted without evidence?

## What works

- **source-verified** `runPerformanceProfile` does compare two implementations on the same input: sync (`workers: 0, fallback: true`) vs inline sharded at 1/2/4/8 shards, with `Object.is` bit-identity, digests, worker counts and a per-shard-count `pass`, attached to the `grid_night_close` sample (`performance.ts:548-585`).
- **source-verified** the summary `parity` sets `pass` only if every shard count passed (`:576-584`).
- **source-verified** the sample is a committed validity artifact (`grid_night_close` is in the performance profile labels, `:582,717,724`).

## Gaps

- The parity verdict rides a *timing* sample; a consumer reading only `p50Ms` sees no parity, and the verdict is not a standalone published artifact.
- The only input is a single field/raster/herd, so multi-field bit-identity is unproven.
- `verifyNightCloseParity` - the obviously named parity API - is callerless and uses a tolerance-based comparison.

## Fix

- Publish the parity result as its own artifact (input description, per-shard values, digests, pass) and add the multi-field case; make `verifyNightCloseParity` bit-exact or remove it.
