# Stage 1 — Orientation

Question: under `--seed 1`, which close path does a run use, and is there any tool that varies worker count?

## What works

- **source-verified** the default Night close does not call either parity path: `grid-tick.ts` closes cells inline via `closeDayCell` and only builds a parity notice when `shardParityCheckEnabledFor(state.runConfig)` (or a per-call option) is true (`grid-tick.ts:1516-1520`).
- **source-verified** the shard-parity notice (`shardParityNoticeForEntry`, grid-tick.ts:1460-1485) runs `nightCloseSync` and `nightCloseShardedInline` with `GRID_SHARD_PARITY_SHARD_COUNT = 4` and publishes a `GRID_SHARD_PARITY` notice with both values and `bitIdentical`.
- **source-verified** no tool exposes a worker-count or shard-count argument; the only shard knob is the run-config flag read by `run-config.ts#shardParityCheckEnabledFor` (:348-350).

## Gaps

- No CLI or tool sets `shardParityCheckEnabled` (grep of `src/` shows only the getter and the grid-tick read), so the notice is unreachable in a default run unless a caller constructs the run config programmatically.

## Fix

- Expose the flag through a diagnostic tool or the run config CLI, or run the parity check on a sampled cadence by default and publish the result.
