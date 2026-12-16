# Stage 2 - Harness invocation

## Are `NIGHTLY_EXAMPLE_COUNT` examples and `NIGHTLY_DRIVER_SAMPLES` driver samples actually executed?

**Yes with the release flags (source-verified).**

- `scripts/validity-gates.ts#runNightly` (177-277) parses `--master-seed`
  (default `'nightly'`), `--examples` (default 20,000), `--driver-samples`
  (default 2) and `--require-minimums`, then calls `runNightlyHarness`.
- `runNightlyHarness` (nightly-harness.ts:256-357) runs
  `runRandomizedExamples(masterSeed, examples)`, builds `driverSamples` seeds,
  runs exploit samples, one end-to-end example, the metamorphic suite, and then
  every selected driver x seed twice.
- Drivers selected: day-granularity only unless `includeYearDrivers === true`
  (310-313). `runNightly` never passes that option, so year drivers are never
  sampled from the CLI.
- The release command is `validity:gates --nightly --require-minimums`
  (release.ts:170-182), so below-minimum counts block there.

## Where the minimum is enforced

- `belowMinimums` (331-334) only when `requireMinimums === true`.
- `runReleaseNightlyHarness` (359-382) always forces `requireMinimums: true`
  and additionally throws if the report did not actually run the minimums.
  This is the path used by `collectVerifiedNightlyEvidence`
  (evidence.ts:277-292), hence by production verifiers.
