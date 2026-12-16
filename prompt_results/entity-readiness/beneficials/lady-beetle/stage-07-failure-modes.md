# Stage 7 - Failure modes and recovery

| Failure | Source behaviour | Class | Verdict |
|---|---|---|---|
| Six-release cap | Active-only cap; a seventh is refused | source-verified | recoverable (wait for expiry) |
| Insufficient cash | Handler refuses before ledger write | source-verified (guard shape) | recoverable |
| Missing input lot | Cash charge proceeds; lot decrement is optional | source-verified | by design |
| Invalid target pest / crop | `beneficialTargetsCrop` refuses before ledger | source-verified | recoverable |
| Expired release | Not counted by `isActiveBeneficialRelease` | source-verified | recoverable (re-release) |
| Duplicate release | Same-day duplicate rejected by the handler | source-verified | recoverable |

**Verdict.** Partial: each guard is specific and non-destructive at source; exact rejection codes were not re-read for every branch.
