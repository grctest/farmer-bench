# Stage 8 — Evidence and settlement

A fixed-seed 365-day year must produce observable evidence that coherence holds.

## What works

`bun test tests/unit/parallel-rollup-cache.test.ts` passes 6/6; `bun scripts/bench/parallel-bench.ts` reports determinism true; `bun scripts/bench/tick-bench.ts` shows realism p95 0.907 ms with a live 3.7 MB raster. Session telemetry records `version`, `bumps`, `lastBumpReason`, `entries`, `hits`, `misses` per world scope.

## What is broken or missing for an AI agent

Evidence lands in operator telemetry/season results, not in an agent tool call. No seeded-season assertion compares `zoneMoistureMm` before and after a real tick through `invokeTool`, so an agent cannot prove coherence from the public surface.

## How to fix it

Emit a `rollupCache` block in the `get_grid_status` tool result and add a fixed-seed dispatcher test that warms a zone mean, applies a real tick, and asserts the re-read value changed with a bump recorded.

## Evidence

[runtime-probed] test/bench results in probe log; harness `cacheInvalidation` block. [source-verified] `dispatcher.ts:538-572`; `session-commit.ts:49-58`.
