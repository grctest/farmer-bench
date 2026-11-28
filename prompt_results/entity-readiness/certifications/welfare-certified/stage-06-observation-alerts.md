# Stage 6 — Observation and alerts (`welfare_certified`)

**Verdict: Partially functional (CER-01 High).**

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Status tool truthful | `registry/certification.ts#get_certifications:371-428` | source-verified | true gate + `unreachableThisRun` + enabling tool |
| Sales view misleading | `observe-views.ts:922-925` → `:1008` → `observe.ts:2538` | source-verified | bare-counter `recordsComplete` (CER-01) |
| Status derivation | `certifications.ts#certificationStatusFromState:104-130` | source-verified | `applying` until day 366 |

## Complete trace

`buildObservation().sales.credentials` reports completion from a counter; `get_certifications` reports the true gate and deadline. No runtime probe.
