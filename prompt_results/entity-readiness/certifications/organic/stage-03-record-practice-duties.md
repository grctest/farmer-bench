# Stage 3 - Record and practice duties

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `log_certification_record` in the certification group | source-verified | pass |
| Reachable | Record requires field/herd, kind, day and yearIndex evidence that is corroborated | source-verified | pass |
| Executed | `certificationRecordsComplete` decides completeness | source-verified | pass |
| Effective | `salesView` derives `recordsComplete` and the enabling tool from the same helper (CER-01 resolved) | source-verified | pass |
| Observable | Missing record produces a specific consequence with an actionable next tool | source-verified | pass |
| Settled | Evidence-free record calls return `VALIDATION_ERROR` (CER-05 resolved) | source-verified | pass |

**Verdict.** Partial: the record duty is enforced at source; the annual record requirement of 1 was not re-probed against the audit draw.
