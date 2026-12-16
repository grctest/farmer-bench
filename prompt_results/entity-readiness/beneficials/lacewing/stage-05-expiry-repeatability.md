# Stage 5 - Expiry and repeatability

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `isActiveBeneficialRelease` (same year, day window) | source-verified | pass |
| Reachable | Expired records free cap | source-verified | pass |
| Executed | 35-day window checked from persisted year/day | source-verified | pass |
| Effective | Suppression floored by `MIN_SUPPRESSION` | source-verified | pass |
| Repeatable | Persists across a tick; year boundary clamps early | source-verified (logic) | partial |

**Verdict.** Partial: the year-boundary clamp is a Low caveat (BEN-W2).
