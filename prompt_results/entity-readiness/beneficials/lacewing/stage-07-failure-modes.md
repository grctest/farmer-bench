# Stage 7 - Failure modes and recovery

| Failure | Source behaviour | Class | Verdict |
|---|---|---|---|
| Six-release cap | Active-only cap, seventh refused | source-verified | recoverable |
| Insufficient cash | Refused before ledger write | source-verified (guard shape) | recoverable |
| Missing input lot | Cash charge proceeds, decrement optional | source-verified | by design |
| Invalid target pest/crop | `beneficialTargetsCrop` refuses first | source-verified | recoverable |
| Expired release | Not counted as active | source-verified | re-release |
| Duplicate release | Same-day duplicate rejected | source-verified | recoverable |

**Verdict.** Partial.
