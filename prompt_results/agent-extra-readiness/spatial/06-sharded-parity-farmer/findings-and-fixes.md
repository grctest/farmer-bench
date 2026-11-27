# Findings and fixes — sharded night-close parity

Severity order: Critical → High → Medium → Low. Each finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe actually executed today. Probe outputs are summarized in [README.md](README.md). `[SOURCE]` = direct read; `[PROBE]` = executed.

---

## F1 — Critical: the published `grid_night_close` sample is timing-only; no parity verdict is emitted

**File/symbol:** `src/farmbench/validity/performance.ts:367-382` computes both closes and throws when `|sync - sharded| > 1e-9` (`:370`), then records a `grid_night_close` sample (`:374`) whose `PerformanceSample` shape (`:194-207`) has only `label/p50Ms/p95Ms/maxMs/minMs/stdevMs/samplesMs/cpuUserMs/cpuSystemMs/heapDeltaBytes/heapPeakBytes/category`. `comparePerformanceProfile:516-533` checks only `PERFORMANCE_BASELINE.expectedP95Ms.grid_night_close:100` (`:510`).

**`--seed 1` probe:** `runPerformanceProfile({samples:2,warmupSamples:1})` → 7 labels; `grid_night_close` keys = the 12 timing/CPU/heap keys; `hasParityField:false`; `comparePerformanceProfile → {pass:true,failures:[]}`. The close values were bit-identical (`Object.is` true) but that fact is nowhere in the artifact.

**Impact:** `lat.md/validity.md#Performance profile evidence:39` claims the grid case "checks `nightCloseSync` against `nightCloseShardedInline` for parity". The comparison is a private throw; a divergence produces an exception, not a reviewable failing verdict. No two-implementation result is published.

**Fix:** add `parity?: {syncValue, shardedValue, bitIdentical, syncDigest, shardedDigest, workerCounts, pass}` to `PerformanceSample` (`:194-207`); populate it at `:367-382` using `Object.is` and `hashF32`/`hashCells`; replace the throw with `parity.pass=false`; fail `comparePerformanceProfile` when `parity.pass !== true`; persist the field in `ValidityEvidence`.

---

## F2 — Critical: `runPerformanceProfile` has no caller; the documented nightly parity publication does not exist

**File/symbol:** `src/farmbench/validity/performance.ts#runPerformanceProfile:335`. Repo-wide grep over `src`, `scripts`, `tests` finds only the definition. `scripts/unused-exports-baseline.json:245` formally lists it as an unused export. `scripts/validity-gates.ts` calls `runPerformanceSuite()` (`performance.ts:153-191`), which never touches either close path. `src/farmbench/validity/nightly-harness.ts#buildNightlyArtifact` wraps a `BlockingReport` of randomized examples/driver samples and has no parity field.

**Live-caller chain:** none. No CLI command in `package.json#scripts` and no dispatcher tool (`get_grid_status` in `tools/registry/grid.ts` is unrelated) reaches it.

**Impact:** the nightly parity result promised by `lat.md/validity.md#Nightly harness:13-17` and `#Performance profile evidence:37-41` has no publisher, so an agent cannot obtain it through the public surface at all.

**Fix:** call `runPerformanceProfile` + `comparePerformanceProfile` from `scripts/validity-gates.ts#runSelfCheck` and `#runCollection`; store the profile and comparison in `ValidityEvidence`; make `validityReleaseReport` depend on `parity.pass`; remove the entry at `unused-exports-baseline.json:245`; add `farmbench perf:parity`.

---

## F3 — High: `nightCloseShardedInline` hard-codes one shard, so multi-worker parity is untested by the harness

**File/symbol:** `src/farmbench/engine/spatial/parallel/pool.ts:60-94` — `:67` `planGridShards(fieldId, raster.length, 1)`, `:79` `planHerdShards(herdId, input.herd.length, 1)`; no worker parameter. `[PROBE]` arity of both close paths is 1 and the sharded result is always `{workers:1,fallback:false}`.

**Live-caller chain (multi-worker):** only operator-bench code `scripts/bench/parallel-workers.ts#nightCloseParallel:34-42` → `scripts/bench/parallel-bench.ts:221-255`. `[PROBE]` `bun scripts/bench/parallel-bench.ts --seed 1 --ticks 2 --workers 0,1,2,4` → `determinism 0/1/2/4/8 identical: true (hash a5888f60, value 0.846968)`, p50 0.309/0.693/66.050/58.403 ms. `[SOURCE]` The bench verdict is `hashF32(Float32Array.from([checksumScalar(value)]))` equality (`:248-255`), i.e. 6-dp-rounded, not a raw-bit comparison.

**Impact:** `lat.md/spatial-realism.md#Parallel determinism and caching:25` promises bit-identical sharded close, but the perf/nightly path only compares 0 vs one shard.

**Fix:** add a validated `shardCount` input to `nightCloseShardedInline`, iterate `0,1,2,4,8` inside `runPerformanceProfile`, and compare raw values with `Object.is` in both the harness and `parallel-bench.ts:248`.

---

## F4 — High: both close paths are bench/validity-only and cannot change any run decision

**File/symbol:** `pool.ts#nightCloseSync:41`, `#nightCloseShardedInline:60`, `parallel/kernels.ts#referenceNightClose:60`, `#hashF32:83`. Callers are `validity/performance.ts`, `scripts/bench/*`, and bench/year-proof only; grep over `src/farmbench/runner/**/*.ts` finds no close/shard reference. The live Night close is a different function: `grid-tick.ts#closeNightChunks:677` → `spatial/kernels.ts#closeDayCell:271`, reached from `agronomy.ts:1652`.

**`--seed 1` probe:** `stateHash 09ca647b…` before and after both parity closes (unchanged), `b136acec…` after a single `endPhase` (changed). Input arrays unchanged.

**Impact:** parity is a measurement that touches neither state, score, settlement, observation, nor tool branch — a metric that cannot change a decision, contrary to `lat.md/validity.md#Nightly harness:15-17` framing it as regression detection.

**Fix:** either route the selected close into tick-time grid settlement so divergence changes an observable outcome, or relabel the harness "bench-only comparison" and remove publication language from `lat.md/validity.md`.

---

## F5 — Medium: prompt-named `benchNightClose` is absent from current source; `hashF32` has no production caller

**File/symbol:** `src/farmbench/engine/spatial/io.ts` exports only `GridSnapshot` (`:21`), `snapshotGrid` (`:42`), `restoreGrid` (`:80`), `headlandMask` (`:137`), `workedMean` (`:148`). There is no `benchNightClose` anywhere in `src`, `scripts`, or `tests`. `parallel/kernels.ts#hashF32:83` callers are `scripts/bench/parallel-bench.ts:185,248` only.

**`--seed 1` probe:** `hashF32(raster0)=6eefd245`; scalar digest `c4b0b29a`; no hash is computed inside either close call.

**Impact:** a prompt/doc-named parity helper is stale, and the documented digest authority has no live production consumer — evidence for the "published helper with no caller" defect class.

**Fix:** remove the stale helper mention from `lat.md/engine-support.md#Zone commits and spatial health` (and any prompt citation), and give `hashF32` a real caller by returning the digest from the close result consumed by F1.

---

## F6 — Medium: parity uses a fixed seed-independent synthetic ramp and no public worker-count surface

**File/symbol:** `performance.ts#syntheticNightCloseInput:308-328` hard-codes one 1,024-cell raster, 128 head, `fieldIds:['field-0']`; `runPerformanceProfile:341` creates a separate run with seed `'performance-profile'`. `src/farmbench/tools/registry.ts` exposes no worker-count control; `set_workers_comp` (`tools/registry/labor-payroll.ts`) is an insurance flag.

**Impact:** parity can only detect divergence on one fixed ramp, never on a real multi-layer `--seed 1` grid, and an agent cannot vary or observe worker count.

**Fix:** thread the caller's seed and a real `FieldGrid` into the parity input; add a read-only `get_night_close_parity` tool; never treat `set_workers_comp` as a compute knob.

---

## F7 — Low: doc calls `referenceNightClose` the single authority both paths rely on

**File/symbol:** `lat.md/spatial-internals.md#Shards and reference close:27` states `referenceNightClose` "is the single-threaded truth"; `pool.ts#nightCloseSync:43` calls it, `pool.ts#nightCloseShardedInline:60-94` never does (it computes via `gridShardSum`/`herdShardSum` and `recombineNightClose`). `[PROBE]` all three values agree on the tested input, but the paths are independent implementations.

**Impact:** the framing hides that a future edit to one path is not structurally constrained to the other, which is the divergence risk parity exists to catch.

**Fix:** update the doc to "independent implementations cross-checked by the harness" (once F1 publishes the cross-check), or make the sharded path literally call `referenceNightClose` per shard.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `grid_night_close` publishes timing only; parity is a `1e-9` throw with no verdict field |
| F2 | Critical | `runPerformanceProfile` has no caller; unused-export baseline lists it |
| F3 | High | Sharded path hard-codes shard 1; multi-worker parity only in 6-dp bench |
| F4 | High | Both closes are bench/validity-only; `stateHash` unchanged by them |
| F5 | Medium | `benchNightClose` absent; `hashF32` has no production caller |
| F6 | Medium | Fixed synthetic ramp, no seed threading, no public worker knob |
| F7 | Low | Doc overstates `referenceNightClose` as a shared authority |

## Blocker (environmental, not a code finding)

No probe blocker. The bench prints its determinism verdict to stdout but also writes gitignored `realism/bench/H-profile-top10.json` and `H-scaling-table.md`; those scratch files were removed by the auditor so only the eight output folders were written. JSON output was redirected to `/tmp/opencode/probe-b21/bench.json`.
