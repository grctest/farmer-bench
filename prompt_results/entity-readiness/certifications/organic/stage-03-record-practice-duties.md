# Stage 3 — Record and practice duties (`organic`)

**Verdict: Partially functional.** The sale gate is live and evidence-aware; the record tool accepts an evidence-free call that increments a counter and returns OK. Observation misreports completion (CER-01).

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Record tool exposed | `registry/certification.ts#log_certification_record:212-335` | source-verified | aliases for applicationId/fieldId/herdId/kind/day/yearIndex |
| Evidence shape | `certifications.ts#certificationRecordHasEvidence:287-301`, `#certificationEvidenceCorroborated:388-425` | source-verified | dated field/herd reference against completed work |
| Sale gate | `certifications.ts#certificationRecordsComplete:443-474` | source-verified | per-year dated records, ≥1/year for organic; gates `resolveCertificationSale` |
| Evidence-free call | `certification.ts:254-263,294-326`; `certifications.ts#recordCertificationPractice:737-772` | source-verified | missing ids/kind → `evidence=undefined` → `recordCount+1`, no record, code `OK` (CER-05) |
| Missing-record consequence | `certifications.ts#resolveCertificationSale:979-1029` | source-verified | withheld premium + notice, or audit suspension/fine |

## Complete trace

`log_certification_record` → optional evidence → `recordCertificationPractice` → persisted `recordCount`/`records` → `certificationRecordsComplete` at sale → `resolveCertificationSale` withholds premium on incomplete records. Night audit hook `auditCertificationsNight` (`certifications.ts:592-694`, caller `finance/lending-night.ts:132`) suspends and fines caught fraud. No runtime probe.
