# Stage 7 — Run-state effect

Question: does either close path mutate canonical run state at all, or is it purely a benchmark computation?

## What works

- **source-verified** both are pure over their inputs: `nightCloseSync(input)` and
  `nightCloseShardedInline(input)` take a `NightCloseInput` (rasters, layers, herd, cellsPerField,
  fieldIds, herdId, shardCount) and return `NightCloseResult { value, workers, fallback }`; neither
  receives `FarmState` or a session (`pool.ts:39-96`).
- **source-verified** the runner notice builds them from live raster arrays but only reads them
  (`grid-tick.ts:1460-1485`); no result is written back to state.
- **source-verified** the validity harness only measures and records (`performance.ts:548-585`).

## Gaps

- Because nothing touches state, any framing of parity as protecting `stateHash` across close
  paths would be unsupported; the only product is the scalar `value` and its notice.

## Fix

- None; keep parity framed as a value-identity check, not a state-hash check.
