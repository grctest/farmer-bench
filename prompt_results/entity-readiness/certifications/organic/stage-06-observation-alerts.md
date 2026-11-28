# Stage 6 — Observation and alerts (`organic`)

**Verdict: Partially functional.** `get_certifications` reports the true gate; `buildObservation` reports a bare-counter `recordsComplete` that contradicts it (CER-01).

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Status tool truthful | `registry/certification.ts#get_certifications:371-428` | source-verified | `recordsComplete: certificationRecordsComplete(...)`, `expectedRecords`, `enablingTool`, `unreachableThisRun` |
| Sales view misleading | `observe-views.ts:918-933` (`recordCount >= annual_record_requirement`) → `credentials` at `:1008` → `buildObservation` `sales` (`observe.ts:2538`) | source-verified | bare counter ignores per-year dated evidence (CER-01, High) |
| Status derivation | `certifications.ts#certificationStatusFromState:104-130` | source-verified | observation uses stored `certifiedAt`, consistent with catalog |
| Deadlines / next tool | `get_certifications:418-427` | source-verified | `enablingTool: log_certification_record` when records incomplete |

## Complete trace

`buildObservation` → sales view → `credentials.certifications[]` with `recordsComplete` from counter. Agent may see `true` while sale resolver withholds premium. `get_certifications` is the accurate surface. No runtime probe.
