# Stage 7 - Service quality and gates

Verdict: **Functional.** The seeded audit runs at Night, completeness checks real records, and suspension/reinstatement flip persisted status.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Night audit is called by the finance Night chain | `engine/finance/lending-night.ts#settlementSweepsNight` -> `auditCertificationsNight` | source-verified |
| Audit is gated on the catalog definitions and run seed | `auditCertificationsNight:687-699`; seed from `FinanceNightContext` | source-verified |
| Audit skips complete applications | `:711-714` | source-verified |
| Audit records a skipped draw | `:749-752`, `skippedMarkers:771-774` | source-verified |
| Audit suspends on a firing draw | `:753-762` | source-verified |
| Suspension flips persisted status | `suspendCertification:868-891` | source-verified |
| Reinstatement flips persisted status | `reinstateCertification:913-954`; `registry/compliance.ts:1140-1160` | source-verified |
| A failed audit reduces status rather than only emitting a notice | status suspended + fine + violation | source-verified |
| False claim is caught | `settleCertificationFraudFines`; `recordViolation` | source-verified |
| Completeness checks real records | `certificationRecordsComplete` filters on `certificationRecordHasEvidence` | source-verified |

## Trace

Night -> `auditCertificationsNight` -> active incomplete applications -> seeded draw -> suspend + violation + fine -> persisted. Reinstate tool -> fee -> status.

## Notes

- The sale-surface audit is independent of the Night audit (see CERT-02).
- Duplicate records pass completeness (CERT-01), so the audit cannot catch that case.
