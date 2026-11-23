# Sharded-parity farmer — readiness audit index

Scope: one narrow systems lens — **does the reference/sharded night-close parity harness actually compare two implementations and publish a trustworthy result?** The audit runs fixed `--seed 1` probes through the public tool surface and the named validity/perf harness, reads both close paths on the same synthetic input, traces their live callers, and checks whether either reaches run state or a publication artifact. It does not audit broad farm profitability, thread-pool throughput tuning, LOD coarsening, marketing, or the farmer's home life/succession.

## Probe setup

All observed results below were produced by actually running the repository with `bun` (the workspace default `bun` is broken, so every command was prefixed with `export PATH="/workspace/.tools:$PATH"`). All probes used `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-spatial-06`. No live model provider was invoked. Probe artifacts were kept under `/tmp/opencode/probe-spatial-06/`; no `src/`, `tests/`, or `lat.md/` file was modified. No tree mirror was needed: every probe parsed cleanly against the live tree.

Probes actually executed:

| Probe | Command | Observed |
|---|---|---|
| Environment verify | `bun run farmbench smoke --seed 1` | `smoke_completed`, `phasesAdvanced: 4`, `finalClock {day:2,phase:"morning",ticks:4}`, `stateHash e4f7b0d0…`; notice "does not run farm mechanics and is not a scored benchmark run" |
| Close-path probe | `bun /tmp/opencode/probe-spatial-06/probe.ts` | sync/sharded value `0.8499602575533354` **bit-identical** (`===` and `Object.is`, `absDiff: 0`); `checksumScalar` both `0.84996`; `hashF32` raster0 `6eefd245`, scalar digests both `c0b0ac4e`; `sync {workers:0,fallback:true}`, `sharded {workers:1,fallback:false}`; arity of both `1`; input unchanged |
| Run-state probe | same probe (`createRun seed '1'` → `stateHash` → both closes → `stateHash` → `endPhase` → `stateHash`) | `e1dabc09…f620e8d` before **and after** both closes (unchanged); `8024dbba…e75b4aeb` after one `endPhase` (changed) — closes do not touch canonical state, ticks do |
| Named harness | `runPerformanceProfile({samples:4, warmupSamples:1})` in probe | 7 samples; `grid_night_close` `{p50Ms:1,p95Ms:1,maxMs:1,category:"engine"}` with keys only `label,p50Ms,p95Ms,maxMs,minMs,stdevMs,samplesMs,cpuUserMs,cpuSystemMs,heapDeltaBytes,heapPeakBytes,category`; `hasParityField: false`; `comparePerformanceProfile → {pass:true,failures:[]}` |
| Worker-count surface | probe over `listTools()` | 427 tools; compute-worker-knob names `["set_workers_comp"]` (a labour insurance flag, not a compute knob); grid reads `["get_grid_status","report_grid_outage"]` |
| Multi-worker bench | `bun scripts/bench/parallel-bench.ts --seed 1 --ticks 2 --workers 0,1,2,4 --json /tmp/opencode/probe-spatial-06/parallel-bench.json` | stdout: `determinism 0/1/2/4/8 identical: true (hash a5888f60, value 0.846968)`; workers=0 p50 0.389ms, workers=1 p50 0.718ms, workers=2 p50 61.038ms, workers=4 p50 61.499ms; **artifact write failed ENOSPC** (`/tmp` 200M tmpfs 100% full) — stdout is the observed evidence |
| Parity unit test | `bun test tests/unit/parallel-determinism.test.ts` | `2 pass, 0 fail, 14 expect() calls` |

## Stage documents

1. [Orientation](01-orientation.md) — what an agent can see about the close paths, worker controls, and nightly parity.
2. [Reference close](02-reference-close.md) — `nightCloseSync`/`referenceNightClose` output and fingerprint on the synthetic input.
3. [Sharded close](03-sharded-close.md) — `nightCloseShardedInline` output on the same input; bit-identical result.
4. [Single shard](04-single-shard.md) — hard-coded shard count 1 and where real multi-worker parity lives instead.
5. [Caller trace](05-caller-trace.md) — live callers of both paths; nothing reaches them from the runner tick.
6. [Cell fingerprint](06-cell-fingerprint.md) — `hashF32` digests across the two paths and what actually gets hashed.
7. [Run-state effect](07-run-state-effect.md) — `stateHash` before/after closes and after a tick; purity of the computation.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what the harness publishes and whether a parity verdict can change a decision.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — the published `grid_night_close` sample is a timing record only; the parity comparison is a tolerance `throw` with no verdict field, so no two-implementation result is published (`performance.ts:367-382,500-513,516-533`; probe `hasParityField: false`).
2. **Critical** — `runPerformanceProfile` has no production or nightly caller and is formally an unused export (`scripts/unused-exports-baseline.json:251`); `nightly-harness.ts` publishes a randomized-example report, not parity.
3. **High** — `nightCloseShardedInline` hard-codes one shard and takes no worker argument (`pool.ts:67,79`, arity 1), so the named harness never tests multi-worker parity; the only multi-worker check is a bench script whose verdict is a 6dp-rounded `hashF32(checksumScalar(value))`, not a bit comparison.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (excluded `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors: `lat.md/spatial-realism.md#Parallel determinism and caching:19-23`, `lat.md/spatial-internals.md#Shards and reference close:19-23`, `lat.md/validity.md#Nightly harness:13-17`, `lat.md/validity.md#Performance profile evidence:35-39`, `lat.md/validity-evidence.md#Automated evidence assembly:43-47`, `lat.md/engine-support.md#Zone commits and spatial health:55-59`, `lat.md/testing.md#Determinism and parallelism:25-29`, `lat.md/design-decisions.md#Evidence over claims:37-41`, `lat.md/simulation.md#Phase clock:7-11`.

Format reference: `agent-extra-readiness/validity/publication-gate/`.
