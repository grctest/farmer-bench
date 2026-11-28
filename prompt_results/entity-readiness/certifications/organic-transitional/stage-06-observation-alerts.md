# Stage 6 — Observation and alerts (`organic_transitional`)

**Verdict: Partially functional (CER-01 High).**

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Status tool truthful | `registry/certification.ts#get_certifications:371-428` | source-verified | `recordsComplete` from `certificationRecordsComplete`, `expectedRecords`, enabling tool |
| Sales view misleading | `observe-views.ts:922-925` (`recordCount >= annual_record_requirement`) → `:1008` → `observe.ts:2538` | source-verified | bare counter ignores dated evidence; 2-record program especially exposed (CER-01/CER-08) |
| Status derivation | `certifications.ts#certificationStatusFromState:104-130` | source-verified | day-1 certified from stored `certifiedAt` |

## Complete trace

`buildObservation().sales.credentials.certifications[]` reports `recordsComplete` from counter; `get_certifications` reports the true gate. Next tool `log_certification_record` is disclosed by `get_certifications`. No runtime probe.
