# Stage 6 — Observation and alerts (`local_csa`)

**Verdict: Partially functional (CER-01 High).**

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Status tool truthful | `registry/certification.ts#get_certifications:371-428` | source-verified | true gate + enabling tool |
| Sales view misleading | `observe-views.ts:922-925` → `:1008` → `observe.ts:2538` | source-verified | bare-counter `recordsComplete` (CER-01) |
| Status derivation | `certifications.ts#certificationStatusFromState:104-130` | source-verified | day-1 certified from `certifiedAt` |

## Complete trace

`buildObservation().sales.credentials` reports completion from a counter; `get_certifications` reports the true gate. No runtime probe.
