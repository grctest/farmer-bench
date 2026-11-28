# Stage 1 — Orientation

Under `--seed 1` the agent sees a normal run; there is no public tool that varies worker or shard count. `[SOURCE]`

## What the agent can see

- `bun run farmbench smoke --seed 1` [RUNTIME] → `smoke_completed`, 4 phases, clock `day 2 / morning / tick 4`, `stateHash e4f7b0d0…`. This is a no-op clock smoke, not a scored season (`src/farmbench/cli.ts` smoke path).
- `src/farmbench/cli/commands/run.ts:60-69` registers only `--ruleset` and `--cellM` (`:268-270` passes `spatial = {cellM}`). `[SOURCE]`
- `src/farmbench/tools/registry.ts` has no worker-count setter; `set_workers_comp` in `tools/registry/labor-payroll.ts` is a workers'-compensation insurance flag, not a compute knob. `[SOURCE]`

## Which close path a run uses

A live run uses neither parity path: `src/farmbench/engine/agronomy.ts` → `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState:809` → `closeNightChunks:677` → `src/farmbench/engine/spatial/kernels.ts#closeDayCell:271`. The parity closes are reached only from `validity/performance.ts` and `scripts/bench/*`. `[SOURCE]`

## Verdict for this stage

PASS on orienting a seeded run; the worker-count question is answerable only by reading source, not through a tool. That is by design for the public surface, so it is recorded as F3 in [findings-and-fixes.md](findings-and-fixes.md) rather than as a broken tool.
