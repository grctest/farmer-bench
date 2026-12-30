# Findings and fixes

Lens: does the reference/sharded Night-close parity harness compare two real implementations and publish a trustworthy result? Audited on 2026-12-29 from current source plus fixed-seed (`--seed 1`) probes under `probes/`.

Severity: **High** = the parity claim is not trustworthy; **Medium** = gap between the published surface and the guarantee; **Low** = naming / labelling.

## F1 (High) — The "bit-identical" guarantee is false; the gate passes only because the synthetic input is associative-exact

- **Claim:** `lat.md/spatial-realism.md#Parallel determinism and caching` ("must be bit-identical"); `lat.md/validity.md#Performance profile evidence` ("requiring `Object.is` identity at every count").
- **Code:** `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseShardedInline` (pool.ts:58) computes per-shard sums then merges (`mergeGridPartials`, pool.ts:104), a different float association from `src/farmbench/engine/spatial/parallel/kernels.ts#referenceNightClose` (kernels.ts:62). The live notice's own comment admits this (`src/farmbench/engine/spatial/grid-tick.ts:1543`: *"Partial sums merge with a different float association ... exact bits are informative only"*), and the unit tests compare at 6 dp (`tests/unit/engine/grid-audit-fixes.test.ts:390`).
- **Live-caller chain:** `runPerformanceProfile` (`src/farmbench/validity/performance.ts:485`) → `parityFailuresForSample` (`performance.ts:735`) → `comparePerformanceProfile` (`performance.ts:778`) → `scripts/validity-gates.ts:283`/`:691`. Notice chain: `applyGridTickToState` (`grid-tick.ts:1577`) → `shardParityNoticeForEntry` (`grid-tick.ts:1524`).
- **Probe evidence (`--seed 1`):**
  - `probes/probe-01-parity-identity.seed1.out`: synthetic input → `bitIdentical=true` at 1/2/4/8; 18-layer grid-tick-shaped input → `bitIdentical=false` at 2/4/8 (deltas ±1e-17), `checksumIdentical=true`; wide dynamic range → even the 6 dp checksum differs at 4/8 shards.
  - `probes/probe-05-parity-notice-realistic.seed1.out`: real 63×63 `GridFieldEntry` with 18 non-uniform rasters → notice reports `bitIdentical:false, checksumIdentical:true`, message still "grid shard parity holds at 4 shards".
- **Fix:** in `src/farmbench/validity/performance.ts#parityFailuresForSample` (performance.ts:735), gate on `checksumScalar(syncValue) === checksumScalar(shardedValue)` (import `checksumScalar` from `kernels.ts`) and keep `bitIdentical` as diagnostics; delete the `Object.is` requirement from `derivedPass`. If true bit identity is required, make `gridShardSum`/`herdShardSum` return per-cell contributions merged in reference order. Update both lat.md guarantees to the implemented contract (canonical 6 dp identity on ordinary inputs).

## F2 (High) — The live "Night close parity" notice does not shape its input like the kernel and does not evaluate the live Night close

- **Code:** `src/farmbench/engine/spatial/grid-tick.ts#shardParityNoticeForEntry` (grid-tick.ts:1524–1544) builds `rasters = LAYER_NAMES.map(n => entry.field.layers[n])` — 18 **per-layer** `Float32Array(grid.cells)` arrays (`src/farmbench/engine/spatial/layers.ts#allocFieldGrid`, layers.ts:169–172) — but passes `layers: LAYER_NAMES.length` (18). `gridShardSum` (`kernels.ts:27`) strides by `layers` and reads `raster[i]`, `raster[i+1]`, `raster[i+2]`, so it reads three neighbours of one layer and visits ~1/18 of the cells. The real Night close is `closeDayCell` (`src/farmbench/engine/spatial/kernels.ts`) driven by `applyGridTickToState`, single-threaded and never sharded; parity is not a property of it.
- **Live-caller chain:** `farmbench run --shard-parity` (`src/farmbench/cli/args.ts:150` → `src/farmbench/cli/commands/run.ts:201`) → `createRun({shardParityCheckEnabled:true})` (`src/farmbench/engine/facade.ts:181`) → `applyGridTickToState` (`grid-tick.ts:1577`, branch at 1638).
- **Probe evidence:** `probes/probe-02-runner-reachability.seed1.out` shows the notice emitted with `shardCount: 4` and equal values on the first tick; `probes/probe-05-parity-notice-realistic.seed1.out` shows `bitIdentical:false`.
- **Fix:** in `shardParityNoticeForEntry`, pass each layer as `layers: 1` (so the stride matches the per-layer array) or build one interleaved raster per field and keep `layers: 18`. Rename the notice to state what it is (`GRID_REDUCTION_PARITY`) and stop claiming "Night close" parity; or add a sharded path to `closeDayCell` and compare the real thing.

## F3 (Medium) — Parity is unreachable and unobservable for an agent playing a season

- **Code:** `shardParityCheckEnabled` is only settable at run creation (`src/farmbench/engine/run-config.ts#shardParityCheckEnabledFor`, run-config.ts:354; `facade.ts:181`) from the operator CLI flag `--shard-parity`; there is no run-config tool and no parity field in `get_grid_status` (`src/farmbench/tools/registry/grid.ts:139`).
- **Probe evidence:** `probes/probe-02-runner-reachability.seed1.out` — 520 tools, zero worker/shard/parity tools (the ten `worker` matches are farm-labour: `hire_worker`, `fire_worker`, …); `probes/probe-05-parity-notice-realistic.seed1.out` — `get_grid_status` payload contains no "parity".
- **Fix:** add a read-only `grid.shardParity` block to `get_grid_status` (computed by `shardParityNoticeForEntry` metadata) and a `get_shard_parity` read tool; add a `set_*` or session option for `shardParityCheckEnabled`. Alternatively document in `lat.md` that parity is operator-only and not part of the agent surface.

## F4 (Medium) — Published helpers with no live caller

- **Code:** `src/farmbench/engine/spatial/parallel/pool.ts#verifyNightCloseParity` (pool.ts:164) has **zero** callers outside its declaration (rg across `src/`, `scripts/`, `tests/`). `src/farmbench/engine/spatial/grid.ts#shardChunks` (grid.ts:346) is called only by `tests/unit/engine/grid-tick-wiring.test.ts:492`.
- **Fix:** route `runPerformanceProfile`'s per-count parity loop through `verifyNightCloseParity` (or delete it), and delete `shardChunks` or use it in a live path. Add a zero-caller check to the existing `unused-exports` gate for these.

## F5 (Medium) — The summary `parity` block publishes the trivial 1-shard comparison

- **Code:** `src/farmbench/validity/performance.ts` lines 546–553 build `parity = {...first, shardCount: 0, bitIdentical, pass}` where `first = parities[0]` (shardCount 1). `scripts/validity-gates.ts:300–309` reads only that block for `parityView`, so the published `--profile` summary's `syncValue`/`shardedValue`/`delta` are always the 1-shard tautology (`delta: 0`) and `shardCount: 0` is meaningless.
- **Probe evidence:** `probes/probe-03-performance-profile.seed1.out` — the summary shows `workerCounts:{sync:0,sharded:1}` / identical values while `parities` carries 1/2/4/8.
- **Fix:** drop the `shardCount: 0` sentinel; make the summary carry the worst-case count (largest) or the full `parities` array; update `validity-gates.ts#runProfile` to read `sample.parities` and publish per-count deltas.

## F6 (Medium) — `grid_night_close` timing measures the single-shard path

- **Code:** `runPerformanceProfile` (`performance.ts:552–558`) calls `nightCloseShardedInline(nightCloseInput)` where `nightCloseInput` (`syntheticNightCloseInput`, performance.ts:459) has **no** `shardCount`; `pool.ts:61` defaults to 1. So the published `grid_night_close` p95 (baseline 100 ms) is the unsharded inline timing, not the 4/8-shard work.
- **Probe evidence:** `probes/probe-03-performance-profile.seed1.out` (`grid_night_close` p50/p95 = 1 ms; parities show 8-shard work is not timed there).
- **Fix:** time `nightCloseShardedInline({...nightCloseInput, shardCount: 4})` (or publish a per-shard timing breakdown).

## F7 (Low) — `advisory: true` contradicts the release gate

- **Code:** `NightCloseParity.advisory` is documented "Bench-only verdict: this parity figure is not a nightly gate" (`performance.ts:204–222`), yet `scripts/validity-gates.ts:691–700` and `:383` include `performanceParity.pass` in `publishable`/`harnessPass`.
- **Fix:** remove the `advisory: true` field (or set it false when the gate consumes it), and fix the comment; keep `lat.md` coherent.

## F8 (Low) — `hashF32` hashes float64 bytes, not float32

- **Code:** `src/farmbench/engine/spatial/parallel/kernels.ts#hashF32` (kernels.ts:84) uses `DataView.setFloat64`, 8 bytes per value. Probe 01 prints `hashF32([1.5]) = 0c564740`. The docs call it a "float64-byte digest", so only the symbol name is wrong.
- **Fix:** rename to `hashFloat64Bytes` (update the ~4 call sites: performance.ts:13, parallel-bench.ts:18, tests) or change the implementation to hash actual float32 bit patterns and re-pin the digest expectations.

## F9 (Low) — No "nightly parity result" exists; the term belongs to the performance profile only

- **Code:** `src/farmbench/validity/nightly-harness.ts` never imports or calls the parity helpers (rg confirms); `lat.md/validity.md#Nightly harness` says so honestly, but the section's title suggests a nightly gate.
- **Fix:** no code change required; point the nightly-harness doc at `validity#Performance profile evidence` explicitly and avoid "nightly parity" phrasing.
