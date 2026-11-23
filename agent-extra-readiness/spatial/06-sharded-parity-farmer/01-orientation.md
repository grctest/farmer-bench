# Stage 1 — Orientation

## Question

Under `--seed 1`, which night-close path does a run actually use, and can an agent see or vary worker count through the public tool surface?

## What an agent can observe

The `smoke --seed 1` probe advances four phases (`finalClock {day:2,phase:"morning",ticks:4}`) and explicitly reports it "does not run farm mechanics and is not a scored benchmark run." The run lifecycle is `createRun → endPhase → runTick` (`src/farmbench/engine/facade.ts#createRun`, `#endPhase`; `src/farmbench/engine/tick.ts#runTick`). Neither `tick.ts`, `facade.ts`, nor any file under `src/farmbench/runner/` imports a night-close/shard symbol — a repo-wide grep over `src/farmbench/runner/**/*.ts` for `nightClose|referenceNightClose|gridShardSum|herdShardSum|recombineNightClose|planGridShards|planHerdShards|hashF32|benchNightClose` returned **no files**.

The public tool registry exposes 427 tools. Filtering their names for a compute-worker control returned only `set_workers_comp`, which is a workers'-compensation insurance flag in `src/farmbench/tools/registry/labor-payroll.ts`, not a thread/worker-count knob. Grid reads are `get_grid_status` and `report_grid_outage`. There is no `set_workers`, `--workers`, `shard_count`, or `night_close` tool.

## What works

- The standard `--seed 1` run is deterministic and advances the four-phase clock (`lat.md/simulation.md#Phase clock`).
- The two close paths are pure engine functions reachable by direct import and by tests/bench scripts; their metadata honestly reports `workers: 0, fallback: true` for the reference path and `workers: 1, fallback: false` for the inline path (probe).

## What is broken or missing for an AI agent

- **No orientation to parity.** No observation field, tool, or CLI command surfaces `nightCloseSync`/`nightCloseShardedInline`, their values, or a parity verdict. `buildObservation` has no parity field; `bun run farmbench --help` has no parity/perf subcommand.
- **No worker-count control exists on the public surface.** `lat.md/spatial-realism.md#Parallel determinism and caching:19-23` describes sharded vs single-threaded close, but an agent playing the published tool surface has no way to select a worker count or even observe that the comparison exists.
- The only worker-count surface is an operator bench flag: `scripts/bench/parallel-bench.ts:115` (`--workers 0,1,2,4,8`) and `scripts/bench/parallel-workers.ts#nightCloseParallel:34-42`.

## Fix

1. Add a read-only `get_night_close_parity` tool to `observabilityToolEntries` returning the last computed sync/sharded values, bit-identity, and the digest, so an agent can see the comparison.
2. If multi-worker parity is meant to be a public guarantee, add an explicit, validated `workers` option to the engine close input and a dispatcher/bench route that reaches `nightCloseParallel`; otherwise document that parity is operator-bench-only and remove the public "sharded close" claim.

## Evidence citations

Probe fields `toolCount`, `computeWorkerKnobToolNames`, `gridReadToolNames`, `sync.meta`, `sharded.meta`; `bun run farmbench smoke --seed 1`; `src/farmbench/tools/registry.ts#listTools:452`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/facade.ts#endPhase`; `lat.md/spatial-realism.md#Parallel determinism and caching:19-23`.
