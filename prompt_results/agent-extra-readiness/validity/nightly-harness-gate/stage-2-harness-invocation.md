# Stage 2 - Harness invocation

Run `scripts/validity-gates.ts --nightly`; are `NIGHTLY_EXAMPLE_COUNT` examples and
`NIGHTLY_DRIVER_SAMPLES` driver samples actually executed?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | `runNightlyHarness({ masterSeed, examples, driverSamples, days, requireMinimums })`. |
| Registration/availability | Called by `runNightly` (`validity-gates.ts:195-201`) and by `runReleaseNightlyHarness` (`nightly-harness.ts:359-382`). |
| Handler | `runRandomizedExamples` over the seed stream; driver loop over `LIFECYCLE_DRIVERS`. |
| Engine mutation | End-to-end sample creates two runs and ends phases (`nightly-harness.ts:178-227`). |
| Scheduler/Night caller | Release nightly step. |
| Persisted state/invariants | `seedSetHash = canonicalHash({ seeds, exploitSeeds })` (`:355`). |
| Observation/alert | Counts echoed in JSON scope (`validity-gates.ts:203-212`). |
| Ledger/NAV | Driver `navCents` sampled. |
| Source symbol | `src/farmbench/validity/nightly-harness.ts#runNightlyHarness`, `#generateHarnessSeeds` |
| Evidence class | source-verified |

## Trace

With defaults, 20,000 randomized examples and two driver seeds are generated and executed.
The driver filter (`nightly-harness.ts:310-313`) keeps only `granularity === 'day'` drivers
unless `includeYearDrivers` is set, and the release caller sets neither `includeYearDrivers`
nor a multi-day horizon (`days: 1`). So the *counts* are honoured but the *scope* is one day
and day drivers only.

## Result

Functional for the published counts; scope limitation recorded as NHG-01 (Medium).
