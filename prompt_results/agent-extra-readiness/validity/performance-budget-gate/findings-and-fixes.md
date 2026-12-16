# Findings and fixes - performance budget gate

## High

### H1. Absolute performance budgets cannot block a release

- Where: `src/farmbench/validity/performance.ts#runPerformanceSuite`
  (performance.ts:160) is called only by `scripts/validity-gates.ts#runSelfCheck`
  (370) and `scripts/bench/check-budgets.ts`; `RELEASE_COMMANDS`
  (release.ts:120-190) contains no `--self-check`.
- Why it matters: a tick/observation/dispatch/catalog/scoring/provider-day
  budget breach never stops `bun run release` or `farmbench publish`.
- Fix: add a `validity-self-check` step to `RELEASE_COMMANDS`, or fold
  `runPerformanceSuite` into `--collect` and make its summary part of
  `publishable`.

### H2. Non-strict comparison silently skips unknown labels

- Where: `comparePerformanceProfile` (performance.ts:753-757) `continue`s when
  `expectedP95Ms[label]` is undefined; `runCollection` uses this variant
  (validity-gates.ts:678).
- Why it matters: renaming or adding a profile label drops it from the release
  gate entirely.
- Fix: use `comparePerformanceProfileStrict` (or the `labelCoverage` check from
  `runProfile`) in the collection path, so a missing baseline label fails.

## Medium

### M1. `dist/release.json` omits the performance verdicts

- Where: `writeReleaseJson` (release.ts:488-517) copies validity and nightly but
  not `performanceParity`/`performanceProfile`.
- Fix: add `performance: {parityPass, failures, profileHash}`.

### M2. Calibration acceptance is invisible to V8

- Where: `calibrationAcceptanceGate` (calibration.ts:1416) is consumed by
  `scripts/calibration-report.ts` only; `evaluateCalibration`
  (gates.ts:981) reads metrics.
- Fix: include the acceptance verdict in V8 evidence and fail when it is not ok.

### M3. Profile `generatedAt` makes the artifact hash non-deterministic

- Where: `runPerformanceProfile` (performance.ts:695) stamps
  `new Date().toISOString()`, and `runProfile` hashes the payload
  (validity-gates.ts:325).
- Fix: leave the timestamp out of the hashed payload or hash only the samples.
