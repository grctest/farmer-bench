# Stage 8 — Evidence and settlement

The parity verdict is published and can fail a gate; what it proves is narrower than the design promise. `[SOURCE][RUNTIME]`

## Published artifact

- `src/farmbench/validity/performance.ts#NightCloseParity:195-206` — `{syncValue, shardedValue, bitIdentical, syncDigest, shardedDigest, workerCounts, pass}`.
- `PerformanceSample.parity?: NightCloseParity` (`:222`) is attached to the `grid_night_close` sample at `:407`. `[SOURCE]`
- `comparePerformanceProfile:541-563` pushes a failure when `parity.pass !== true` (`:547-551`). `[RUNTIME]` Injecting `pass:false` yielded `{pass:false, failures:["grid_night_close: parity mismatch (...)"]}`.
- `scripts/validity-gates.ts` puts the comparison in `runSelfCheck` output (`:258,279`) and in the collection output (`:590`), and gates `harnessPass` (`:308`) and `publishable` (`:584`). `[SOURCE]`

## What is not settled

- The verdict covers only `shardCount = 1`, so it cannot detect multi-shard accumulation-order drift (F1).
- The two digest fields are float32-rounded and agree even on a 1-ULP mismatch (F2).
- The input is a fixed 1,024-cell ramp with no seed threading (F3).
- `lat.md/validity.md:41` calls the parity figure "not a release gate" although source gates on it (F6).

## Fix priority

F1 → F2 → F3 → documentation alignment (F6), then the bookkeeping/doc nits (F4/F5/F7). See [findings-and-fixes.md](findings-and-fixes.md).
