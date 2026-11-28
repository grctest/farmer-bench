# Stage 3 — Record and practice duties (`local_csa`)

**Verdict: Partially functional.** One dated record gates the premium; evidence-free calls post OK; observation misreports completion.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Record tool | `registry/certification.ts#log_certification_record:212-335` | source-verified | dated field/herd evidence |
| One-record gate | `certifications.ts#certificationRecordsComplete:443-474` | source-verified | ≥1 dated record per certified year |
| Evidence rules | `certifications.ts:287-301,388-425` | source-verified | completed work, not future-dated |
| Evidence-free OK | `certification.ts:254-263,294-326` | source-verified | counter +1, no record, `OK` (CER-05) |
| Sale consequence | `certifications.ts#resolveCertificationSale:979-1013` | source-verified | premium withheld/notice or suspension |

## Complete trace

`log_certification_record` → `recordCertificationPractice` → `certificationRecordsComplete` → sale resolver; night audit via `finance/lending-night.ts:132`. No runtime probe.
