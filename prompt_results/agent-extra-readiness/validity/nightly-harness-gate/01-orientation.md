# Stage 1 - Orientation

## What the docs promise

`lat.md/validity.md#Nightly harness`:

- `NIGHTLY_EXAMPLE_COUNT` is 20,000; "smaller counts are smoke samples, not a
  nightly gate".
- Seeds are deterministic `harness-*` ids from a canonical hash of the master
  seed through mulberry32.
- `NIGHTLY_DRIVER_SAMPLES` (2) seeds per day-granularity driver are each run
  twice: `deterministic` requires equal terminal hashes, `inBand` uses the
  driver's own opening NAV.
- `blocked` is true for zero samples, failures, non-determinism, out-of-band
  drivers, and for below-minimum counts when `requireMinimums` is set - which
  "defaults false so fast development runs stay usable while the release gate
  passes true".
- `buildNightlyArtifact` wraps the report in `schemaVersion: 1` with a
  canonical `reportHash` "rather than emitting a pass/fail bit".

`lat.md/validity.md#Publication gates`: V11 is emitted when nightly evidence is
supplied and `evaluateNightly` fails closed on a blocked report, a failing
baseline gate or zero samples.

## What the agent sees

`scripts/validity-gates.ts#runNightly` prints a JSON object with
`kind: 'nightly_gate'`, the scope (master seed, counts, `requireMinimums`,
`seedSetHash`, drivers/horizons sampled, `yearDriversIncluded`), `blocked`,
`reportHash`, `exampleFailures`, `metamorphicFailures`, `exploitViolations`,
`driverSamples` and the full `artifact`; `--out` writes it.
