# Stage 1 — Orientation

Under `--seed 1` the agent cannot see the resolved ruleset/spatial config and cannot pass the full flag set through the public CLI. `[SOURCE][RUNTIME]`

## What is exposed

- `bun run farmbench smoke --seed 1` [RUNTIME] → 4 phases, `stateHash e4f7b0d0…`; no config section in its output.
- `src/farmbench/cli/commands/run.ts:60-69` registers `--ruleset` and `--cellM` only; `:268-270` builds `spatial = {cellM}`. `[SOURCE]`
- `src/farmbench/tools/registry.ts` has no `get_run_config`; `src/farmbench/engine/observe.ts#buildObservation` has no `runConfig` slice (only `strict` at `:371`). `[SOURCE]`

## What is resolved internally

`src/farmbench/engine/facade.ts#createRun:96-163` calls `resolveRunConfig` (`:251-315`) only when `explicitConfig` is true; `isCanonicalStandardConfig:322-339` decides whether provenance is stamped. `[SOURCE]`

## Verdict

PARTIAL — the flags are live internally but not agent-observable (F1/F4 in [findings-and-fixes.md](findings-and-fixes.md)). Fix: add `--zones`/`--grid` and a read-only `get_run_config` tool, omitting the slice for canonical standard so hashes stay frozen.
