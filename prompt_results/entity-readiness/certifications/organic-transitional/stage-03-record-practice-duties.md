# Stage 3 — Record and practice duties (`organic_transitional`)

**Verdict: Partially functional.** Two dated records/year gate the premium; evidence-free calls inflate the counter and observation reports completion with a bare counter.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Record tool | `registry/certification.ts#log_certification_record:212-335` | source-verified | evidence aliases, corroboration check |
| Two-record gate | `certifications.ts#certificationRecordsComplete:443-474` | source-verified | `annual_record_requirement = 2`; per-year dated records required |
| Evidence rules | `certifications.ts#certificationRecordHasEvidence:287-301`, `#certificationEvidenceCorroborated:388-425` | source-verified | dated field/herd work, not future-dated |
| Evidence-free OK | `certification.ts:254-263,294-326`; `certifications.ts#recordCertificationPractice:737-772` | source-verified | counter +1, no record, code `OK` (CER-05) |
| Sale consequence | `certifications.ts#resolveCertificationSale:979-1013` | source-verified | premium withheld/notice or audit suspension |

## Complete trace

`log_certification_record` → `recordCertificationPractice` → `certificationRecordsComplete` (2 dated records for the certified year) → sale resolver. Night audit `auditCertificationsNight` (`finance/lending-night.ts:132`) suspends caught gaps. Stale CER-08 is the same mismatch as CER-01 specialized to the 2-record program; folded into CER-01. No runtime probe.
