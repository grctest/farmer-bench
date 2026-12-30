# 01 — Orientation (which close path does `--seed 1` use?)

## Contract from the docs

- `lat.md/spatial-realism.md#Parallel determinism and caching` — "Sharded Night close must be bit-identical to the single-threaded reference." `nightCloseSync` is the `--workers=0` fallback; `nightCloseShardedInline` is the sharded path; `recombineNightClose` is the shared sorted-merge recombination.
- `lat.md/spatial-internals.md#Shards and reference close` — `planGridShards`/`planHerdShards` build deterministic shards; `referenceNightClose` is "the single-threaded truth"; `hashF32` hashes results for parity checks; "no threaded fan-out lives in `engine/` — it is in `scripts/bench/parallel-workers.ts`".
- `lat.md/validity.md#Nightly harness` — the nightly harness does **not** gate grid parity ("The grid night-close parity figure is a bench-only comparison and is not one of these gates; see [[validity#Performance profile evidence]]").
- `lat.md/validity.md#Performance profile evidence` — `runPerformanceProfile` runs sync vs sharded at shard counts 1/2/4/8, publishes a digest per count, and the parity verdict is a release-gate input.

## What the current source actually does under `--seed 1`

1. The default run config leaves `shardParityCheckEnabled` unset. `shardParityCheckEnabledFor(config)` returns `config?.shardParityCheckEnabled === true` (`src/farmbench/engine/run-config.ts:354`), so `applyGridTickToState` (`src/farmbench/engine/spatial/grid-tick.ts:1577`) never enters `if (shardParityCheckEnabled)` (`grid-tick.ts:1638`).
2. The live Night close for a seed-1 season is therefore **`closeDayCell`** in `src/farmbench/engine/spatial/kernels.ts` (called from the tick in `grid-tick.ts`), which is single-threaded and has no sharded counterpart. Neither `nightCloseSync` nor `nightCloseShardedInline` is part of the live Night close.
3. The only season-time path that touches either helper is the **opt-in** notice `shardParityNoticeForEntry` (`grid-tick.ts:1524`), enabled only by `farmbench run --shard-parity` (`src/farmbench/cli/args.ts:150` → `src/farmbench/cli/commands/run.ts:201` → `createRun({ shardParityCheckEnabled: true })`).
4. There is **no tool that varies worker count** and no tool that exposes parity. `availableTools(session)` returned 520 tool names for a seed-1 session; the only names matching `worker|shard|parity|thread` are the farm-labour tools `hire_worker`, `promote_worker`, `set_worker_schedule`, `fire_worker`, `coach_worker`, `warn_worker`, `get_worker_performance`, `get_worker_exposure`, `set_workers_comp`, `train_worker` (probe 02, below).
5. `get_grid_status` (`src/farmbench/tools/registry/grid.ts:139`) publishes geometry, `liveChecksum`, LOD and cache telemetry, and work-order coverage — **no parity field** (probe 05).

## Runtime evidence (`--seed 1`)

`probes/probe-02-runner-reachability.seed1.ts` → `probes/probe-02-runner-reachability.seed1.out`:

- Default seed-1 run, one `endPhase`: `notices=0`, `GRID_SHARD_PARITY notices=0`, `stateHash=a0803e0b…`.
- Opt-in `shardParityCheckEnabled: true` seed-1 run, one `endPhase`: exactly one `GRID_SHARD_PARITY` notice on `F-001`, `day=1`, `phase=morning`, `shardCount=4`, `syncValue === shardedValue === 1.4939655844626594`, `bitIdentical=true`, `checksumIdentical=true`.
- Public tool surface: 520 tools; no worker-count/shard/parity tool (only farm labour "worker" tools).

## What works / what is broken for an AI agent

- **Works:** the opt-in notice is wired end-to-end and is reachable by an operator through `farmbench run --shard-parity`; it is deterministic and deduplicated per field (`NOTICE-GRID-SHARD-PARITY-<fieldId>`).
- **Broken / missing for an agent:** an agent playing a seed-1 season through the dispatcher gets **no parity signal at all** — the flag is CLI/run-config only, there is no `set_*`/read tool, and `get_grid_status` omits it. The "parity check" is also only a notice: it is recorded in `notices`, not in any scored or settled field.
- **Important scope note:** the comparison the notice performs is **not** the live Night close. `shardParityNoticeForEntry` feeds `LAYER_NAMES.map(name => entry.field.layers[name])` — 18 *per-layer* rasters of length `grid.cells` — with `layers: LAYER_NAMES.length` (18). `gridShardSum` strides by `layers` and reads `raster[i], raster[i+1], raster[i+2]` (`kernels.ts:27`), so the notice sums a 3-neighbour window at stride 18 over each single-layer raster, visiting ~1/18 of the cells. See `03` and `findings-and-fixes.md` F4.

## Fix

- Expose parity as a read-only field in `get_grid_status` (e.g. `grid.shardParity: {shardCount, syncValue, shardedValue, bitIdentical, checksumIdentical}`) and add a read tool (`get_shard_parity`) that computes it on demand, so an agent can actually observe the guarantee it is graded against.
- Either make the live Night close sharding-aware or stop describing the notice as "Night close parity": label it "reduction parity (synthetic input)" in the notice message.
- Fix the notice input shape: pass the per-layer rasters at `layers: 1` (or pass one interleaved raster per field with `layers = LAYER_NAMES.length`), so the sampled reduction matches the kernel contract.
