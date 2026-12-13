# Stage 1 — Orientation

Question: under `--seed 1`, trace which close path a run uses; confirm there is no tool that varies worker count.

## Source evidence

- The live Night close of a grid run is `closeNightChunks` → `closeDayCell` (`src/farmbench/engine/spatial/grid-tick.ts:1040-1080`) called from `applyGridTickToState` (agronomy system, `agronomy.ts:2219`). It does not use `nightCloseSync` or `nightCloseShardedInline`.
- `nightCloseSync`/`nightCloseShardedInline` (`src/farmbench/engine/spatial/parallel/pool.ts`) are used by:
  - `shardParityNoticeForEntry` (`grid-tick.ts:1085-1130`), only when the opt-in `shardParityCheckEnabled` flag is on, with `GRID_SHARD_PARITY_SHARD_COUNT = 4`.
  - `runPerformanceProfile` (`validity/performance.ts:432-474`) for the validity profile.
- There is no tool in the registry that sets a worker or shard count. `shardCount` (`parallel/shards.ts#shardCount`) is a planning helper, and `shardCount` on `NightCloseInput` is supplied in code, not by an agent.
- `--workers=0` is a CLI concept mapped to the single-threaded fallback (`lat.md/spatial-internals.md#Shards and reference close`); it is not a tool argument.

## What is missing

- The agent has no way to request or observe a shard count. Parity is an operator/validity concern only.

## Assessment

The orientation is clear: runs close through `closeDayCell`, the parity pair is diagnostic, and no tool varies worker count.

Runtime behavior: **not re-probed**.
