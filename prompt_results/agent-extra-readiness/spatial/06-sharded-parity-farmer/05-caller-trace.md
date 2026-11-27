# 5 — Caller trace

Neither close path is reachable from a runner tick; their live callers are validity/bench code only.

- `[SOURCE]` `nightCloseSync` callers: `src/farmbench/validity/performance.ts:368`, `scripts/bench/parallel-bench.ts:177,234,294`, `scripts/bench/parallel-workers.ts:41,222`, `scripts/bench/year-proof.ts:136,167`. `nightCloseShardedInline` callers: `performance.ts:369,378`, `parallel-workers.ts:42,223`. `referenceNightClose` caller: `pool.ts:43` only.
- `[SOURCE]` `recombineNightClose` callers: `pool.ts:90`, `parallel-workers.ts:79,284`. Repo-wide grep over `src/farmbench/runner/**/*.ts` finds no reference to any close/shard symbol; `get_grid_status` (`tools/registry/grid.ts`) reads live rasters but never calls a Night-close comparison.
- `[SOURCE]` `src/farmbench/engine/agronomy.ts:1652` calls `applyGridTickToState`; `closeNightChunks` (`grid-tick.ts:677-800`) calls the *cell* kernel `closeDayCell` (`kernels.ts:271`), not the *parity* close in `parallel/pool.ts`. These are separate mechanisms sharing no code.
- `[SOURCE]` `runPerformanceProfile` (`performance.ts:335`) itself has zero callers in `src/`, `scripts/`, or `tests/`; it appears only in `scripts/unused-exports-baseline.json:245`. `scripts/validity-gates.ts` calls `runPerformanceSuite()` instead, which never touches either close path.

**Works:** the call chains that exist are real and testable. **Broken for an agent:** no production or nightly publisher reaches them, so no parity result can influence a run or a release gate. **Fix:** wire `runPerformanceProfile` + `comparePerformanceProfile` into `scripts/validity-gates.ts#runSelfCheck`/`#runCollection` and into `ValidityEvidence`; remove the export from the unused baseline; add a CLI command that emits the verdict.
