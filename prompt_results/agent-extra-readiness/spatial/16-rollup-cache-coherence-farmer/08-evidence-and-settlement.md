# Stage 8 — Evidence and settlement

**Verdict: PARTIAL.** Engine evidence (cache invalidation, recomputation, `qDayRollup` sensitivity) is reproducible in-process; no seed-1 365-day coherence evidence was obtainable here, and the telemetry that would show it in-season is not agent-visible.

**Doc intent.** `lat.md/spatial-realism.md#Parallel determinism and caching` and `lat.md/validity.md#Calibration and performance` treat cache hits as memo-only so determinism is preserved; prompt asks whether a fixed-seed year produces observable evidence that coherence holds or the memo is never consulted.

**Source-verified.** The memo is consulted exactly once per live reader (`get_grid_status.zoneMoistureMm`, `grid.ts:60`) and invalidated on dirty ticks (`grid-tick.ts:665`) and zone commits (`scheduler/index.ts:1012`). `sessionSpatialTelemetry` (`session-commit.ts:45-58`) records `checksum`, `rollupCache` stats and all live scopes; this is persisted in season result `operatorTelemetry` (`season/attempt.ts:646`), which is harness evidence rather than agent input. `withObservationRounds` (`tools/tool-codes.ts:114-128`) strips everything except round counts from the agent's `get_observation` payload. Tests `tests/unit/parallel-rollup-cache.test.ts` cover miss/hit/bump/notify and are named by the prompt, but could not be run.

**Runtime-probed.** Init/hit/dirty/notify/recompute and `qDayRollup` sensitivity results are recorded in stages 2–5. No 365-day probe was run (bun absent; `bun:` ESM scheme failure under Node), so no claim about memo consultation frequency over 1,460 ticks is made.

**Agent impact.** Coherence holds in the engine, but the agent cannot observe a bump before `end_phase` — the exact window in which it would need to trust a zone mean.

**Fix.** Forward `rollupCache` + `spatial.checksum` through `withObservationRounds` and add a seed-1 season assertion that `bumps > 0` and no cached value predates the latest version.
