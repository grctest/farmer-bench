# Stage 7 — Release wiring

Intent: is any performance/calibration failure part of `validityReleaseReport` or `scripts/release.ts#runReleaseWorkflow`?

## Source trace (source-verified)

- `scripts/release.ts#RELEASE_COMMANDS:30-55` now DOES include `{name:'validity-gates', command:['bun','run','validity:gates','--','--self-check','--baseline','committed']}` at `:37-48`. This corrects the older claim that release had no validity step.
- `runReleaseWorkflow:58-99` iterates commands, fails fast on first nonzero (`:79-87`), writes `dist/release.json`.
- `scripts/validity-gates.ts#runSelfCheck:215-243`: `harnessPass` includes `performance.pass`; top-level `pass` additionally requires `release.publishable`, `verifiersSatisfied` and `baselineGate.pass`. `main:83` exits 1 on false.
- `gates.ts#ValidityGateId:17-27` and `GATE_NAMES:174-185` cover V1–V10; **V10 is ranked-sample sufficiency**, not performance. No performance/calibration gate id exists.

## Probe actually run (runtime-probed)

`bun run scripts/validity-gates.ts --self-check --baseline committed` → exit **1**:
```
harnessPass=true, performance.pass=true, release.publishable=false,
baselineGate.pass=false
baselineGate.failures: null:1 evidence mismatch (supplied nav=19358948 ... recomputed nav=12083605 ...),
                      cash_out:1 evidence mismatch (...), 1 heuristic mismatch, null:1 missing heuristic, cash_out:1 missing heuristic
```
So the release's validity step blocks today because of missing V1–V5/V8 evidence and a drifting operator-NAV baseline — **not** because of performance.

## Verdict
Performance budgets gate the release *script exit code* via `harnessPass`, but they are absent from the *publish decision object* (`validityReleaseReport`). The committed **performance** baseline (`PERFORMANCE_BASELINE`) is never consulted; the `--baseline committed` flag refers to `baselines.ts#COMMITTED_BASELINE_GATE_INPUT` (operator NAV/hash sentinels, `:110-133`), a different baseline.

## Fix
Rename the CLI flag to avoid conflating baselines (`--nav-baseline`), add a `V11` performance gate fed by F1/F2, and keep `baselineGate` failures distinct from performance failures in the emitted JSON.
