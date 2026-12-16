# Stage 4 - Baseline compare

## Does `comparePerformanceProfile` compare p95 against `PERFORMANCE_BASELINE` tolerances?

**Yes, for labels present in the baseline (source-verified).**

`comparePerformanceProfile` (performance.ts:738-764):

1. For every sample, checks each parity entry (`parities ?? [parity]`) and
   records a failure if `parity.pass !== true`.
2. Looks up `baseline.expectedP95Ms[sample.label]`; if `undefined`, it
   **continues** (skips the sample silently).
3. Otherwise `limit = ceil(expected * toleranceMultiplier)` (3) and fails when
   `sample.p95Ms > limit`.

`PERFORMANCE_BASELINE` (707-720) has seven labels: scoring_full 250,
phase_commit 500, archive_write 2,000, archive_verify 2,000, manifest_write
1,000, grid_night_close 100, provider_day 120,000 ms.

`comparePerformanceProfileStrict` (766-792) is identical except a missing label
is a failure, and `performanceProfileGate` (850-859) selects it only with
`{strict:true}`.

## Callers

`runCollection` uses the **non-strict** comparison (validity-gates.ts:678);
`runSelfCheck` uses non-strict (372); `runProfile` uses strict plus explicit
`labelCoverage` (284-309).
