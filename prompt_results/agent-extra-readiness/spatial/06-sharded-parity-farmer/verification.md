# Verification

## What was verified

- `nightCloseSync` and `nightCloseShardedInline` are distinct code paths sharing
  `referenceNightClose`/sorted-merge recombination.
- `nightCloseShardedInline` accepts a caller shard count and is exercised at 1, 2, 4, 8.
- `runPerformanceProfile` records per-shard-count parity with `Object.is` and digests, and
  the parity result is consumed by the performance gate.
- Neither path touches `FarmState`.
- `verifyNightCloseParity` has no live caller.

## What was not verified

- No benchmark was executed: **runtime not re-probed** (brief forbids running the check
  chain and no probe was authorized).
- Whether the 18-layer parity notice currently reports "holds" or "diverges" was not
  observed; SP-01 is proven by source shape, not runtime.

## Queries used

- `rg "nightCloseSync|nightCloseShardedInline|verifyNightCloseParity|benchNightClose|referenceNightClose|hashF32" src`
- `rg "GRID_SHARD_PARITY_SHARD_COUNT|NIGHT_CLOSE_PARITY_SHARD_COUNTS" src/farmbench`
- `rg "grid_night_close|nightClose|sharded|sync|hashF32|runPerformanceProfile" src/farmbench/validity/performance.ts`

## Evidence summary

- source-verified: 3 findings + the positive path facts
- committed-artifact: 0
- runtime-probed: 0
- historical: 0

## Fixed setup

seed 42, ruleset `realism_v1`, "standard diversified farm", 365 days. The prompt's
`--seed 1` shorthand was not run.
