# Stage 03 — Coverage guard

## What the docs promise

`lat.md/runner-scripts.md#Lifecycle drivers` states that `assertDriverBandCoverage` reports `drivers`, `bands`, `missingBands`, `extraBands`, `duplicateDrivers`, `duplicateBands` and `complete`, throws a `RangeError` on any missing/extra/duplicate id, and that `evaluateDriverBands` calls it before evaluating.

## What the code does

`src/farmbench/runner/lifecycle-drivers.ts#assertDriverBandCoverage` implements exactly that computation. `src/farmbench/runner/lifecycle-drivers.ts#evaluateDriverBands` calls `assertDriverBandCoverage()` as its first statement.

Probe output:

```
coverage THREW RangeError driver band coverage mismatch: 1 missing, 0 extra, 0 duplicate drivers, 0 duplicate bands
eval empty THREW RangeError driver band coverage mismatch: 1 missing, 0 extra, 0 duplicate drivers, 0 duplicate bands
eval all THREW RangeError driver band coverage mismatch: 1 missing, 0 extra, 0 duplicate drivers, 0 duplicate bands
```

The guard itself behaves correctly. Its live consequence is that every evaluation path is blocked by the missing band from stage 02.

## Verdict

**Guard works; shipped data fails it.** Expected rejections are successful outcomes, and this rejection is correct. The failure is in the band inventory, not in the guard.

## Fix

Repair the data gap in stage 02; do not weaken the guard. Add a regression test that calls `assertDriverBandCoverage()` on the shipped registry so the current failure is made visible in CI.
