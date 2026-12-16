# Stage 5 - Breach probe

## Probe

Inflate one sampled p95 past the committed tolerance and see whether
`comparePerformanceProfile` reports a failure.

## Trace (source-verified)

- For a baseline label, `limit = ceil(expectedP95Ms * 3)` (performance.ts:758).
  If `sample.p95Ms > limit`, a failure string
  `<label>: p95 <ms>ms > <limit>ms` is pushed (759-761), and `pass` becomes
  false (763).
- `runCollection` folds that into `publishable` (validity-gates.ts:684-685), so
  the collect step exits 1 and the release stops.
- `runProfile` also fails (`artifact.pass = labelCoverage.pass && parity.pass &&
  comparison.pass`, 323).

## Counter-probe: a label the baseline does not know

Rename `grid_night_close` to `grid_close_v2` (or add a new sample label): the
non-strict comparison skips it (`expected === undefined → continue`), so the
breach is invisible in the release collection. `runProfile` catches it through
`labelCoverage` (304-309) and strict mode catches it through the missing-label
failure, but neither runs in release.

## Verdict

A breach on a known label is detected and gates; a breach on an unknown or
renamed label is not.
