# Verification (16 — Rollup-cache coherence farmer)

## Mode

Source-only audit under `prompt_results/_rerun/RULES.md`. The prompt suggests a `--seed 1` smoke run, `bun test tests/unit/parallel-rollup-cache.test.ts` and `bun scripts/bench/parallel-bench.ts`; the batch rules forbid runtime probes, full test suites and check chains, so none were run. Runtime behavior is **not re-probed**; every claim is source-traced.

## Context read

- `README.md` (project root)
- `lat.md/engine-support.md#Zones and spatial readers`
- `lat.md/spatial-internals.md#Cell kernels`
- `lat.md/spatial-realism.md#Parallel determinism and caching`
- Source: `engine/spatial/parallel/rollup-cache.ts`, `engine/spatial/grid-tick.ts`, `engine/spatial/layers.ts`, `engine/spatial-nutrients-spray-health.ts`, `engine/scheduler/index.ts`, `engine/crop-zone-commit.ts`, `engine/crop-completion.ts`, `engine/crop-completion-harvest.ts`, `engine/observe-views.ts`, `runner/dispatcher.ts`, `runner/session-commit.ts`, `runner/session-snapshot.ts`, `tools/registry/grid.ts`, `tools/registry/observability.ts`

## Checks performed

- `rg` caller graph for `markRollupDirty`, `notifyZoneCommits`, `cachedZoneMean`, `cachedFieldRollup`, `zoneMean`, `qDayRollup`, `gridQualityFactorFor`, `rollupCacheStats`.
- Read cache creation, key construction, hit/miss/clear semantics.
- Traced the Night close write path and whether it bumps the cache.
- Traced `state.gridQuality` into settlement.

## Environment

No I/O errors (EIO) on the paths read. No files outside the target folder were modified.
