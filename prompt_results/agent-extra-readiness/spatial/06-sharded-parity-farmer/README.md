# Sharded-parity farmer — readiness audit index

Scope: one narrow systems lens — **does the reference/sharded Night-close parity harness actually compare two implementations and publish a trustworthy result?** Verdict: **FAIL** — the two paths are bit-identical on the synthetic input, but the comparison is an internal tolerance `throw` with no published verdict, the named profile has no production caller, and the sharded path hard-codes one shard.

## Probe setup (all probes actually run)

Environment: `PATH=/workspace/.bun/bin:$PATH`, `FARMBENCH_DATA_DIR=/tmp/opencode/probe-b21`, cwd `/workspace/farmer-bench`, Bun 1.4.5. No live model provider invoked. No `src/`, `tests/`, `lat.md/`, config, or golden artifact was modified. `[SOURCE]` = direct file/symbol read; `[PROBE]` = command executed today with the output quoted below.

| Probe | Command | Observed |
|---|---|---|
| Seed smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, `phasesAdvanced: 4`, clock day 2 / morning / tick 4, `stateHash e4f7b0d0…`; notice says smoke does not run farm mechanics |
| Close paths | inline bun probe on the 1,024-cell synthetic ramp | `sync.value = sharded.value = referenceNightClose = 0.8499602575533354`, `Object.is` true, `checksumScalar` both `0.84996`; `hashF32(raster0)=6eefd245`, scalar digest `c4b0b29a`; arity of both paths = 1; input arrays unchanged (0 changed floats) |
| Run state | same probe with `createRun({seed:'1'})` | `stateHash` `09ca647b…` before and after both closes (unchanged); `b136acec…` after one `endPhase` (changed) |
| Named harness | `runPerformanceProfile({samples:2,warmupSamples:1})` + `comparePerformanceProfile` | 7 labels; `grid_night_close` has 12 keys (`label,p50Ms,p95Ms,maxMs,minMs,stdevMs,samplesMs,cpuUserMs,cpuSystemMs,heapDeltaBytes,heapPeakBytes,category`), `hasParityField:false`; compare `{pass:true,failures:[]}` |
| Worker surface | `listTools()` review + `scripts/bench/parallel-bench.ts --seed 1 --ticks 2 --workers 0,1,2,4` | No worker-count tool (`set_workers_comp` is a labour-insurance flag). Bench stdout: `determinism 0/1/2/4/8 identical: true (hash a5888f60, value 0.846968)`; p50 0.309/0.693/66.050/58.403 ms for 0/1/2/4. Bench writes gitignored `realism/bench/*` tables; those scratch outputs were removed by the auditor. |

## Stage documents

1. [Orientation](01-orientation.md) — what the `--seed 1` agent can see; no worker knob.
2. [Reference close](02-reference-close.md) — `nightCloseSync`/`referenceNightClose` output and digest.
3. [Sharded close](03-sharded-close.md) — `nightCloseShardedInline` on the same input; bit-identical.
4. [Single shard](04-single-shard.md) — `planGridShards(...,1)` hard-coded; where >1 worker really lives.
5. [Caller trace](05-caller-trace.md) — both paths are bench/validity-only; no runner-tick caller.
6. [Cell fingerprint](06-cell-fingerprint.md) — `hashF32` digests and who actually hashes.
7. [Run-state effect](07-run-state-effect.md) — closes leave canonical state unchanged.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what is published and why it is not a parity verdict.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `grid_night_close` publishes timing only; parity is a `1e-9` throw with no verdict field (`performance.ts:370,374-382,194-207,516-533`; probe `hasParityField:false`).
2. **Critical** — `runPerformanceProfile` has zero callers in `src/`, `scripts/`, `tests/` and is formally an unused export (`scripts/unused-exports-baseline.json:245`); no nightly publisher exists.
3. **High** — `nightCloseShardedInline` hard-codes one shard (`pool.ts:67,79`, arity 1); multi-worker agreement is bench-only at 6-dp rounding, not a bit comparison in the named harness.

## Documentation grounding

Read: all non-test `lat.md/*.md` docs and root `README.md`; excluded `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`. Primary anchors: `lat.md/spatial-realism.md#Parallel determinism and caching:23-29`, `lat.md/spatial-internals.md#Shards and reference close:23-29`, `lat.md/validity.md#Nightly harness:13-17`, `lat.md/validity.md#Performance profile evidence:37-41`, `lat.md/design-decisions.md#Evidence over claims:51-57`. Stale doc/symbol record: `src/farmbench/engine/spatial/io.ts#benchNightClose` named by the prompt does **not exist** in current source (only `snapshotGrid`, `restoreGrid`, `headlandMask`, `workedMean`).
