# Stage 7 - Failure modes and recovery

| Failure | Source behaviour | Class | Verdict |
|---|---|---|---|
| Six-release cap | Active-only, seventh refused | source-verified | recoverable |
| Insufficient cash | Refused pre-ledger | source-verified (guard shape) | recoverable |
| Missing lot | Cash charge proceeds | source-verified | by design |
| Invalid target | `beneficialTargetsCrop` refuses | source-verified | recoverable |
| Expired | Inactive | source-verified | re-release |
| Duplicate | Same-day rejected | source-verified | recoverable |

**Verdict.** Partial.
