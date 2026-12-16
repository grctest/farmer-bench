# Stage 5 - Live path versus advisory

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `recordCertificationPractice`, `certificationAuditFires`, `suspendCertification`, `certificationRecordsComplete` | source-verified | pass |
| Reachable | Tools registered in the certification group | source-verified | pass |
| Executed | Nightly audit hook runs from the lending Night pass whenever persisted applications exist | source-verified | pass |
| Effective | A failed audit suspends and zeroes the paid premium even while a definition is active | source-verified | pass |
| Observable | Suspension is published with reinstatement days and fee | source-verified | pass |
| Settled | Paid in-season reinstatement (`reinstateCertification`) posts a fee | source-verified | pass |

**Verdict.** Pass: audit and suspension are live and consequential, not notice-only (CER-04/CER-06 resolved).
