# Findings and fixes — sharded night-close parity

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result. Probe outputs are summarized in [README.md](README.md).

---

## F1 — Critical: the published `grid_night_close` result is timing-only; no parity verdict is published

**File/symbol:** `src/farmbench/validity/performance.ts:367-382` — computes `syncClose`/`shardedClose`, throws when `Math.abs(...) > 1e-9` (line 370), then emits a `grid_night_close` sample (line 374) whose `measureProfile` payload (`:194-207`) has only `label/p50Ms/p95Ms/maxMs/minMs/stdevMs/samplesMs/cpuUserMs/cpuSystemMs/heapDeltaBytes/heapPeakBytes/category`. `PerformanceSample` (`:193-207`) has no parity field. `comparePerformanceProfile:516-533` checks only `PERFORMANCE_BASELINE.expectedP95Ms.grid_night_close: 100` (`:500-513`), a speed band.

**`--seed 1` probe:** `runPerformanceProfile({samples:4,warmupSamples:1})` → 7 samples; `grid_night_close = {p50Ms:1,p95Ms:1,maxMs:1,...,category:'engine'}`; `grid_night_close.keys` = the 12 timing/CPU/heap keys; `hasParityField: false`; `comparePerformanceProfile → {pass:true,failures:[]}`.

**Impact:** `lat.md/validity.md#Performance profile evidence:39` claims "The grid case checks `nightCloseSync` against `nightCloseShardedInline` for parity." The check exists only as an internal throw; the published artifact carries no evidence that two implementations were compared, so the nightly result cannot be trusted as a two-implementation comparison. A divergence produces an exception, not a recorded failing verdict.

**Fix:** add `parity?: {syncValue, shardedValue, bitIdentical, syncDigest, shardedDigest, workerCounts, pass}` to `PerformanceSample` (`:193-207`); populate it at `:367-382` using `Object.is` and `hashF32` over all worker counts; replace the throw with `parity.pass = false`; make `comparePerformanceProfile` fail on `parity.pass !== true` (not just p95).

---

## F2 — Critical: `runPerformanceProfile` has no production or nightly caller; the named harness publishes no parity result

**File/symbol:** `src/farmbench/validity/performance.ts#runPerformanceProfile:335` — repo-wide grep finds it only at `tests/unit/zz-todo-v3-contracts.test.ts:96,279,1087` and `scripts/unused-exports-baseline.json:251`, which formally classifies it as an unused export. `scripts/validity-gates.ts#runSelfCheck:173` calls only `runPerformanceSuite()` (`performance.ts:153-191`), which never calls the profile or either close path. `src/farmbench/validity/nightly-harness.ts#buildNightlyArtifact:357-367` wraps a `BlockingReport` of randomized examples/driver samples and has no grid/parity/performance field (grep over that section returned none). `comparePerformanceProfile:516` and `summarizeBudgetChecks:128` are likewise unused (`unused-exports-baseline.json:252`).

**Live-caller chain:** none in `src/` or `scripts/`; no CLI command (`package.json:scripts`) and no dispatcher tool (`listTools()` probe: 427 tools, none for parity/perf).

**Impact:** the documented nightly parity result (`lat.md/validity.md#Nightly harness:13-17`, `#Performance profile evidence:35-39`) has no publisher. An agent cannot obtain a nightly parity artifact through the public surface at all.

**Fix:** call `runPerformanceProfile` + `comparePerformanceProfile` from `scripts/validity-gates.ts#runSelfCheck` (after line 173) and `#runCollection`, persist the profile and compare result into `ValidityEvidence` (`gates.ts:148-161`), make `validityReleaseReport` depend on `parity.pass`, remove `runPerformanceProfile`/`summarizeBudgetChecks` from `scripts/unused-exports-baseline.json:251-252`, and add a `farmbench perf:parity` CLI command.

---

## F3 — High: `nightCloseShardedInline` hard-codes one shard, so multi-worker parity is untested in the named harness

**File/symbol:** `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseShardedInline:60-94` — line 67 `planGridShards(fieldId, raster.length, 1)`, line 79 `planHerdShards(herdId, input.herd.length, 1)`; no worker parameter (`probe arity.nightCloseShardedInline: 1`), result always `{workers:1,fallback:false}`.

**Live-caller chain (multi-worker):** the only real >1-worker path is operator-bench code `scripts/bench/parallel-workers.ts#nightCloseParallel:34-42` → `scripts/bench/parallel-bench.ts:221-255`; `runPerformanceProfile` calls only `nightCloseSync`/`nightCloseShardedInline` (`performance.ts:368-369,378`). `listTools()` probe has no worker-count tool (only `set_workers_comp`, a labour insurance flag).

**`--seed 1` probe:** `bun scripts/bench/parallel-bench.ts --seed 1 --ticks 2 --workers 0,1,2,4` → `determinism 0/1/2/4/8 identical: true (hash a5888f60, value 0.846968)`; p50 0.389/0.718/61.038/61.499ms for 0/1/2/4. The verdict is `hashF32(Float32Array.from([checksumScalar(value)]))` equality (`parallel-bench.ts:242-255`), i.e. 6dp-rounded, not bit-identical.

**Impact:** `lat.md/spatial-realism.md#Parallel determinism and caching:21` promises bit-identical sharded close, but the validity path only ever compares 0 vs a single shard; 2/4/8 worker agreement is bench-only and measured at 6dp.

**Fix:** add a validated `shardCount` input to `nightCloseShardedInline` (or call `nightCloseParallel` with `workers` from the harness), iterate `0,1,2,4,8` in `runPerformanceProfile`, and compare raw bits (`Object.is`) rather than `hashF32(checksumScalar(value))` in both the harness and `parallel-bench.ts:242`.

---

## F4 — High: both close paths are bench/validity-only and cannot change any run decision

**File/symbol:** `pool.ts#nightCloseSync:41`, `#nightCloseShardedInline:60`, `kernels.ts#referenceNightClose:60`, `io.ts#benchNightClose:179`. Repo-wide caller grep shows callers only in `validity/performance.ts`, `scripts/bench/*`, and `tests/unit/parallel-*.test.ts`; a grep for all close/shard symbols over `src/farmbench/runner/**/*.ts` returned **no files**. `scripts/validity-gates.ts:173` calls only `runPerformanceSuite`.

**`--seed 1` probe:** `createRun seed '1'` → `stateHash = e1dabc09…f620e8d`; after both closes the same `e1dabc09…f620e8d` (`unchangedByCloses: true`); after one `endPhase` it becomes `8024dbba…e75b4aeb` (`changedByTick: true`). Input also unchanged.

**Impact:** parity is a measurement that touches neither state, score, settlement, observation, nor tool branch — a metric that cannot change a decision. `lat.md/validity.md#Nightly harness:15-17` frames the harness as catching regressions, but no regression in these paths can affect a scored run.

**Fix:** if parity is load-bearing, route the selected close into tick-time grid settlement (`grid-tick.ts#applyGridTickToState`) so divergence changes an observable outcome; otherwise relabel the harness "bench-only comparison" and remove publication language from `lat.md/validity.md#Performance profile evidence`.

---

## F5 — Medium: `benchNightClose` and `hashF32` are named parity helpers with no production caller

**File/symbol:** `src/farmbench/engine/spatial/io.ts#benchNightClose:179-219` is the only helper returning a grid digest (`hash: hashCells(...)`, line 209); it is listed as an unused export at `scripts/unused-exports-baseline.json:163`. `src/farmbench/engine/spatial/parallel/kernels.ts#hashF32:83-92` has no caller in `src/` or `scripts/` except `scripts/bench/parallel-bench.ts:179,242`. `lat.md/spatial-internals.md#Shards and reference close:23` names `hashF32` as the parity digest authority; `lat.md/engine-support.md#Zone commits and spatial health:59` names `benchNightClose` as the spatial bench.

**Live-caller chain:** none from public API (`src/farmbench/public/**/*.ts` grep for these symbols: no matches), CLI, or dispatcher.

**`--seed 1` probe:** `hashF32(rasters[0]) = 6eefd245`; no call occurs inside either close path — the probe had to hash scalar outputs itself (`hashF32.syncScalar = hashF32.shardedScalar = c0b0ac4e`).

**Fix:** have the close result carry its digest so `hashF32` gains a real caller, and either wire `benchNightClose` into a grid-snapshot digest check (remove it from the unused baseline at line 163) or delete it plus its `lat.md/engine-support.md` mention.

---

## F6 — Medium: parity runs on a fixed synthetic ramp, not run or seed data; no public worker knob

**File/symbol:** `src/farmbench/validity/performance.ts#syntheticNightCloseInput:308-328` hard-codes one 1024-cell 1-layer raster, 128 head, `fieldIds:['field-0']`; `runPerformanceProfile:341` creates a separate run with seed `'performance-profile'`, and the close input is seed-independent. `src/farmbench/tools/registry.ts#listTools:452` exposes 427 tools with no shard/worker-count control (probe `computeWorkerKnobToolNames: ["set_workers_comp"]`; `set_workers_comp` is `src/farmbench/tools/registry/labor-payroll.ts:167`, a labour insurance flag).

**Impact:** parity can only detect divergence on a fixed ramp, not on a real multi-layer `--seed 1` grid; an agent has no way to vary or even observe worker count, contradicting the reachability expectation in `lat.md/spatial-realism.md#Parallel determinism and caching`.

**Fix:** thread the caller's seed and a real `FieldGrid` into the parity input; add a read-only `get_night_close_parity` tool listing worker counts and digests; do not treat `set_workers_comp` as a compute knob.

---

## F7 — Medium: doc claims `referenceNightClose` is the single authority both paths rely on

**File/symbol:** `lat.md/spatial-internals.md#Shards and reference close:23` states `referenceNightClose` "is the single-threaded truth, with `hashF32` hashing results for parity checks." Code: `pool.ts#nightCloseSync:41-52` calls `referenceNightClose` (line 43); `pool.ts#nightCloseShardedInline:60-94` never does — it computes via `gridShardSum`/`herdShardSum` (lines 70,82) and `recombineNightClose` (line 90). `hashF32` has no production caller (F5).

**`--seed 1` probe:** `referenceNightClose.value = sync.value = sharded.value = 0.8499602575533354` — the paths agree numerically but are independent implementations, and neither returns a digest.

**Impact:** the documented "single authority" framing hides that the sharded path is not derived from the reference; a future change to one would not be structurally constrained to the other, which is exactly the risk parity is meant to catch.

**Fix:** update `lat.md/spatial-internals.md#Shards and reference close` to say the paths are independent implementations cross-checked by the harness, and make the harness publish that cross-check (F1) — or make the sharded path literally call `referenceNightClose` per shard so the doc becomes true.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `grid_night_close` publishes timing only; parity is a `1e-9` throw with no verdict field |
| F2 | Critical | `runPerformanceProfile` has no production/nightly caller; unused export formally |
| F3 | High | `nightCloseShardedInline` hard-codes shard 1; multi-worker parity only in 6dp bench |
| F4 | High | Both close paths are bench/validity-only; `stateHash` unchanged; no decision impact |
| F5 | Medium | `benchNightClose` and `hashF32` are named helpers with no live production caller |
| F6 | Medium | Fixed synthetic ramp, no seed threading, no public worker-count tool |
| F7 | Medium | Doc calls `referenceNightClose` the single shared authority; sharded path never calls it |

## Blocker (environmental, not a code finding)

`/tmp` is a 200M tmpfs at 100% use. `bun scripts/bench/parallel-bench.ts --seed 1 --ticks 2 --workers 0,1,2,4 --json /tmp/opencode/probe-spatial-06/parallel-bench.json` printed its determinism verdict to stdout but failed with `ENOSPC` while writing the JSON artifact. No source parse failure occurred, so no tree mirror was needed; stdout is the observed evidence.
