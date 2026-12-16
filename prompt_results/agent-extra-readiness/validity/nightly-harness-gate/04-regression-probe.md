# Stage 4 - Regression probe

## Probe A - lower the sample counts

`--examples 5 --driver-samples 1`:
- without `--require-minimums`, `belowMinimums` is false; the report runs and `blocked` depends on failures only (nightly-harness.ts:331-334). Exit 0 if all sampled checks pass.
- with `--require-minimums`, `belowMinimums` is true, `blocked` is true, and the script exits 1 (validity-gates.ts:276).

## Probe B - tamper with a driver

A driver whose double-run hashes differ sets `deterministic:false`, and
`blocked` becomes true (nightly-harness.ts:325-343). An out-of-band NAV sets
`inBand:false` and blocks the same way. `driverWithinBand` raises on an unknown
driver or non-finite/non-positive opening NAV (`lat.md/runner-scripts.md`), so
a band cannot be silently skipped.

## Probe C - master seed change

Seeds are `harness-*` from `canonicalHash({masterSeed})`; changing
`--master-seed` changes the seed set, `seedSetHash` and every sampled result.
The release command passes no master seed, so it uses the literal `'nightly'`
every time - deterministic across runs.

## Exit code

`return report.blocked || artifactCheck?.matched === false ? 1 : 0`
(validity-gates.ts:276). Without `--check`, a blocked report is the only nonzero cause.
