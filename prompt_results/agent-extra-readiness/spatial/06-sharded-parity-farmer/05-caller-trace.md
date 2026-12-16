# Stage 5 — Caller trace

Question: are both paths reached from the runner tick or only from bench/validity code?

## What works

- **source-verified** runner path: `spatial/grid-tick.ts:1465-1470` inside
  `shardParityNoticeForEntry`, reached from `applyGridTickToState` only when the shard-parity
  check is enabled (run config or per-call option, `:1516-1520`).
- **source-verified** validity path: `validity/performance.ts:548-585` (`runPerformanceProfile`)
  computes both closes and records the `grid_night_close` sample.
- **source-verified** bench path: `scripts/bench/parallel-bench.ts:177-294` and
  `scripts/bench/parallel-workers.ts:41-42,222-223` (workers 0 → sync, 1 → inline sharded).

## Gaps

- The runner wire is gated by a flag with no producer (orientation stage), so in practice the paths run only in bench/validity code.
- `verifyNightCloseParity` (`pool.ts:126-137`) has no caller anywhere in `src/`, `tests/` or `scripts/`.

## Fix

- Either delete `verifyNightCloseParity` or use it from the harness (with a bit-identical comparison), and give the runner flag a producer.
