# Findings and fixes — sharded night-close parity

Severity order: Medium → Low. The two Critical findings in the stale audit were fixed in commit `d65e9624` and are listed as resolved at the end. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe executed in this re-run. `[SOURCE]` = direct read; `[RUNTIME]` = probe; `[ARTIFACT]` = checked-in file.

---

## F1 — Medium: multi-shard close is not bit-identical, but the harness only compares shard 0 vs shard 1

**File/symbol:** `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseShardedInline:61-99` now takes `input.shardCount` (default 1) and splits grid/herd work with it (`:72,84`). `src/farmbench/validity/performance.ts#syntheticNightCloseInput:325-344` sets no `shardCount`; `#runPerformanceProfile:384-407` calls `nightCloseSync(input)` and `nightCloseShardedInline(input)` without it, publishing `workerCounts: {sync:0, sharded:1}`.

**`--seed 1` probe [RUNTIME]:** 32-cell ramp, herd 8, `Object.is(sync, shardCount=n)` → `n=1: true`, `n=2/4/8/16: false`, each differing by exactly `-1.11e-16` (1 ULP). On the harness's 1,024-cell synthetic ramp, `n=2/4/8` all agree bit-for-bit. Caller chain: `scripts/validity-gates.ts:278-279,576-577` → `runPerformanceProfile` → both closes. `lat.md/spatial-realism.md#Parallel determinism and caching:25` still promises unconditional bit-identical sharded close.

**Impact:** the central promise — that worker/shard count cannot change the result — is only sampled at one shard. A real multi-shard divergence (1 ULP here) would not be seen by the published verdict.

**Fix:** in `runPerformanceProfile`, iterate `shardCount` over `1,2,4,8` using `nightCloseShardedInline({...input, shardCount})`, emit one `NightCloseParity` per count (or a `shardCounts` array), and set `pass = every(Object.is(sync, sharded))`; keep `recordFallbackWarning` semantics for the 0-shard case.

---

## F2 — Medium: published `syncDigest`/`shardedDigest` cannot detect sub-float32 divergence

**File/symbol:** `performance.ts#NightCloseParity:195-206` stores `syncDigest: hashF32([syncClose.value])` and `shardedDigest: hashF32([shardedClose.value])` (`:391-392`). `src/farmbench/engine/spatial/parallel/kernels.ts#hashF32:83-92` writes each value into a `Float32Array` DataView before FNV-1a, so the digest is over float32 bits. `#checksumScalar:95-97` rounds to 6 decimals.

**`--seed 1` probe [RUNTIME]:** for `shardCount=4` on the 32-cell ramp, `Object.is` is `false` (values differ by 1 ULP) while both `hashF32([value])` digests are `2c3d9496` and both 6-dp checksums are `0.704393`.

**Impact:** the artifact's two digest fields can be equal while the values are not; a reviewer trusting `syncDigest === shardedDigest` gets a false sense of safety. `comparePerformanceProfile` does use `Object.is` indirectly via `parity.pass`, so the gate itself is sound — the *published evidence* is not.

**Fix:** fingerprint the raw float64 bytes (`DataView.setFloat64(..., true)` plus FNV over all 8 bytes), or publish the exact values with `bitIdentical` and drop the misleading 32-bit digest fields.

---

## F3 — Medium: fixed synthetic ramp, no seed threading, no public worker-count surface

**File/symbol:** `performance.ts#syntheticNightCloseInput:325-344` hard-codes 1,024 cells, `layers:1`, 128 head, `fieldIds:['field-0']`; `#runPerformanceProfile:357` creates its own run with seed `'performance-profile'`, not the caller's `--seed 1`. `src/farmbench/cli/commands/run.ts:60-69` registers only `--ruleset` and `--cellM`; no tool in `src/farmbench/tools/registry.ts` exposes worker count (`set_workers_comp` is an insurance flag).

**Impact:** parity is exercised on one fixed ramp that happens to be shard-stable; a real multi-layer `--seed 1` grid never reaches the comparison, and an agent cannot ask for or observe a worker count.

**Fix:** accept an optional `{seed, nightCloseInput}` in `runPerformanceProfile`; thread the smoke seed and a real `FieldGrid` (or a 32-cell adversarial ramp) into the parity input; add a read-only `get_night_close_parity` tool if agent observability is required.

---

## F4 — Low: `unused-exports-baseline.json` still lists a now-called export

**File/symbol [ARTIFACT]:** `scripts/unused-exports-baseline.json:245` contains `"src/farmbench/validity/performance.ts:runPerformanceProfile"`, but `scripts/validity-gates.ts:278,576` and `tests/unit/zz-todo-v3-contracts.test.ts:279` reference it. The gate is a ratchet (`scripts/check-unused-exports.ts:1-12`), so this is stale bookkeeping rather than a failing gate.

**Fix:** remove line 245 from the baseline (`bun run unused-exports --update`) so the published "unused" list matches reality.

---

## F5 — Low: prompt-named `benchNightClose` is absent; the citation is stale, not a source gap

**File/symbol:** `src/farmbench/engine/spatial/io.ts` exports only `GridSnapshot:21`, `snapshotGrid:42`, `restoreGrid:80`, `headlandMask:137`, `workedMean:148`; no `benchNightClose` exists in `src/`, `scripts/`, or `tests/`. The non-test `lat.md/` docs no longer name it either. Only `prompts/extra-prompts/spatial/06-sharded-parity-farmer.md:17,38` still cites it.

**Impact:** an auditor following the citation literally would report a missing helper — a false negative. This folder uses the actual `parallel/pool.ts` + `parallel/kernels.ts` symbols.

**Fix:** update the prompt citation (out of scope for this re-run — prompts are read-only here) to `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseShardedInline`.

---

## F6 — Low: doc says parity is "not a release gate"; source makes it one

**File/symbol [ARTIFACT]:** `lat.md/validity.md#Performance profile evidence:41` says "The parity number is a measurement, not a release gate: it never reaches state, score, settlement, observation or a tool branch, so a divergence cannot change a run decision." Current source: `scripts/validity-gates.ts:308` includes `performanceParity.pass` in `harnessPass` and `:584` in `publishable`.

**Impact:** the doc understates the verdict's reach. It is still true that neither close mutates canonical state, but a divergence now changes a publication decision. `lat.md/` is read-only for this re-run; this is reported, not edited.

**Fix:** update the doc to "the parity verdict is a release-gate input via `validity-gates.ts`, but the closes themselves never touch run state."

---

## F7 — Low: `referenceNightClose` is framed as a shared authority but the paths are independent

**File/symbol [ARTIFACT]:** `lat.md/spatial-internals.md#Shards and reference close:27` calls `referenceNightClose` "the single-threaded truth". `pool.ts#nightCloseSync:43-49` calls it; `nightCloseShardedInline:70-98` computes via `gridShardSum`/`herdShardSum` and `recombineNightClose:102-119`. Only the sorted merge is shared. `[RUNTIME]` values agree on both probed inputs, but there is no structural constraint.

**Fix:** reword to "independent implementations cross-checked by the parity artifact" (accurate once F1 publishes the multi-shard cross-check), or make the sharded path literally call `referenceNightClose` per shard.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | Harness compares only shard 0 vs 1; 4-shard close differs by 1 ULP on a 32-cell ramp |
| F2 | Medium | Published float32 digests cannot see a 1-ULP divergence that `Object.is` sees |
| F3 | Medium | Fixed 1024-cell ramp, no seed/shardCount threading, no public worker knob |
| F4 | Low | Stale `unused-exports-baseline.json:245` entry for a now-called export |
| F5 | Low | Prompt's `benchNightClose` citation stale; helper absent from doc and source |
| F6 | Low | Doc says parity is not a gate; source uses it in `harnessPass`/`publishable` |
| F7 | Low | Doc overstates `referenceNightClose` as a shared authority |

## Resolved since the stale audit (do not re-report as open)

1. **FIXED (Critical → none)** — `PerformanceSample.parity` + `NightCloseParity` published; `comparePerformanceProfile` fails on `parity.pass=false`; the old `1e-9` throw is gone (`performance.ts:194-206,222,383-407,547-551`). `[SOURCE][RUNTIME]` mismatch injection produced `{pass:false, failures:["grid_night_close: parity mismatch ..."]}`.
2. **FIXED (Critical → none)** — `runPerformanceProfile` has live callers in `scripts/validity-gates.ts` and the collection's `publishable` depends on parity (`d65e9624`). `[SOURCE]`
3. **FIXED (High → F1 above)** — `nightCloseShardedInline` no longer hard-codes `1`; it accepts and reports `shardCount` (`pool.ts:30,64-67,96`). `[SOURCE][RUNTIME]`
4. **FIXED (High → none)** — neither close touches run state (probe: `stateHash` unchanged), and parity now changes a publication decision, so the "metric that cannot change a decision" framing is gone. `[RUNTIME]`
5. **FIXED (Medium → none)** — `hashF32` has a production caller (`performance.ts:391-392`). `[SOURCE]`

## Blocker

None. `scripts/bench/parallel-bench.ts` was not run in this re-run because it writes scratch files to `realism/bench/` (`:407-412`), outside the eight assigned folders; its sharding behavior was probed directly against `pool.ts` instead.
