# Stage 8 - Evidence and settlement

## Does a budget breach block publication or only produce an advisory profile?

**A p95 baseline breach blocks; an absolute budget breach only advises
(source-verified).**

- Blocking: `comparePerformanceProfile` failure → `publishable:false` in
  `runCollection` → exit 1 → `blockedBy` set → no `dist/release.json`. Parity
  mismatch (any shard count) is also a failure inside the comparison
  (performance.ts:744-752).
- Advisory: `PERFORMANCE_BUDGETS` failures are printed only by `--self-check`
  and `scripts/bench/check-budgets.ts`. `runSelfCheck` does fold them into its
  `pass` (395-403) but no release step runs it.
- Calibration: band acceptance reaches the release only through the
  calibration-report step; V8 can still pass on metrics that the acceptance
  gate rejected if the evidence's `waived` flags say so.

## Profile evidence contents

`runPerformanceProfile` records `platform`, `nodeVersion`, `cpuModel`,
`loadAvg1`, warmup and timed sample counts plus per-label p50/p95/min/stdev and
the grid parity rows (performance.ts:693-704; `lat.md/validity.md#Performance
profile evidence`). `generatedAt` is wall-clock, so the profile hash is not
stable across runs; the artifact hash is computed over the whole payload
including that timestamp (validity-gates.ts:325).

## Settlement

Performance checks post no cash and mutate no farm state. The consequence is
whether the release step exits zero.

## Honest limit

Budgets are "provisional guardrails rather than achieved times": the docs
record a measured 1 m-grid Night tick of ~2 s against the 50 ms tick budget
(`lat.md/validity.md#Calibration and performance`), so the tick budget is
already known to be exceeded on a full grid even though the suite passes on its
smaller measurement.
