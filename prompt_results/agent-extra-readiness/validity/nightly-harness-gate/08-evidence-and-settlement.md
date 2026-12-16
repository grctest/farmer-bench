# Stage 8 - Evidence and settlement

## Does a fixed-seed regression produce an observable release block?

**Yes for absolute regressions, no for baseline drift (source-verified).**

- A fixed `--master-seed 1` run produces a deterministic seed set, so a
  regression that breaks an invariant, a driver band, determinism or an exploit
  margin flips `blocked` and exits nonzero in both the publish-path V11 and the
  explicit nightly step.
- `dist/release.json` records `nightly.blocked` and `nightly.reportHash`
  (release.ts:510-517), so the result is observable after the fact.
- There is no committed prior artifact to diff, so "still passes absolute
  checks but regressed" is not detected.
- `driversSampled` and `horizonsSampled` are published so the scope cannot be
  hidden; `yearDriversIncluded` is always false from the CLI, which is disclosed
  but limits the year-loop drivers' coverage.

## Settlement

The harness runs real engine create/advance/score loops (`checkEndToEndExample`,
nightly-harness.ts:178-227) and real lifecycle drivers twice each, but it posts
no cash and persists no farm state. Its only consequence is the release step's
exit code and the recorded artifact.
