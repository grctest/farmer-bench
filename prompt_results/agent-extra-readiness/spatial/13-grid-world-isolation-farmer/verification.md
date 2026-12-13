# Verification (13 — Grid-world isolation farmer)

## Mode

Source-only audit under `prompt_results/_rerun/RULES.md`. The prompt suggests two-session smoke runs, `bun test tests/unit/parallel-rollup-cache.test.ts` and `bun scripts/bench/parallel-bench.ts`; the batch rules forbid runtime probes, full test suites and check chains, so none were run. Runtime behavior is **not re-probed**; every claim is source-traced.

## Context read

- `README.md` (project root)
- `lat.md/spatial-realism.md#Grid truth`, `#Parallel determinism and caching`
- `lat.md/architecture.md#Run lifecycle`
- Source: `engine/spatial/grid-tick.ts`, `engine/spatial/parallel/rollup-cache.ts`, `engine/agronomy.ts`, `engine/systems.ts`, `runner/dispatcher.ts`, `runner/session-commit.ts`, `runner/session-snapshot.ts`, `tools/registry/grid.ts`

## Checks performed

- `rg` caller graph for `createGridWorld`, `gridWorld`, `markRollupDirty`, `createRollupCache`, `cachedZoneMean`, `notifyZoneCommits`, `liveRollupCacheStats`, `lastGridTickStats`, `resetGridTickStore`.
- Read world/store/cache allocation, key construction and cache-key construction.
- Traced session creation → systems → agronomy → grid tick; and rollback cloning.

## Environment

No I/O errors (EIO) on the paths read. No files outside the target folder were modified.
