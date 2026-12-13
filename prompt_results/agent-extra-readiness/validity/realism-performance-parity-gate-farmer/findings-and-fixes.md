# Findings and fixes - realism performance parity gate

Verdict: **Fail** (lens: enabling realism stays inside published budgets without changing `standard` hashes, and a met budget must not come from dropping a constraint). Source-only audit; runtime not re-probed.

## High

### H-1 Sharded Night-close parity is unsound for layer counts that do not divide shard boundaries

- Evidence: `planGridShards` splits `raster.length` without receiving `layers` (`src/farmbench/engine/spatial/parallel/shards.ts:48-73`); `gridShardSum` strides by `layers` from each shard's `start` and reads `start..start+2` (`kernels.ts:32-43`); the reference only sums whole layer groups from index 0 (`kernels.ts:60-76`). The profile parity input is `layers: 1` (`src/farmbench/validity/performance.ts:374-392`), and the unit fixture's shard sizes happen to be multiples of its 3 layers (`tests/unit/parallel-determinism.test.ts:20-23`, `:51-66`).
- Impact: for e.g. 10 cells × 3 layers with 4 shards (boundaries 8/16/23), the "optimized" path counts cells twice and skips others while the parity artifact reports `bitIdentical: true`. This is a budget/optimization that silently drops a correctness constraint.
- Fix: thread `layers` into `planGridShards` and align boundaries to layer multiples; make `gridShardSum` treat `start`/`end` as cell-aligned; add a non-divisible multi-layer parity case to `runPerformanceProfile`.

## Medium

### M-1 No automated `standard`-vs-realism hash/NAV parity gate

- Evidence: the grid tick returns state by reference when no field has `gridRef` (`src/farmbench/engine/spatial/grid-tick.ts:1160`, contract at `:1-47`), and `zoneCropValues` returns null without zone stands (`lat.md/engine-support.md:73`), but no validity code hashes both configurations. The canary golden is the standard no-op run (`lat.md/scripts-and-tooling.md:63`). `SPATIAL_DEFAULTS.zonesEnabled/gridEnabled` (`src/farmbench/engine/run-config.ts:86-94`, `:124-130`) are never read by system assembly - only by config resolution and invariants (`src/farmbench/engine/state/invariants-advanced-systems.ts:408-409`).
- Fix: add a fixed-seed parity test asserting `stateHash` and NAV are identical with zones/grid data present versus absent, and either honour the two flags or document them as descriptive.

### M-2 No realism-specific performance label or budget

- Evidence: `PERFORMANCE_BASELINE.expectedP95Ms` (`src/farmbench/validity/performance.ts:592-606`) and `PERFORMANCE_BUDGETS` (`:34-58`) contain generic labels; `syntheticNightCloseInput` (`:374-392`) is ruleset-independent and never enables realism domains. Non-strict comparison silently skips unknown labels (`:635-637`), and the strict gate (`:651-677`, `:689-698`) has no caller outside the module.
- Fix: add a realism-enabled workload with its own p95/budget and use the strict comparison in `--collect`.

## Low

### L-1 `verifyNightCloseParity` has no caller

- Evidence: defined at `src/farmbench/engine/spatial/parallel/pool.ts:134-145`; no references in `src/`, `scripts/` or `tests/` outside the module.
- Fix: use it in the profile instead of the ad-hoc parity block, or remove it.

## Info

### I-1 The profile artifact is otherwise complete

`PerformanceProfile` carries platform, node version, CPU model, load average and warmup/sample counts (`src/farmbench/validity/performance.ts:230-241`, `:579-588`); each sample carries p50/p95/max, CPU, heap and optional parity digests (`:212-229`). The defect is the workload and the parity invariant, not the artifact shape.
