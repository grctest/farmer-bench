# Stage 3 - Blocking report

Inspect `blocked`, `exampleFailures`, `metamorphicFailures`, `exploitViolations`,
`driverSamples` and the seed-set hash in the emitted JSON.

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | `BlockingReport` (`nightly-harness.ts:42-58`). |
| Registration/availability | Produced by `runNightlyHarness`; serialized in `runNightly` (`validity-gates.ts:252-265`). |
| Handler | `blocked` = any of zero counts, below minimums, example/metamorphic/end-to-end failures, exploit margin failure, non-deterministic or out-of-band driver (`nightly-harness.ts:335-343`). |
| Engine mutation | None. |
| Scheduler/Night caller | Release nightly step. |
| Persisted state/invariants | Artifact includes `reportHash = canonicalHash(report)` (`:422-431`). |
| Observation/alert | `blocked` drives exit code (`validity-gates.ts:271`). |
| Ledger/NAV | `driverSamples[].navCents`. |
| Source symbol | `src/farmbench/validity/nightly-harness.ts#BlockingReport`, `#runNightlyHarness` |
| Evidence class | source-verified |

## Trace

All named fields are populated: `exampleFailures` (capped to 20 in the JSON), `metamorphicFailures`,
flattened `exploitViolations` (`validity-gates.ts:258-263`), `driverSamples` and `seedSetHash`
(via scope and `artifact.report.seedSetHash`). Fully functional.

## Result

Functional.
