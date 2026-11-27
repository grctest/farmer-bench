# Stage 4 — Regression detection

Intent: does a budget or profile comparison actually flag a regression when realism domains activate?

## Probe actually run (runtime-probed)

Inline `bun -e` with `PerformanceProfile` containing `scoring_full.p95Ms=751` (baseline 250 × 3 = 750):
```
comparePerformanceProfile -> {"pass":false,"failures":["scoring_full: p95 751ms > 750ms"]}
```
No script output contains this failure: `--self-check` emits `performance.checks` (6 budget rows) and no `profileCompare`; `runCollection` emits `evidence/report/missing/publishable/baselineGate`.

## Source trace (source-verified)

- `comparePerformanceProfile:520-532` builds failures for any label whose p95 exceeds `ceil(expected*toleranceMultiplier)`.
- `gates.ts#ValidityEvidence:151-166` has no performance field; `ValidityGateId:17-27` has no performance gate.
- `scripts/validity-gates.ts#runSelfCheck:215-243` wires `performance.pass` (budget suite) into `harnessPass`/`pass`, but nothing wires profile failures.

## Verdict
A regression *can be detected by a function*, but no production path activates realism domains, takes a profile, compares it, and blocks on the result. The suspected "budget met by dropping a constraint" failure mode is therefore **not detectable by the shipped gate**: the grid case is simply never measured at release.

## Fix
Wire F1/F3 from [findings-and-fixes.md](findings-and-fixes.md): profile invocation + a blocking `V11` performance gate; assert that `grid_night_close` is present in every profile used by release (fail closed if the label is skipped).
