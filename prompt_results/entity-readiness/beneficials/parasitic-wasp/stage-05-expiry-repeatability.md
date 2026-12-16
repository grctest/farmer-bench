# Stage 5 - Expiry and repeatability

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `isActiveBeneficialRelease` | source-verified | pass |
| Reachable | Expired frees cap | source-verified | pass |
| Executed | 25-day persisted window | source-verified | pass |
| Effective | Floored suppression | source-verified | pass |
| Repeatable | Persists across ticks; year-boundary clamp is Low | source-verified (logic) | partial |

**Verdict.** Partial.
