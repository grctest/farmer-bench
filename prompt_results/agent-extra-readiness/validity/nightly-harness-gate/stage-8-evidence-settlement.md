# Stage 8 - Evidence and settlement

Does a fixed-seed regression produce an observable release block, or is the artifact advisory?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | Nightly step + V11 verifier + release artifact. |
| Registration/availability | Nightly consumed by exit code and by V11 via `verifyNightly` (`gates.ts:583-609`). |
| Handler | `evaluateNightly` requires `blocked === false`, `baselinePass === true`, positive counts, and a matching recomputation. |
| Engine mutation | Season/driver simulations settle. |
| Scheduler/Night caller | Release workflow. |
| Persisted state/invariants | `dist/nightly-report.json`, `dist/release.json`. |
| Observation/alert | Publish refused when V11 fails; workflow blocked when the step exits 1. |
| Ledger/NAV | Driver NAV bands. |
| Source symbol | `src/farmbench/validity/gates.ts#evaluateNightly`, `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` |
| Evidence class | source-verified |

## Trace

A blocked nightly report blocks the release twice: directly through the `nightly-gate` step
exit code and through V11 when the publish command recomputes the nightly evidence. So the
artifact is not advisory. The residual gaps are scope (one day, day drivers) and lack of a
committed-baseline comparison for the seed set (NHG-01, NHG-02). Runtime not re-probed; no
nightly run was executed.

## Result

Partially functional. Findings NHG-01, NHG-02, NHG-03.
