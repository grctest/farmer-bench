# Stage 1 — Orientation

**Lens / persona.** An AI agent runs a 365-day, four-phase season (`DAYS_PER_CROP_YEAR = 365`,
`PHASES_PER_DAY = 4`, `TICKS_PER_CROP_YEAR = 1460`, `lat.md/core-primitives.md#Calendar`) and wants
to know which Night-close path a run uses and whether it can vary worker count through tools.

## What works (source-verified)

- The default fixed seed is `'1'`: `src/farmbench/settings.ts#resolveSeed` returns the fallback
  `'1'` in `seedMode: 'fixed'` (documented in `lat.md/public-api.md#Settings`). So a `--seed 1`
  run is the reproducible baseline — but **the parity harness does not use it**.
- `src/farmbench/validity/performance.ts#runPerformanceProfile` (line 521) builds its own run with
  the hardcoded seed `'performance-profile'` and uses a fixed synthetic input
  (`syntheticNightCloseInput`, lines 489–508: one raster of 1024 values `((i % 17)+1)/17`,
  `layers: 1`, a 128-head herd). It accepts only `{ samples, warmupSamples }` (line 516) — there
  is **no seed or worker-count parameter** on the public profile surface.
- `lat.md/cli-and-operations.md#Command surface` (line 17) documents four value-less run switches,
  including `--shard-parity`. Source chain is live:
  `src/farmbench/cli/args.ts:150` (`switchFlag('--shard-parity','shardParityCheckEnabled')`) →
  `src/farmbench/cli/commands/run.ts:86,189-190` (`strictFlags`) →
  `src/farmbench/engine/facade.ts:178-179` (`CreateRunOptions`) →
  `src/farmbench/engine/run-config.ts:272-273` (stamps `shardParityCheckEnabled` only when true) →
  `src/farmbench/engine/spatial/grid-tick.ts:1586-1588` → notice emission at `:1631-1639`.
- No tool in `src/farmbench/tools/**` declares a worker-count or shard-count argument. The only
  matches for `workers` in that tree are labour records (`state.labour.workers`), not thread
  counts (grep of `workerCount|shardCount|shard_count|workers` under `src/farmbench/tools`).

## What is broken or missing for an agent

- **The agent cannot select a worker count through the tool surface.** The only knobs are an
  operator CLI flag (`--shard-parity`, which selects a *fixed* 4-shard notice) and bench flags
  (`scripts/bench/parallel-bench.ts:121` `--workers 0,1,2,4,8`). A provider driving `invokeTool`
  never touches either. This is consistent with `lat.md/validity.md#Performance profile evidence`
  ("no worker-count knob on the public tool surface").
- **`--seed 1` does not feed the parity verdict.** The harness input and seed are hardcoded, so a
  fixed-seed run and the parity result are decoupled. An agent cannot reproduce the published
  parity case *for its own run* from the tool surface.

## How to fix

- If the benchmark intends agents to observe per-run parity, expose a read-only tool (e.g.
  `get_grid_shard_parity`) that returns the notice metadata for the current run, rather than
  requiring an operator CLI flag. Keep it advisory and label the fixed shard count.
- Document explicitly in the tool/README surface that `--seed 1` controls simulation only; the
  parity harness is seed-independent by construction.

## Evidence

source-verified (file/symbol + caller chain above). No runtime probe executed.
